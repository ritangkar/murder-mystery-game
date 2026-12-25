// Loads data/story.json, builds lookup maps and freezes everything.
const byId = (list) => Object.freeze(Object.fromEntries(list.map((x) => [x.id, x])));

function deepFreeze(o) {
  if (o && typeof o === "object" && !Object.isFrozen(o)) {
    Object.values(o).forEach(deepFreeze);
    Object.freeze(o);
  }
  return o;
}

export function buildStory(data) {
  const sceneIndex = Object.fromEntries(data.scenes.map((s, i) => [s.id, i]));
  const questions = {};
  for (const iv of data.interviews) {
    for (const q of iv.questions) questions[q.id] = { ...q, suspect: iv.suspect, interviewer: iv.interviewer };
  }
  return deepFreeze({
    ...data,
    sceneIndex,
    sceneById: byId(data.scenes),
    evidenceById: byId(data.evidence),
    puzzleById: byId(data.puzzles),
    suspectById: byId(data.suspects),
    roleById: byId(data.roles),
    audioById: byId(data.audio),
    questions,
  });
}

export async function loadStory() {
  const res = await fetch(new URL("../data/story.json", import.meta.url));
  if (!res.ok) throw new Error("story.json could not be loaded");
  return buildStory(await res.json());
}
