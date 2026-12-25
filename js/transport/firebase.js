// The only module that knows about Firebase. SDK files are vendored (see js/vendor/firebase).
import { initializeApp } from "../vendor/firebase/firebase-app.js";
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, signInAnonymously, connectAuthEmulator }
  from "../vendor/firebase/firebase-auth.js";
import { getDatabase, ref, get, set, update, push, remove, onValue, onDisconnect, serverTimestamp, connectDatabaseEmulator }
  from "../vendor/firebase/firebase-database.js";

const clean = (v) => (v === undefined ? null : JSON.parse(JSON.stringify(v)));

export function createFirebaseTransport({ config, storyVersion, makeCode }) {
  const app = initializeApp(config);
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
  const db = getDatabase(app);
  if (config.emulators) {
    connectAuthEmulator(auth, config.emulators.auth, { disableWarnings: true });
    connectDatabaseEmulator(db, config.emulators.databaseHost, config.emulators.databasePort);
  }

  let code = null;
  let offset = 0;
  let signing = null;
  const statusSubs = new Set();
  let connected = false;
  let presenceRole = null;
  const subs = new Set();

  const room = (path = "", c = code) => ref(db, ["rooms", c, path].filter(Boolean).join("/"));

  function ready() {
    signing ||= (async () => {
      await auth.authStateReady();
      if (!auth.currentUser) await signInAnonymously(auth);
      onValue(ref(db, ".info/serverTimeOffset"), (s) => { offset = s.val() || 0; });
      onValue(ref(db, ".info/connected"), (s) => {
        connected = !!s.val();
        if (connected && presenceRole) announce();
        statusSubs.forEach((cb) => cb(connected));
      });
    })().catch((e) => { signing = null; throw e; });
    return signing;
  }

  async function announce() {
    const node = room(`presence/${presenceRole}`);
    try {
      await onDisconnect(node).set({ online: false, at: serverTimestamp() });
      await set(node, { online: true, at: serverTimestamp() });
    } catch { /* seat released or room deleted */ }
  }

  function attach(s) {
    s.off = onValue(room(s.path), (snap) => s.cb(snap.val() ?? (s.path ? null : {})), () => s.cb(null, "denied"));
  }
  const reattach = () => subs.forEach((s) => { s.off?.(); attach(s); });
  const read = async (path, c) => (await get(room(path, c))).val();

  const api = {
    mode: "firebase",
    uid: () => auth.currentUser?.uid || null,
    code: () => code,
    ready,
    async createRoom() {
      await ready();
      for (let attempt = 0; attempt < 8; attempt++) {
        const c = makeCode();
        if (await read("meta", c)) continue;
        // meta must exist before anything else: the rules check it.
        await set(room("meta", c), { hostUid: auth.currentUser.uid, createdAt: serverTimestamp(), storyVersion });
        code = c;
        reattach();
        return c;
      }
      throw new Error("Could not create a room");
    },
    async resume(c) {
      await ready();
      const meta = await read("meta", c);
      if (!meta || meta.hostUid !== auth.currentUser.uid) return false;
      code = c;
      reattach();
      return true;
    },
    async inspect(c) {
      await ready();
      if (!(await read("meta", c))) return { exists: false };
      const slots = (await read("slots", c)) || {};
      const me = auth.currentUser.uid;
      return { exists: true, taken: { moon: !!slots.moon && slots.moon !== me, star: !!slots.star && slots.star !== me } };
    },
    async join(c, role) {
      const info = await api.inspect(c);
      if (!info.exists) return { ok: false, reason: "missing" };
      if (info.taken[role]) return { ok: false, reason: "taken" };
      const me = auth.currentUser.uid;
      const slots = (await read("slots", c)) || {};
      const partner = role === "moon" ? "star" : "moon";
      try {
        if (slots[partner] === me) await remove(room(`slots/${partner}`, c));
        if (slots[role] !== me) await set(room(`slots/${role}`, c), me);
      } catch {
        return { ok: false, reason: "taken" };
      }
      code = c;
      reattach();
      return { ok: true };
    },
    subscribe(path, cb) {
      const s = { path, cb, off: null };
      subs.add(s);
      if (code) attach(s);
      return () => { s.off?.(); subs.delete(s); };
    },
    onStatus(cb) {
      statusSubs.add(cb);
      cb(connected);
      return () => statusSubs.delete(cb);
    },
    set: (path, value) => set(room(path), clean(value)),
    update: (path, map) => update(room(path), Object.fromEntries(Object.entries(map).map(([k, v]) => [k, clean(v)]))),
    async push(path, value) {
      const node = push(room(path));
      await set(node, clean(value));
      return node.key;
    },
    remove: (path) => remove(room(path)),
    async deleteRoom() { if (code) await remove(room()); },
    async setPresence(role) {
      presenceRole = role;
      if (connected) await announce();
    },
    serverNow: () => Date.now() + offset,
  };
  return api;
}
