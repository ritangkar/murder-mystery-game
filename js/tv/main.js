// The TV: storyteller, game master, and the only device that moves the story.
import { loadStory } from "../story.js";
import { createTransport } from "../transport/index.js";
import { createAudio, SCENE_MUSIC, INTERVIEW_TONES } from "../audio.js";
import * as S from "../state.js";
import * as E from "../engine.js";
import { esc, rich, sentences, store, paint, keepAwake, registerServiceWorker } from "../ui.js";
import { createStage } from "./stage.js";
import { backdrop } from "./backdrops.js";
import { lobbyHtml } from "./lobby.js";
import { scorePages, recapPages } from "./finale.js";

const params = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);
const audio = createAudio("xa:tv:mute");
const stage = createStage($("bg"), $("fx"));
const options = store.get("xa:tv:options", { auto: false, voice: false });

let story, transport, room = {}, backgrounds = {};
let code = null;
let review = null;           // index of an earlier beat being re-read
let entered = "";            // position whose entry effects have run
let beatStart = 0;
let revealUntil = 0;
let lastPress = 0;
let talking = [];
let timers = {};
let menuOpen = false;
let started = false;

const later = (name, ms, fn) => { clearTimeout(timers[name]); timers[name] = setTimeout(fn, ms); };
const cancel = (name) => { clearTimeout(timers[name]); delete timers[name]; };
const write = (patch) => (Object.keys(patch).length ? transport.update("", patch).catch((e) => console.warn("write failed", e.code || e.message)) : Promise.resolve());

const index = () => room.state?.beatIndex || 0;
const position = () => `${room.state?.sceneId}:${index()}`;

// ---------- advancing ----------
function goNext() {
  const next = E.nextPosition(story, room);
  if (next) write(E.statePatch(next, transport.serverNow()));
}

function pageCount() {
  const beat = S.beatOf(story, room);
  if (beat?.type === "scoreboard") return scorePages(story, room).length;
  if (beat?.type === "clueRecap") return recapPages(story).length;
  return 1;
}

/** One press of the forward control. */
function press() {
  if (!started || menuOpen || !room.state) return;
  const now = performance.now();
  if (now - lastPress < 400) return;
  lastPress = now;

  if (now < revealUntil) {
    revealUntil = 0;
    $("content").classList.add("done");
    return;
  }
  if (review != null) {
    review = nextVisible(review, 1);
    if (review >= index()) review = null;
    return render();
  }
  const beat = S.beatOf(story, room);
  if ((beat.type === "pause" || beat.type === "sfx") && now - beatStart < 1000) return;
  const page = room.state.page || 0;
  if (page < pageCount() - 1) return void write({ state: { ...room.state, page: page + 1, updatedAt: transport.serverNow() } });
  const block = E.blocker(story, room);
  if (block) return $("waiting").classList.add("shake"), void later("shake", 600, () => $("waiting").classList.remove("shake"));
  goNext();
}

const VISIBLE = new Set(["narration", "dialogue", "title", "onSolved"]);
function nextVisible(from, step) {
  const beats = S.sceneOf(story, room).beats;
  for (let i = from + step; i >= 0 && i < index(); i += step) if (VISIBLE.has(beats[i].type)) return i;
  return step > 0 ? index() : from;
}

function back() {
  if (!started || menuOpen) return;
  if (room.state?.page > 0 && pageCount() > 1) return void write({ state: { ...room.state, page: room.state.page - 1, updatedAt: transport.serverNow() } });
  const from = review ?? index();
  const to = nextVisible(from, -1);
  if (to !== from) { review = to; render(); }
}

// ---------- effects when the story reaches a new beat ----------
function enter() {
  const scene = S.sceneOf(story, room);
  const beat = scene.beats[index()];
  const previousScene = entered.split(":")[0];
  entered = position();
  beatStart = performance.now();
  review = null;
  for (const name of ["auto", "beat", "solved"]) cancel(name);
  $("content").classList.remove("done");

  if (previousScene !== scene.id) {
    cancel("music");
    cancel("caption");
    $("caption").textContent = "";
    const after = scene.beats.slice(0, index()).some((b) => b.cue === "music-stops");
    audio.music(after ? null : SCENE_MUSIC[scene.id]);
    talking = [];
  }

  if (beat.type === "sfx") {
    const seconds = audio.cue(beat.cue);
    const caption = beat.cue.startsWith("carillon") ? `[The bells play ${beat.cue.endsWith("silent-night") ? "Silent Night" : "O Holy Night"}]` : "";
    if (caption) {
      $("caption").textContent = caption;
      later("caption", Math.max(8000, seconds * 1000), () => { $("caption").textContent = ""; });
      const resume = scene.id === "1.3" ? "MU2" : scene.id === "1.4" ? "MU1" : null;
      if (resume) later("music", seconds * 1000, () => audio.music(resume));
    }
    // At midnight the bells are heard out before anything else happens.
    const wait = scene.id === "4.1" && caption ? Math.max(seconds, 4) * 1000 : 60;
    later("beat", wait, goNext);
  } else if (beat.type === "pause") {
    later("beat", beat.seconds * 1000, goNext);
  } else if (beat.type === "release" || beat.type === "music") {
    later("beat", 120, goNext);
  }
  speak(beat);
}

function speak(beat) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  if (!options.voice || !beat.text) return;
  const voice = speechSynthesis.getVoices().find((v) => v.lang.startsWith("en"));
  if (!voice) return;
  const u = new SpeechSynthesisUtterance(beat.text);
  u.voice = voice;
  u.rate = 0.95;
  speechSynthesis.speak(u);
}

function schedule() {
  const scene = S.sceneOf(story, room);
  const beat = scene.beats[index()];
  // A solved puzzle, a submitted accusation and a correct answer move on by themselves.
  const done = (beat.type === "puzzle" && S.isSolved(room, beat.id)) ||
    (beat.type === "accusation" && room.accusation?.submitted) ||
    (beat.type === "accusationResponse" && room.accusation?.draft?.who === story.accusation.questions[0].answer);
  if (done) {
    if (!timers.solved) {
      if (beat.type === "puzzle") audio.cue("flourish");
      timers.solved = setTimeout(() => { delete timers.solved; goNext(); }, beat.type === "accusationResponse" ? 50 : 1800);
    }
    return;
  }
  cancel("auto");
  const next = scene.beats[index() + 1];
  if (options.auto && !E.NO_AUTOPLAY.has(scene.id) && VISIBLE.has(beat.type) && next && !["release", "puzzle", "interviews", "accusation"].includes(next.type) && review == null) {
    const words = (beat.text || "").split(/\s+/).length;
    later("auto", Math.max(0, revealUntil - performance.now()) + (words / 140) * 60000 + 1000, goNext);
  }
}

// ---------- drawing ----------
const roleName = (r) => room.names?.[r] || (r === "moon" ? "Moon" : "Star");
const WAITING = {
  join: "has not joined yet", readRole: "is still opening a card", readReleased: "is still reading", puzzle: "is still thinking",
  interviews: "is still asking questions", accusation: "has not confirmed", readClosing: "is still reading",
};
function waitingText(block) {
  const [kind] = block.task.split(":");
  const names = block.waiting.map(roleName);
  if (!names.length) return "";
  const phrase = names.length > 1 ? WAITING[kind].replace(/^is /, "are ").replace(/^has /, "have ") : WAITING[kind];
  return `${names.join(" and ")} ${phrase}`;
}

const lamps = (lit) => `<div class="seats">${S.ROLES.map((r) => `<div class="seat ${lit(r) ? "lit" : ""}"><span class="symbol" lang="ja">${story.roleById[r].ja}</span><small>${esc(roleName(r))}</small></div>`).join("")}</div>`;

function textBlock(beat, scene) {
  const reveal = (text) => sentences(text).map((s, i) => `<span class="s" style="animation-delay:${i * 0.8}s">${rich(s)}</span>`).join("");
  switch (beat.type) {
    case "narration": return `<p class="narration">${reveal(beat.text)}</p>`;
    case "dialogue": return `<div class="dialogue"><p class="speaker">${esc(beat.speaker)}</p><p class="line">${reveal(beat.text)}</p></div>`;
    case "title": return `<div class="title ${beat.text.length > 34 ? "long" : ""}"><h2>${rich(beat.text)}</h2>${beat.ja ? `<p lang="ja">${esc(beat.ja)}</p>` : ""}</div>`;
    case "onSolved": return `<div class="solved"><p class="kicker">${esc(story.puzzleById[beat.id].title)}</p><p class="narration">${reveal(story.puzzleById[beat.id].solved)}</p></div>`;
    case "puzzle": {
      const p = story.puzzleById[beat.id];
      const solved = S.isSolved(room, p.id);
      const attempts = S.attemptsOf(room, p.id);
      return `<div class="puzzle ${solved ? "flourish" : ""}"><p class="kicker">${solved ? "Solved" : "On your phones"}</p><h2>${esc(p.title)}</h2><p class="body">${rich(p.prompt)}</p>
        ${lamps((r) => solved || !!room.answers?.[p.id]?.[r])}${attempts && !solved ? `<p class="nudge">${rich(p.nudge)}</p>` : ""}</div>`;
    }
    case "interviews": return `<div class="title long"><h2>The interrogations</h2><p class="body">Each question can be asked once. Listen to the answers.</p></div>`;
    case "candle": return `<div class="candle" style="--burn:${beat.minutes * 60}s"><i class="flame"></i><i class="wax"></i></div><p class="body centre">Talk it through. Look at everything again.</p>`;
    case "accusation": return room.accusation?.submitted ? "" : `<div class="title long"><h2>Make your accusation</h2>${lamps((r) => !!room.accusation?.confirm?.[r])}</div>`;
    case "accusationResponse": return room.accusation?.draft?.who === story.accusation.questions[0].answer ? "" : `<p class="narration">${reveal(story.accusation.wrongCulprit)}</p>`;
    case "closingCards": return `<div class="title long"><h2>${esc(scene.next.label)}</h2>${lamps((r) => S.readyFor(room, r, scene.id))}</div>`;
    case "scoreboard": return scorePages(story, room)[room.state.page || 0] || "";
    case "clueRecap": return recapPages(story)[room.state.page || 0] || "";
    default: return null;
  }
}

function render() {
  if (!started || !room.state) return;
  const scene = S.sceneOf(story, room);
  const i = review ?? index();
  const beat = scene.beats[i];
  const view = backdrop({
    story, sceneId: scene.id, beatIndex: i, talking,
    confirms: S.ROLES.filter((r) => room.accusation?.confirm?.[r]).length,
    submitted: !!room.accusation?.submitted,
  });
  stage.show(view, backgrounds[scene.id]);

  const content = $("content");
  const lobby = scene.id === "1.0" && index() === 0;
  content.dataset.scene = scene.id;
  content.dataset.beat = i;
  content.dataset.type = beat.type;
  content.classList.toggle("lobby-mode", lobby);

  let html = lobby ? lobbyHtml(story, room, code, transport.mode === "demo") : textBlock(beat, scene);
  // Sounds leave the words on screen; silences and deliveries clear it.
  if (html == null) html = beat.type === "sfx" && beat.cue !== "music-stops" ? content._html || "" : "";
  if (scene.next.type === "end" && i === scene.beats.length - 1) {
    html += `<div class="end-actions"><button class="btn gold" data-action="replay">REPLAY</button><button class="btn" data-action="new">NEW ROOM</button></div>`;
  }
  if (paint(content, html)) {
    content.classList.remove("done");
    const spans = content.querySelectorAll(".s").length;
    revealUntil = spans ? performance.now() + (spans - 1) * 800 + 900 : 0;
  }

  const block = E.blocker(story, room);
  const atEnd = index() === scene.beats.length - 1;
  const waiting = block && !lobby && (atEnd || E.beatTask(story, room, S.beatOf(story, room)));
  $("waiting").textContent = waiting ? waitingText(block) : "";
  const cont = $("continue");
  cont.hidden = lobby || review != null || scene.next.type === "end" || !(atEnd && !block);
  $("skip").hidden = !waiting;
  $("review").textContent = review != null ? "Looking back · press to return" : "";
  [...$("progress").children].forEach((seg, c) => {
    const scenes = story.scenes.filter((s) => s.chapter === c + 1);
    const at = scenes.findIndex((s) => s.id === scene.id);
    seg.style.setProperty("--fill", scene.chapter > c + 1 ? 1 : scene.chapter < c + 1 ? 0 : (at + 1) / scenes.length);
  });
  $("mute").textContent = audio.muted ? "🔇" : "🔊";
  $("mute").setAttribute("aria-pressed", audio.muted);
  $("offline").hidden = !transport.offline;
}

// ---------- the room ----------
let processing = false;
function process() {
  if (processing || !started) return;
  processing = true;
  queueMicrotask(() => {
    processing = false;
    if (!room.state) return;
    const now = transport.serverNow();
    write({ ...E.entryPatch(story, room, now), ...E.reactionPatch(story, room, now) });

    const both = S.accusationOpen(story, room) && S.ROLES.every((r) => room.accusation?.confirm?.[r]);
    if (both) {
      if (!timers.confirm) timers.confirm = setTimeout(() => { delete timers.confirm; write({ "accusation/submitted": true }); }, 600);
    } else cancel("confirm");

    if (position() !== entered) enter();
    render();
    schedule();
    const chapter = S.sceneOf(story, room).chapter;
    const saved = store.get("xa:tv", {});
    store.set("xa:tv", { code, reached: Math.max(saved.reached || 1, chapter), snapshot: room });
  });
}

function onRoom(tree, error) {
  if (error || !tree) return;
  const before = room;
  room = tree;
  // Brighten the window of whoever is being questioned.
  if (before.state && story) {
    const open = S.ROLES.map((r) => room.ready?.[r]?.talk).filter(Boolean);
    const fresh = open.filter((s) => !talking.includes(s));
    if (S.sceneOf(story, room).id === "3.2" && fresh.length) audio.tone(INTERVIEW_TONES[fresh[0]]);
    talking = open;
    if (S.ROLES.some((r) => room.slots?.[r] && !before.slots?.[r])) audio.cue("lamp");
  }
  process();
}

// ---------- starting ----------
async function connect(action) {
  audio.unlock();
  keepAwake();
  document.documentElement.requestFullscreen?.().catch(() => {});
  const gate = $("gate");
  gate.querySelectorAll("button").forEach((b) => { b.disabled = true; });
  try {
    await action();
  } catch (e) {
    console.warn(e);
    gate.querySelector(".error").textContent = "Could not connect. Check the internet connection and try again.";
    gate.querySelectorAll("button").forEach((b) => { b.disabled = false; });
    return;
  }
  gate.hidden = true;
  started = true;
  transport.setPresence("tv");
  process();
}

async function newRoom(chapter = 1) {
  code = await transport.createRoom();
  const now = transport.serverNow();
  await transport.update("", chapter > 1 ? S.chapterStartPatch(story, chapter, now) : E.statePatch({ sceneId: "1.0", beatIndex: 0 }, now));
  store.set("xa:tv", { code, reached: Math.max(store.get("xa:tv", {}).reached || 1, chapter) });
  entered = "";
}

function chapterButtons(reached) {
  return Array.from({ length: reached - 1 }, (_, i) => `<button class="btn" data-chapter="${i + 2}">Start from Chapter ${i + 2}</button>`).join("");
}

function showGate() {
  const saved = store.get("xa:tv", {});
  const gate = $("gate");
  gate.hidden = false;
  gate.innerHTML = `<div class="gate-card"><h1>THE CHRISTMAS ALIBI</h1><p lang="ja">聖夜のアリバイ</p>
    ${saved.code ? `<p class="welcome">Welcome back</p><button class="btn gold" data-gate="resume">Resume the case</button>` : `<button class="btn gold" data-gate="start">START EXPERIENCE</button>`}
    <p class="error" role="alert"></p><div class="more">${saved.code ? `<button class="btn" data-gate="start">New room</button>` : ""}${chapterButtons(saved.reached || 1)}</div>
    ${transport.mode === "demo" ? "<small>Demo mode: everything stays in this browser.</small>" : ""}</div>`;
  gate.querySelector(".gold").focus();
}

$("gate").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.gate === "start") connect(() => newRoom(1));
  else if (b.dataset.chapter) connect(() => newRoom(Number(b.dataset.chapter)));
  else if (b.dataset.gate === "resume") connect(async () => {
    const saved = store.get("xa:tv", {});
    if (!(await transport.resume(saved.code))) {
      store.set("xa:tv", { reached: saved.reached });
      showGate();
      $("gate").querySelector(".error").textContent = "That room can no longer be opened. Start a new one from a chapter you had reached.";
      throw new Error("room gone");
    }
    code = saved.code;
  });
});

// ---------- menu, dialogs and controls ----------
function menuItems() {
  const chapter = S.sceneOf(story, room).chapter;
  const reached = Math.max(store.get("xa:tv", {}).reached || 1, chapter);
  return [
    ["resume", "Resume"],
    ["restart", `Restart chapter ${chapter}`],
    ["auto", `Auto-play: ${options.auto ? "on" : "off"}`],
    ...("speechSynthesis" in window && speechSynthesis.getVoices().some((v) => v.lang.startsWith("en")) ? [["voice", `Read aloud: ${options.voice ? "on" : "off"}`]] : []),
    ["mute", audio.muted ? "Sound: off" : "Sound: on"],
    ["seat-moon", "Release Moon's seat"],
    ["seat-star", "Release Star's seat"],
    ["new", "New room"],
    ...Array.from({ length: reached - 1 }, (_, i) => [`chapter-${i + 2}`, `New room from Chapter ${i + 2}`]),
    ["end", "End game and delete room"],
  ];
}

function openMenu() {
  if (!started) return;
  menuOpen = true;
  const menu = $("menu");
  menu.hidden = false;
  menu.innerHTML = `<div class="menu-card"><h2>Menu</h2><p class="hint">Room ${esc(code || "")}</p>${menuItems().map(([a, label]) => `<button class="btn" data-menu="${a}">${label}</button>`).join("")}</div>`;
  menu.querySelector("button").focus();
}
function closeMenu() {
  menuOpen = false;
  $("menu").hidden = true;
  lastPress = performance.now();
}

function confirmBox(message, yes, action) {
  menuOpen = true;
  const menu = $("menu");
  menu.hidden = false;
  menu.innerHTML = `<div class="menu-card"><p class="body">${esc(message)}</p><button class="btn" data-menu="yes">${esc(yes)}</button><button class="btn gold" data-menu="resume">Cancel</button></div>`;
  menu._yes = action;
  menu.querySelector(".gold").focus();
}

async function restartScene(chapter) {
  entered = "";
  await write(S.restartPatch(story, room, chapter, transport.serverNow()));
}

$("menu").addEventListener("click", async (e) => {
  const action = e.target.closest("button")?.dataset.menu;
  if (!action) return;
  const reopen = () => { openMenu(); $("menu").querySelector(`[data-menu="${action}"]`)?.focus(); };
  if (action === "resume") return closeMenu();
  if (action === "yes") { closeMenu(); return $("menu")._yes(); }
  if (action === "auto" || action === "voice") { options[action] = !options[action]; store.set("xa:tv:options", options); schedule(); return reopen(); }
  if (action === "mute") { audio.setMuted(!audio.muted); render(); return reopen(); }
  if (action === "restart") return confirmBox("Restart this chapter from its beginning?", "Restart the chapter", () => restartScene(S.sceneOf(story, room).chapter));
  if (action.startsWith("seat-")) {
    const r = action.slice(5);
    return confirmBox(`Release ${r === "moon" ? "Moon" : "Star"}'s seat so that another phone can take it?`, "Release the seat", () => transport.remove(`slots/${r}`));
  }
  if (action === "new" || action.startsWith("chapter-")) {
    const chapter = action === "new" ? 1 : Number(action.split("-")[1]);
    return confirmBox("Start a new room? Both phones will need to join it.", "Start a new room", async () => { room = {}; await newRoom(chapter); transport.setPresence("tv"); process(); });
  }
  if (action === "end") {
    return confirmBox("End the game and delete this room for everyone?", "End and delete", async () => {
      started = false;
      audio.silence();
      await transport.deleteRoom();
      store.set("xa:tv", { reached: store.get("xa:tv", {}).reached });
      room = {};
      location.reload();
    });
  }
});

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-action]");
  if (b) {
    if (b.dataset.action === "begin") { if (room.slots?.moon && room.slots?.star) { lastPress = 0; revealUntil = 0; press(); } }
    else if (b.dataset.action === "replay") restartScene(1);
    else if (b.dataset.action === "new") newRoom(1).then(() => { transport.setPresence("tv"); process(); });
    return;
  }
  if (e.target.closest("#continue")) return press();
  if (e.target.closest("button, a, #gate, #menu")) return;
  press();
});
$("mute").addEventListener("click", () => { audio.unlock(); audio.setMuted(!audio.muted); render(); });
$("menu-button").addEventListener("click", openMenu);

// Hold to override a blocked step.
let holding = null;
function holdStart(source) {
  if (holding || menuOpen || !E.blocker(story, room)) return;
  $("skip").classList.add("holding");
  holding = { source, timer: setTimeout(() => {
    holdEnd();
    confirmBox("Skip this step? Anything unfinished is completed for you.", "Skip this step", () => {
      const block = E.blocker(story, room);
      if (!block) return;
      if (E.skippable(block) || block.task === "join") goNext();
      else write(E.overridePatch(story, room, transport.serverNow()));
    });
  }, 3000) };
}
function holdEnd() {
  clearTimeout(holding?.timer);
  holding = null;
  $("skip").classList.remove("holding");
}
for (const type of ["pointerup", "pointercancel"]) document.addEventListener(type, holdEnd);
$("skip").addEventListener("pointerdown", () => holdStart("pointer"));
$("skip").addEventListener("contextmenu", (e) => e.preventDefault());

const FORWARD = new Set(["ArrowRight", " ", "Enter"]);
document.addEventListener("keydown", (e) => {
  if (!started) return;
  if (["Escape", "Backspace", "GoBack", "BrowserBack"].includes(e.key)) {
    e.preventDefault();
    return menuOpen ? closeMenu() : openMenu();
  }
  if (menuOpen) {
    if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      const items = [...$("menu").querySelectorAll("button")];
      const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1;
      items[(items.indexOf(document.activeElement) + step + items.length) % items.length]?.focus();
    }
    return;
  }
  if (e.key === "m" || e.key === "M") { audio.setMuted(!audio.muted); return render(); }
  if (e.key === "ArrowLeft") return back();
  if (!FORWARD.has(e.key)) return;
  const focused = document.activeElement?.closest?.("button:not(#continue):not(#skip), a");
  if (focused && e.key !== "ArrowRight") return;
  e.preventDefault();
  if (e.repeat) return;
  if (E.blocker(story, room) && review == null) holdStart("key");
  press();
});
document.addEventListener("keyup", (e) => { if (FORWARD.has(e.key) && holding?.source === "key") holdEnd(); });

async function boot() {
  registerServiceWorker();
  story = await loadStory();
  transport = await createTransport({ demo: params.get("demo") === "1", storyVersion: story.meta.version });
  transport.subscribe("", onRoom);
  transport.onStatus((ok) => { transport.offline = !ok; if (started) $("offline").hidden = ok; });
  try {
    const res = await fetch(new URL("../../assets/manifest.json", import.meta.url));
    backgrounds = (await res.json()).backgrounds || {};
  } catch { /* optional art */ }
  showGate();
}
boot();
