import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { buildStory } from "../../js/story.js";
import * as S from "../../js/state.js";
import * as E from "../../js/engine.js";
import { score } from "../../js/scoring.js";

const story = buildStory(JSON.parse(fs.readFileSync("data/story.json", "utf8")));
const at = (sceneId, beatIndex = 0, extra = {}) => ({ state: { sceneId, beatIndex, updatedAt: 1 }, ...extra });
const beatIndex = (sceneId, type, id) => story.sceneById[sceneId].beats.findIndex((b) => b.type === type && (!id || b.id === id));
const correct = (p) => Object.fromEntries(p.parts.map((q) => [q.role, { [q.id]: q.answer }]));

test("reducer sets and deletes paths without mutating", () => {
  const a = { x: { y: 1 } };
  assert.deepEqual(S.reduce(a, { "x/z": 2 }), { x: { y: 1, z: 2 } });
  assert.deepEqual(a, { x: { y: 1 } });
  assert.deepEqual(S.reduce(a, { "x/y": null }), {});
});

test("evidence visibility by role and pin", () => {
  let room = { delivered: { E01: true, E05: true, E09: true } };
  assert.deepEqual(S.inventory(story, room, "moon"), ["E01", "E05"]);
  assert.deepEqual(S.inventory(story, room, "star"), ["E01", "E09"]);
  room = S.reduce(room, { "pinned/E05": "moon" });
  assert.deepEqual(S.inventory(story, room, "star"), ["E01", "E05", "E09"]);
});

test("delivery is idempotent", () => {
  const scene = "2.3";
  let room = at(scene, beatIndex(scene, "release"));
  room = S.reduce(room, E.entryPatch(story, room, 1));
  assert.equal(Object.keys(room.delivered).length, 9);
  assert.deepEqual(E.entryPatch(story, room, 2), {});
});

test("gates block until the task is complete", () => {
  let room = at("1.0", story.sceneById["1.0"].beats.length - 1);
  assert.deepEqual(E.blocker(story, room).waiting, ["moon", "star"]);
  room = S.reduce(room, { "slots/moon": "a", "slots/star": "b" });
  assert.equal(E.blocker(story, room), null);
  assert.deepEqual(E.nextPosition(story, room), { sceneId: "1.1", beatIndex: 0 });
});

test("readReleased needs each player to open their own and shared items", () => {
  let room = { read: { moon: { E01: true, E02: true }, star: { E01: true } } };
  assert.deepEqual(S.taskStatus(story, room, "readReleased", "2.1").waiting, ["star"]);
});

test("press questions unlock only with the pin", () => {
  const presses = Object.values(story.questions).filter((q) => q.kind === "press");
  assert.ok(presses.length);
  for (const q of presses) {
    const all = Object.fromEntries(S.releaseOrder(story).map((id) => [id, true]));
    const room = { delivered: all };
    const personal = q.requiresShared.filter((id) => story.evidenceById[id].assignedTo !== "shared");
    assert.equal(S.pressUnlocked(story, room, q), personal.length === 0, q.id);
    const pinned = { delivered: all, pinned: Object.fromEntries(personal.map((id) => [id, "moon"])) };
    assert.equal(S.pressUnlocked(story, pinned, q), true, q.id);
  }
});

test("puzzle checking: wrong resets and counts, right solves", () => {
  for (const p of story.puzzles) {
    const bi = beatIndex(p.scene, "puzzle", p.id);
    let room = at(p.scene, bi, { answers: { [p.id]: correct(p) } });
    assert.ok(E.reactionPatch(story, room, 5)[`solved/${p.id}`].at, p.id);
    const wrong = structuredClone(correct(p));
    wrong[p.parts[0].role][p.parts[0].id] = "nope";
    room = at(p.scene, bi, { answers: { [p.id]: wrong } });
    room = S.reduce(room, E.reactionPatch(story, room, 5));
    assert.equal(S.attemptsOf(room, p.id), 1);
    assert.equal(S.isSolved(room, p.id), false);
    assert.equal(room.answers, undefined);
  }
});

test("close puzzle needs three hints", () => {
  const p = story.puzzles[0];
  let room = at(p.scene, beatIndex(p.scene, "puzzle", p.id), { ready: { moon: { close_P1: true } }, hints: { P1: 2 } });
  assert.deepEqual(E.reactionPatch(story, room, 1), {});
  room = S.reduce(room, { "hints/P1": 3 });
  assert.ok(E.reactionPatch(story, room, 1)["solved/P1"].at);
});

test("override unblocks interviews and puzzles", () => {
  let room = at("3.2", beatIndex("3.2", "interviews"));
  room = S.reduce(room, E.overridePatch(story, room, 1));
  assert.equal(E.blocker(story, room), null);
  room = at("2.4", beatIndex("2.4", "puzzle"));
  room = S.reduce(room, E.overridePatch(story, room, 1));
  assert.equal(S.isSolved(room, "P1"), true);
});

test("scoring: perfect, partial, wrong culprit with right evidence", () => {
  const perfect = { who: "mizuno", motive: "hero", what: "b", proof: { E05: true, E23: true, E26: true, E28: true }, alibi: ["E08", "E24"] };
  assert.equal(score(story.accusation, perfect).total, 100);
  const partial = { who: "mizuno", proof: { E05: true, E01: true }, alibi: ["E08"] };
  assert.equal(score(story.accusation, partial).total, 42.5);
  const wrong = { ...perfect, who: "toru" };
  assert.equal(score(story.accusation, wrong).total, 70);
  assert.equal(score(story.accusation, {}).rank.min, 0);
});

test("chapter start delivers and pins everything earlier", () => {
  for (const c of [2, 3, 4, 5]) {
    const room = S.reduce({}, S.chapterStartPatch(story, c, 1));
    const prior = S.beforeChapter(story, c);
    assert.equal(Object.keys(room.delivered || {}).length, prior.evidence.length);
    assert.equal(Object.keys(room.pinned || {}).length, prior.evidence.length);
    assert.equal(room.state.sceneId, S.chapterFirstScene(story, c).id);
    if (c >= 4) assert.equal(S.essentialLeft(story, room).length, 0);
  }
});

test("chapter restart rewinds later progress only", () => {
  let room = S.reduce({}, S.chapterStartPatch(story, 5, 1));
  room = S.reduce(room, { "read/moon/E28": true, "answers/P4/moon": { a: "2000" }, "accusation/submitted": true, "ready/moon/1_7": true });
  room = S.reduce(room, S.restartPatch(story, room, 4, 2));
  assert.equal(room.state.sceneId, "4.1");
  assert.equal(room.delivered.E28, undefined);
  assert.equal(room.delivered.E05, true);
  assert.equal(S.isSolved(room, "P4"), false);
  assert.equal(S.isSolved(room, "P1"), true);
  assert.equal(room.accusation, undefined);
  assert.equal(room.ready.moon["1_7"], true);
});

test("walking the whole story visits every scene and releases every item", () => {
  let room = at("1.0");
  const seen = new Set();
  for (let i = 0; i < 600; i++) {
    seen.add(room.state.sceneId);
    room = S.reduce(room, E.entryPatch(story, room, i));
    room = S.reduce(room, E.overridePatch(story, room, i));
    const next = E.nextPosition(story, room);
    if (!next) break;
    room = S.reduce(room, E.statePatch(next, i));
  }
  assert.equal(seen.size, story.scenes.length);
  assert.equal(Object.keys(room.delivered).length, story.evidence.length);
});

test("every evidence item has its own treatment", async () => {
  const { TREATMENTS } = await import("../../js/phone/evidence.js");
  assert.deepEqual([...TREATMENTS].sort(), story.evidence.map((e) => e.id));
});

test("the service worker precaches every file the site is made of", () => {
  const sw = fs.readFileSync("sw.js", "utf8");
  const files = ["css", "js", "assets", "data"].flatMap((d) => fs.readdirSync(d, { recursive: true }).map((f) => `${d}/${f}`))
    .filter((f) => fs.statSync(f).isFile() && /\.(js|css|json|woff2|png)$/.test(f) && !/config(\.example)?\.js$/.test(f));
  assert.deepEqual(files.filter((f) => !sw.includes(`"${f}"`)), []);
});

test("only the victim's three letters use the green ink", () => {
  const css = fs.readFileSync("css/evidence.css", "utf8");
  assert.equal(css.match(/var\(--green-ink\)/g).length, 1);
  const js = fs.readFileSync("js/phone/evidence.js", "utf8");
  const users = [...js.matchAll(/^  (E\d\d)[^\n]*victim-hand/gm)].map((m) => m[1]);
  assert.deepEqual(users, ["E03", "E20", "E25"]);
});
