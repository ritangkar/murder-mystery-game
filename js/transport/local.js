// Demo mode: several tabs of one browser, kept in step with localStorage + BroadcastChannel.
// Each leaf is its own storage key, so two tabs writing different things never overwrite each other.
import { setPath, getPath } from "../state.js";

const PREFIX = "xa:room:";

export function createLocalTransport({ storyVersion, makeCode }) {
  let uid = sessionStorage.getItem("xa:uid");
  if (!uid) sessionStorage.setItem("xa:uid", (uid = "u" + Math.random().toString(36).slice(2, 12)));

  let code = null;
  let tree = {};
  let channel = null;
  const subs = new Set();

  const keyFor = (c, path) => `${PREFIX}${c}:${path}`;

  function readRoom(c) {
    let t = {};
    const prefix = keyFor(c, "");
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(prefix)) t = setPath(t, k.slice(prefix.length), JSON.parse(localStorage.getItem(k))) || {};
    }
    return t;
  }

  function storedKeys(c, path) {
    const exact = keyFor(c, path);
    const under = path ? exact + "/" : exact;
    const out = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k === exact || k?.startsWith(under)) out.push(k);
    }
    return out;
  }

  function persist(c, path, value) {
    // Remove leaves below, and any leaf that sits above this path.
    storedKeys(c, path).forEach((k) => localStorage.removeItem(k));
    const parts = path.split("/");
    for (let i = 1; i < parts.length; i++) localStorage.removeItem(keyFor(c, parts.slice(0, i).join("/")));
    const walk = (p, v) => {
      if (v == null) return;
      if (typeof v === "object") Object.entries(v).forEach(([k, x]) => walk(p ? `${p}/${k}` : k, x));
      else localStorage.setItem(keyFor(c, p), JSON.stringify(v));
    };
    walk(path, value);
  }

  const emit = () => subs.forEach((s) => s.cb(s.path ? getPath(tree, s.path) ?? null : tree));

  function applyOps(ops, write) {
    for (const [path, value] of Object.entries(ops)) {
      if (write) persist(code, path, value);
      tree = setPath(tree, path, value) || {};
    }
    emit();
    if (write) channel?.postMessage(ops);
  }

  function open(c) {
    code = c;
    tree = readRoom(c);
    channel?.close();
    channel = new BroadcastChannel(PREFIX + c);
    channel.onmessage = (e) => applyOps(e.data, false);
  }

  // The storage event is the authority: it converges every tab on what was actually saved.
  let resync = 0;
  addEventListener("storage", (e) => {
    if (!code || !e.key?.startsWith(keyFor(code, ""))) return;
    clearTimeout(resync);
    resync = setTimeout(() => { tree = readRoom(code); emit(); }, 30);
  });

  const join = (p, k) => [p, k].filter(Boolean).join("/");
  const write = async (ops) => applyOps(ops, true);
  let presenceRole = null;
  addEventListener("pagehide", () => {
    if (presenceRole && code) write({ [`presence/${presenceRole}`]: { online: false, at: Date.now() } });
  });
  addEventListener("pageshow", (e) => { if (e.persisted && presenceRole) api.setPresence(presenceRole); });

  const api = {
    mode: "demo",
    uid: () => uid,
    code: () => code,
    async ready() {},
    async createRoom() {
      let c;
      do { c = makeCode(); } while (storedKeys(c, "meta/hostUid").length);
      open(c);
      await write({ meta: { hostUid: uid, createdAt: Date.now(), storyVersion } });
      return c;
    },
    async resume(c) {
      if (!storedKeys(c, "meta/hostUid").length) return false;
      open(c);
      // A closed tab gets a new identity; in demo mode the TV simply takes the room back.
      await write({ "meta/hostUid": uid });
      return true;
    },
    async inspect(c) {
      const t = readRoom(c);
      if (!t.meta) return { exists: false };
      const slots = t.slots || {};
      const free = (r) => !slots[r] || slots[r] === uid || !t.presence?.[r]?.online;
      return { exists: true, taken: { moon: !free("moon"), star: !free("star") } };
    },
    async join(c, role) {
      const info = await api.inspect(c);
      if (!info.exists) return { ok: false, reason: "missing" };
      if (info.taken[role]) return { ok: false, reason: "taken" };
      open(c);
      const ops = { [`slots/${role}`]: uid };
      const partner = role === "moon" ? "star" : "moon";
      if (tree.slots?.[partner] === uid) ops[`slots/${partner}`] = null;
      await write(ops);
      return { ok: true };
    },
    subscribe(path, cb) {
      const s = { path, cb };
      subs.add(s);
      cb(path ? getPath(tree, path) ?? null : tree);
      return () => subs.delete(s);
    },
    onStatus(cb) {
      const f = () => cb(true);
      f();
      return () => {};
    },
    set: (path, value) => write({ [path]: value }),
    update: (path, map) => write(Object.fromEntries(Object.entries(map).map(([k, v]) => [join(path, k), v]))),
    async push(path, value) {
      const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
      await write({ [`${path}/${id}`]: value });
      return id;
    },
    remove: (path) => write({ [path]: null }),
    async deleteRoom() {
      if (!code) return;
      storedKeys(code, "").forEach((k) => localStorage.removeItem(k));
      tree = {};
      channel?.postMessage({ meta: null, slots: null, state: null });
      emit();
    },
    async setPresence(role) {
      presenceRole = role;
      await write({ [`presence/${role}`]: { online: true, at: Date.now() } });
    },
    serverNow: () => Date.now(),
  };
  return api;
}
