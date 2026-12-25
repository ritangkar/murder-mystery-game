// Scene and beat sequencing, gates and evidence release. Only the TV runs this.
import {
  ROLES, sceneOf, beatOf, isSolved, essentialLeft, taskStatus, checkPuzzle, attemptsOf, releasedIn, CLOSING_SCENE,
} from "./state.js";

/** Beats that move on by themselves. */
export const AUTO_BEATS = new Set(["sfx", "music", "release", "pause"]);
export const NO_AUTOPLAY = new Set(["1.6", "4.1", "5.3", "5.4", "5.5", "5.6", "5.7", "5.8", "5.9"]);

export function beatTask(story, room, beat) {
  switch (beat?.type) {
    case "puzzle": return `puzzle:${beat.id}`;
    case "interviews": return "interviews";
    case "accusation": return "accusation";
    case "closingCards": return "readClosing";
    default: return null;
  }
}

/** What is stopping the story here? null if nothing. */
export function blocker(story, room) {
  const scene = sceneOf(story, room);
  const index = room?.state?.beatIndex || 0;
  // The lobby holds on its first screen until both detectives are in their seats.
  const task = scene.id === "1.0" && index === 0 ? "join" : beatTask(story, room, scene.beats[index]);
  if (task) {
    const s = taskStatus(story, room, task, scene.id);
    if (!s.done) return { task, waiting: s.waiting };
  }
  if (index >= scene.beats.length - 1 && scene.next.type === "task") {
    const s = taskStatus(story, room, scene.next.task, scene.id);
    if (!s.done) return { task: scene.next.task, waiting: s.waiting };
  }
  return null;
}

/** Where the next press leads: {sceneId, beatIndex}, or null at the very end. */
export function nextPosition(story, room) {
  const scene = sceneOf(story, room);
  const index = room?.state?.beatIndex || 0;
  if (index < scene.beats.length - 1) return { sceneId: scene.id, beatIndex: index + 1 };
  const next = story.scenes[story.sceneIndex[scene.id] + 1];
  return next && scene.next.type !== "end" ? { sceneId: next.id, beatIndex: 0 } : null;
}

export const statePatch = (pos, now) => ({ state: { sceneId: pos.sceneId, beatIndex: pos.beatIndex, updatedAt: now } });

/** Writes that belong to being on the current beat. Safe to repeat. */
export function entryPatch(story, room, now) {
  const beat = beatOf(story, room);
  const scene = sceneOf(story, room);
  const patch = {};
  if (beat?.type === "release") {
    for (const id of beat.evidence) if (!room?.delivered?.[id]) patch[`delivered/${id}`] = true;
  }
  // If the TV was skipped past a release beat, the evidence must still arrive.
  const index = room?.state?.beatIndex || 0;
  scene.beats.slice(0, index).forEach((b) => {
    if (b.type === "release") for (const id of b.evidence) if (!room?.delivered?.[id]) patch[`delivered/${id}`] = true;
  });
  if (beat?.type === "puzzle") {
    const p = story.puzzleById[beat.id];
    if (p.autoShare && !isSolved(room, p.id)) {
      for (const id of p.requires) if (!room?.pinned?.[id]) patch[`pinned/${id}`] = "tv";
    }
  }
  if (beat?.type === "accusation") {
    for (const id of Object.keys(room?.delivered || {})) if (!room?.pinned?.[id]) patch[`pinned/${id}`] = "tv";
  }
  return patch;
}

/** The TV's answer to what the phones have done (puzzle locks and close requests). */
export function reactionPatch(story, room, now) {
  const beat = beatOf(story, room);
  if (beat?.type !== "puzzle" || isSolved(room, beat.id)) return {};
  const puzzle = story.puzzleById[beat.id];
  const attempts = attemptsOf(room, puzzle.id);
  const closing = (room?.hints?.[puzzle.id] || 0) >= 3 && ROLES.some((r) => room?.ready?.[r]?.[`close_${puzzle.id}`]);
  if (closing) return { [`solved/${puzzle.id}`]: { at: now, attempts, closed: true } };
  const check = checkPuzzle(puzzle, room?.answers?.[puzzle.id]);
  if (!check) return {};
  if (check.correct) return { [`solved/${puzzle.id}`]: { at: now, attempts: attempts + 1 } };
  const patch = { [`solved/${puzzle.id}`]: { attempts: attempts + 1 } };
  for (const r of ROLES) patch[`answers/${puzzle.id}/${r}`] = null;
  return patch;
}

/** Host override (hold Continue): completes whatever is blocking so nobody is ever stuck. */
export function overridePatch(story, room, now) {
  const block = blocker(story, room);
  const patch = {};
  if (!block) return patch;
  const [kind, arg] = block.task.split(":");
  if (kind === "puzzle") patch[`solved/${arg}`] = { at: now, attempts: attemptsOf(room, arg), forced: true };
  if (kind === "interviews") for (const q of essentialLeft(story, room)) patch[`solved/${q.id}`] = { at: now, forced: true };
  if (kind === "accusation") patch["accusation/submitted"] = true;
  return patch;
}

/** After an override, scene-end read tasks are simply skipped. */
export const skippable = (block) => !!block && ["readRole", "readReleased", "readClosing"].includes(block.task);

export { releasedIn, CLOSING_SCENE };
