// A detective's phone. It writes only its own answers, marks, pins, notes, interviews and drafts.
import { loadStory } from "../story.js";
import { createTransport, cleanCode } from "../transport/index.js";
import { createAudio } from "../audio.js";
import * as S from "../state.js";
import { esc, rich, paint, store, registerServiceWorker, keepAwake } from "../ui.js";
import { viewerHtml } from "./evidence.js";
import { inboxHtml, unreadCount } from "./inbox.js";
import { suspectsHtml } from "./suspects.js";
import { interviewsHtml } from "./interviews.js";
import { boardHtml } from "./board.js";
import { notesHtml } from "./notes.js";
import { puzzleHtml } from "./puzzles.js";
import { accusationHtml } from "./accusation.js";

const params = new URLSearchParams(location.search);
const audio = createAudio("xa:phone:mute");
const app = document.getElementById("app");
const TABS = [["inbox", "Inbox", "✉"], ["suspects", "Suspects", "◉"], ["interviews", "Interviews", "❝"], ["board", "Board", "▦"], ["notes", "Notes", "✎"]];

let story, transport, demo;
let room = {};
let latest = null;             // last tree received, even while still joining
let code = null, role = null;
let joined = false;
let connected = false;
let screen = "join";           // join | game
let joinError = "";
const ui = { tab: "inbox", viewer: null, asText: false, zoom: false, flipped: false, marker: 0, suspect: "", sheetMin: false, editing: null, picks: {}, typing: null, tapMode: false, flash: null, banner: "", roleCard: false };
let failures = 0;
let typingTimer = 0, flashTimer = 0, bannerTimer = 0;

app.innerHTML = ["head", "main", "pill", "nav", "sheet", "viewer", "overlay", "banner"].map((n) => `<${n === "main" ? "main" : n === "nav" ? "nav" : "div"} id="${n}"></${n === "main" ? "main" : n === "nav" ? "nav" : "div"}>`).join("");
const els = Object.fromEntries([...app.children].map((n) => [n.id, n]));

const seenKey = () => `xa:seen:${code}:${role}`;
const snapKey = () => `xa:snap:${role}`;
const fail = (e) => console.warn("write failed", e?.code || e?.message || e);
// Nothing is written until the phone is back in its room (it may be browsing its saved copy).
const set = (path, value) => { if (joined) transport.set(path, value).catch(fail); };
const update = (path, map) => { if (joined) transport.update(path, map).catch(fail); };
const remove = (path) => { if (joined) transport.remove(path).catch(fail); };
const push = (path, value) => { if (joined) transport.push(path, value).catch(fail); };

// ---------- joining ----------
function remember() {
  sessionStorage.setItem("xa:me", JSON.stringify({ room: code, role }));
  if (!demo) store.set("xa:me", { room: code, role });
}
function remembered() {
  try { const own = JSON.parse(sessionStorage.getItem("xa:me")); if (own) return own; } catch { /* none */ }
  return store.get("xa:me");
}

async function join(nextCode, nextRole, name) {
  joinError = "";
  let result;
  try {
    await transport.ready();
    latest = null;
    result = await transport.join(nextCode, nextRole);
  } catch (e) {
    fail(e);
    joinError = "Could not connect. Check your connection and try again.";
    return render();
  }
  if (!result.ok) {
    const free = nextRole === "moon" ? "Star" : "Moon";
    joinError = result.reason === "missing" ? "There is no room with that code." : `That seat is taken. You can join as Detective ${free}.`;
    screen = "join";
    return render();
  }
  code = nextCode;
  role = nextRole;
  joined = true;
  screen = "game";
  remember();
  if (name) await set(`names/${role}`, name.slice(0, 24));
  transport.setPresence(role);
  keepAwake();
  if (latest) onRoom(latest);
  render();
}

function joinHtml() {
  const saved = remembered();
  const wanted = cleanCode(params.get("room") || "") || saved?.room || "";
  return `<div class="join-screen"><h1>THE CHRISTMAS ALIBI</h1><p lang="ja">聖夜のアリバイ</p>
    ${saved?.room && !params.get("room") ? `<button class="btn gold wide" data-act="rejoin">Rejoin room ${esc(saved.room)}?</button>` : ""}
    <form data-form="join">
      <label>Room code<input name="code" data-key="code" value="${esc(wanted)}" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label>
      <label>Your name (optional)<input name="name" data-key="name" maxlength="24" autocomplete="off"></label>
      <p>Who are you tonight?</p>
      <div class="pick-role">${story.roles.map((r) => `<button class="btn" name="role" value="${r.id}" data-key="role-${r.id}"><span class="symbol" lang="ja">${r.ja}</span>${esc(r.name)}<small>${esc(r.speciality)}</small></button>`).join("")}</div>
    </form>
    <p class="error" role="alert">${esc(joinError)}</p>
    ${demo ? '<p class="hint">Demo mode: this tab only works in the browser that is showing the story.</p>' : ""}</div>`;
}

// ---------- reacting to the room ----------
function onRoom(tree, error) {
  latest = tree;
  if (!joined) return;
  if (error === "denied") return lost("This seat or room is no longer yours. Join again to take it back.");
  if (!tree || !tree.meta) {
    if (tree === null || connected || demo) return lost("This room has been closed.");
    return;
  }
  if (tree.slots?.[role] !== transport.uid()) return lost("Your seat was released. Join again to take it back.");
  room = tree;
  store.set(snapKey(), { code, room });
  announce();
  render();
}

function lost(message) {
  joined = false;
  screen = "join";
  room = {};
  joinError = message;
  Object.assign(ui, { viewer: null, flash: null, roleCard: false });
  render();
}

/** New evidence and partner pins. */
function announce() {
  const visible = S.inventory(story, room, role);
  const seen = store.get(seenKey());
  const known = new Set(seen || []);
  const fresh = visible.filter((id) => !known.has(id));
  if (!fresh.length) return;
  store.set(seenKey(), visible);
  if (!seen && visible.length > 12) return; // joining late: no fanfare
  const delivered = fresh.filter((id) => story.evidenceById[id].assignedTo === role || story.evidenceById[id].assignedTo === "shared");
  if (!delivered.length) {
    const by = room.pinned?.[fresh[0]];
    return banner(by === "tv" ? "Evidence has been put on the shared board." : `${by === "moon" ? "Moon" : "Star"} pinned “${story.evidenceById[fresh[0]].title}”.`);
  }
  audio.cue("evidence-arrive");
  navigator.vibrate?.([120, 80, 120]);
  const busy = S.openPuzzle(story, room) && !ui.sheetMin || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName);
  if (busy) return banner("New evidence received.");
  ui.flash = true;
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => { ui.flash = null; ui.tab = "inbox"; ui.viewer = null; render(); }, 2000);
}

function banner(text) {
  ui.banner = text;
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { ui.banner = ""; render(); }, 4000);
}

// ---------- drawing ----------
function render() {
  if (screen === "join") {
    paint(els.main, joinHtml());
    for (const n of ["head", "pill", "nav", "sheet", "viewer", "overlay", "banner"]) paint(els[n], "");
    els.sheet.hidden = els.viewer.hidden = els.overlay.hidden = true;
    return;
  }
  const r = story.roleById[role];
  const ctx = { story, room, role, ui };
  paint(els.head, `<span class="symbol" lang="ja">${r.ja}</span><span>${esc(room.names?.[role] || r.name)}</span>
    <span class="lamp-status ${connected ? "" : "lost"}" role="status">${connected ? "" : "Reconnecting"}</span>
    <button class="icon-btn small" data-act="role-card" data-key="rolecard" aria-label="Identity card">ⓘ</button>
    <button class="icon-btn small" data-act="mute" data-key="mute" aria-label="Mute" aria-pressed="${audio.muted}">${audio.muted ? "🔇" : "🔊"}</button>`);

  const tabs = { inbox: inboxHtml, suspects: suspectsHtml, interviews: interviewsHtml, board: boardHtml, notes: notesHtml };
  paint(els.main, tabs[ui.tab](ctx));
  const unread = unreadCount(story, room, role);
  paint(els.nav, TABS.map(([id, label, icon]) => `<button data-act="tab" data-id="${id}" data-key="tab-${id}" class="${ui.tab === id ? "on" : ""}" aria-current="${ui.tab === id}"><span aria-hidden="true">${icon}</span>${label}${id === "inbox" && unread ? `<b class="count">${unread}</b>` : ""}</button>`).join(""));

  const puzzle = S.openPuzzle(story, room);
  const accusing = S.accusationOpen(story, room);
  const sheetOpen = (puzzle || accusing) && !ui.sheetMin;
  els.sheet.hidden = !sheetOpen;
  paint(els.sheet, sheetOpen ? `<button class="btn small minimise" data-act="minimise" data-key="min">Look at the evidence ▾</button>${puzzle ? puzzleHtml(ctx, puzzle) : accusationHtml(ctx)}` : "");
  paint(els.pill, (puzzle || accusing) && ui.sheetMin ? `<button class="btn gold" data-act="restore" data-key="restore">Return to ${puzzle ? "the puzzle" : "the accusation"} ▴</button>` : "");

  els.viewer.hidden = !ui.viewer;
  paint(els.viewer, ui.viewer && S.canSee(story, room, role, ui.viewer) ? viewerHtml(story, room, role, ui) : "");

  const overlay = overlayHtml();
  els.overlay.hidden = !overlay;
  paint(els.overlay, overlay);
  paint(els.banner, ui.banner ? `<p role="status">${esc(ui.banner)}</p>` : "");
}

function overlayHtml() {
  const r = story.roleById[role];
  if (ui.flash) return `<div class="flash"><h2>NEW EVIDENCE RECEIVED</h2><p lang="ja">新しい証拠</p></div>`;
  if (S.closingDue(story, room) && !S.readyFor(room, role, S.CLOSING_SCENE)) {
    const c = story.closingCards[role];
    return `<div class="card-face"><h2>${esc(c.title)}</h2>${c.text.split("\n\n").map((t) => `<p>${rich(t)}</p>`).join("")}<button class="btn gold wide" data-act="closing-done" data-key="closing">We have read them</button></div>`;
  }
  const due = S.roleCardDue(story, room) && !S.readyFor(room, role, S.ROLE_SCENE);
  if (ui.roleCard) {
    return `<div class="card-face identity"><p class="symbol big" lang="ja">${r.ja}</p><h2>${esc(r.name)}</h2><p>${esc(r.reading)} · ${esc(r.speciality)}</p><p>${rich(r.card)}</p><button class="btn gold wide" data-act="close-card" data-key="closecard">Close</button></div>`;
  }
  if (due) return `<div class="card-face"><p class="symbol big" lang="ja">${r.ja}</p><p>Your identity card is ready.</p><button class="btn gold wide" data-act="role-card" data-key="opencard">Open identity card</button></div>`;
  return "";
}

// ---------- actions ----------
function openEvidence(id) {
  Object.assign(ui, { viewer: id, asText: false, zoom: false, flipped: false, marker: 0 });
  if (!room.read?.[role]?.[id]) set(`read/${role}/${id}`, true);
  render();
  els.viewer.scrollTop = 0;
}

function typeAnswer(id) {
  const total = story.questions[id].answer.length;
  ui.typing = { id, shown: 0 };
  clearInterval(typingTimer);
  typingTimer = setInterval(() => {
    ui.typing.shown += 4;
    if (ui.typing.shown >= total) { clearInterval(typingTimer); ui.typing = null; }
    render();
  }, 40);
}

const changeDraft = (qid, value) => update("accusation", { [`draft/${qid}`]: value, "confirm/moon": false, "confirm/star": false });

const actions = {
  tab: (d) => { ui.tab = d.id; if (d.id !== "interviews") setTalking(""); els.main.scrollTop = 0; },
  open: (d) => openEvidence(d.id),
  "close-viewer": () => { ui.viewer = null; },
  "as-text": () => { ui.asText = !ui.asText; },
  zoom: () => { ui.zoom = !ui.zoom; },
  flip: () => { ui.flipped = !ui.flipped; },
  marker: (d) => { ui.marker = Number(d.n); },
  pin: (d) => {
    const key = `xa:pinwarned:${code}:${role}`;
    if (!store.get(key)) { store.set(key, true); return banner("Tell your partner about it first? Tap Pin again when you are ready."); }
    set(`pinned/${d.id}`, role);
  },
  suspect: (d) => { ui.suspect = d.id; setTalking(story.roleById[role].interviews.includes(d.id) ? d.id : ""); els.main.scrollTop = 0; },
  ask: (d) => { if (!S.isAsked(room, d.id)) { typeAnswer(d.id); set(`interviews/${d.id}`, { by: role, at: transport.serverNow() }); } },
  "finish-typing": () => { clearInterval(typingTimer); ui.typing = null; },
  "edit-note": (d) => { ui.editing = d.id; },
  "del-note": (d) => remove(`notes/${d.id}`),
  minimise: () => { ui.sheetMin = true; },
  restore: () => { ui.sheetMin = false; ui.viewer = null; },
  pick: (d) => {
    const id = S.openPuzzle(story, room)?.id;
    if (!id) return;
    const picks = (ui.picks[id] ||= {});
    if (d.row) picks[d.part] = { ...picks[d.part], [d.row]: d.value };
    else picks[d.part] = d.value;
  },
  lock: () => { const id = S.openPuzzle(story, room)?.id; if (id) set(`answers/${id}/${role}`, ui.picks[id]); },
  unlock: () => { const id = S.openPuzzle(story, room)?.id; if (id) remove(`answers/${id}/${role}`); },
  "ask-hint": () => { const id = S.openPuzzle(story, room).id; set(`ready/${role}/hint_${id}`, (room.hints?.[id] || 0) + 1); },
  "accept-hint": () => { const id = S.openPuzzle(story, room).id; set(`hints/${id}`, Math.min(3, (room.hints?.[id] || 0) + 1)); },
  "close-puzzle": () => { set(`ready/${role}/close_${S.openPuzzle(story, room).id}`, true); },
  draft: (d) => changeDraft(d.q, d.value),
  "draft-multi": (d) => {
    const current = { ...(room.accusation?.draft?.[d.q] || {}) };
    if (current[d.value]) delete current[d.value];
    else current[d.value] = true;
    changeDraft(d.q, Object.keys(current).length ? current : null);
  },
  mute: () => audio.setMuted(!audio.muted),
  "role-card": () => {
    ui.roleCard = true;
    if (S.roleCardDue(story, room)) set(`ready/${role}/${S.sceneKey(S.ROLE_SCENE)}`, true);
  },
  "close-card": () => { ui.roleCard = false; },
  "closing-done": () => set(`ready/${role}/${S.sceneKey(S.CLOSING_SCENE)}`, true),
  rejoin: () => { const me = remembered(); if (me) join(me.room, me.role); },
};

let talking = "";
function setTalking(suspect) {
  if (suspect === talking || !joined) return;
  talking = suspect;
  set(`ready/${role}/talk`, suspect || null);
}

document.addEventListener("click", (e) => {
  audio.unlock();
  const t = e.target.closest("[data-act]");
  if (!t || t.disabled || !actions[t.dataset.act]) return;
  actions[t.dataset.act](t.dataset);
  render();
});
document.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("g[data-act]")) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent("click", { bubbles: true })); }
  if (e.key === "Escape" && ui.viewer) { ui.viewer = null; render(); }
});

document.addEventListener("change", (e) => {
  const d = e.target.dataset;
  if (d.change !== "board") return;
  set(`board/${d.suspect}/${d.field}`, d.field === "note" ? e.target.value.slice(0, 120) || null : Number(e.target.value));
});

document.addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target;
  const data = Object.fromEntries(new FormData(form));
  const kind = form.dataset.form;
  if (kind === "join") {
    const chosenRole = e.submitter?.value;
    const c = cleanCode(data.code);
    if (c.length !== 6) { joinError = "The code has six characters."; return render(); }
    if (chosenRole) join(c, chosenRole, data.name.trim());
    return;
  }
  const text = (data.text || "").trim();
  if (kind === "note" && text) push("notes", { uid: transport.uid(), by: role, text, at: transport.serverNow() });
  if (kind === "edit-note" && text) { update(`notes/${form.dataset.id}`, { text }); ui.editing = null; }
  if (kind === "time") push("notes", { uid: transport.uid(), by: role, kind: "time", text: "", at: transport.serverNow(), ...data });
  if (kind !== "edit-note" && joined) { form.reset(); document.activeElement?.blur(); }
  render();
});

// ---------- CONFIRM: both hold together ----------
function confirmWrite(value) {
  if (!joined) return noteFailure();
  const write = transport.set(`accusation/confirm/${role}`, value);
  if (!value) return void write.catch(fail);
  const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 4000));
  Promise.race([write, timeout]).catch((e) => { fail(e); noteFailure(); });
  if (!connected) noteFailure();
}
function noteFailure() {
  if (++failures >= 2 && !ui.tapMode) { ui.tapMode = true; render(); }
}
let pressing = false;
function release() {
  if (!pressing) return;
  pressing = false;
  if (!room.accusation?.submitted) confirmWrite(false);
}
document.addEventListener("pointerdown", (e) => {
  const b = e.target.closest("#confirm");
  if (!b || b.disabled || ui.tapMode) return;
  pressing = true;
  confirmWrite(true);
});
document.addEventListener("pointerup", release);
document.addEventListener("pointercancel", release);
document.addEventListener("click", (e) => {
  const b = e.target.closest("#confirm");
  if (b && !b.disabled && ui.tapMode) confirmWrite(!room.accusation?.confirm?.[role]);
});
document.addEventListener("keydown", (e) => {
  if (e.target.id === "confirm" && !ui.tapMode && !e.repeat && (e.key === " " || e.key === "Enter")) { e.preventDefault(); pressing = true; confirmWrite(true); }
});
document.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") release(); });
document.addEventListener("contextmenu", (e) => { if (e.target.closest("#confirm")) e.preventDefault(); });

// ---------- start ----------
async function boot() {
  registerServiceWorker();
  story = await loadStory();
  demo = params.get("demo") === "1";
  transport = await createTransport({ demo, storyVersion: story.meta.version });
  demo = transport.mode === "demo";
  // Three tabs on one computer cannot be held at once.
  ui.tapMode = demo && params.get("hold") !== "1";

  const saved = remembered();
  const wanted = cleanCode(params.get("room") || "");
  const wantedRole = S.ROLES.includes(params.get("role")) ? params.get("role") : null;
  const auto = saved && (!wanted || saved.room === wanted) && (!wantedRole || saved.role === wantedRole) ? saved
    : wanted && wantedRole ? { room: wanted, role: wantedRole } : null;

  transport.subscribe("", onRoom);
  transport.onStatus((ok) => { connected = ok; if (screen === "game") render(); });

  // Show what was downloaded while the connection comes back.
  const snap = auto && store.get(`xa:snap:${auto.role}`);
  if (snap && snap.code === auto.room) {
    ({ room } = snap);
    ({ room: code, role } = auto);
    screen = "game";
  }
  render();
  if (auto) await retryJoin(auto.room, auto.role);
}

async function retryJoin(c, r) {
  await join(c, r);
  if (!joined && screen === "game") setTimeout(() => retryJoin(c, r), 3000);
}

boot();
