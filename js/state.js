// Pure reducer and selectors over the room tree. No DOM, no network.
export const ROLES = ["moon", "star"];
export const other = (role) => (role === "moon" ? "star" : "moon");
/** Database keys cannot contain ".", so scene 1.7 is stored as 1_7. */
export const sceneKey = (id) => id.replaceAll(".", "_");
export const INTERVIEW_SCENE = "3.2";
export const ROLE_SCENE = "1.7";
export const CLOSING_SCENE = "5.9";

// ---------- reducer ----------
export function getPath(tree, path) {
  let node = tree;
  for (const part of String(path).split("/").filter(Boolean)) {
    if (node == null || typeof node !== "object") return undefined;
    node = node[part];
  }
  return node;
}

/** Copies a value the way the database stores it: no nulls, no empty objects. */
function clean(value) {
  if (value == null) return undefined;
  if (typeof value !== "object") return value;
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    const c = clean(v);
    if (c !== undefined) out[k] = c;
  }
  return Object.keys(out).length ? out : undefined;
}

/** Returns a new tree with `value` at `path`. null/undefined/empty objects delete, as in Firebase. */
export function setPath(tree, path, value) {
  const parts = String(path).split("/").filter(Boolean);
  const walk = (node, i) => {
    if (i === parts.length) {
      return clean(value);
    }
    const base = node && typeof node === "object" ? { ...node } : {};
    const next = walk(base[parts[i]], i + 1);
    if (next === undefined) delete base[parts[i]];
    else base[parts[i]] = next;
    return Object.keys(base).length ? base : undefined;
  };
  return walk(tree, 0);
}
export function reduce(room, ops) {
  return Object.entries(ops).reduce((tree, [path, value]) => setPath(tree, path, value), room) || {};
}

// ---------- evidence ----------
export const isDelivered = (room, id) => !!room?.delivered?.[id];

export function canSee(story, room, role, id) {
  const e = story.evidenceById[id];
  if (!e || !isDelivered(room, id)) return false;
  return e.assignedTo === "shared" || e.assignedTo === role || !!room?.pinned?.[id];
}

/** Items this role holds, in delivery order (oldest first). */
export function inventory(story, room, role) {
  return releaseOrder(story).filter((id) => canSee(story, room, role, id));
}

export function releaseOrder(story) {
  return story.scenes.flatMap((s) => s.beats.filter((b) => b.type === "release").flatMap((b) => b.evidence));
}

export const releasedIn = (story, sceneId) =>
  story.sceneById[sceneId].beats.filter((b) => b.type === "release").flatMap((b) => b.evidence);

export const onBoard = (story, room, id) =>
  isDelivered(room, id) && (!!room?.pinned?.[id] || story.evidenceById[id].assignedTo === "shared");

// ---------- interviews ----------
export const isAsked = (room, qid) => !!(room?.interviews?.[qid] || room?.solved?.[qid]);
export const pressUnlocked = (story, room, q) => (q.requiresShared || []).every((id) => onBoard(story, room, id));
export const essentialLeft = (story, room, role) =>
  Object.values(story.questions).filter((q) => q.essential && (!role || q.interviewer === role) && !isAsked(room, q.id));

// ---------- puzzles ----------
export const isSolved = (room, pid) => !!room?.solved?.[pid]?.at;
export const attemptsOf = (room, pid) => room?.solved?.[pid]?.attempts || 0;

export function partCorrect(part, value) {
  if (part.type === "match") return !!value && part.rows.every((r) => value[r] === part.answer[r]);
  return value === part.answer;
}

/** null until both roles have locked in; otherwise whether everything is right. */
export function checkPuzzle(puzzle, answers) {
  if (!puzzle.parts.every((p) => answers?.[p.role]?.[p.id] != null)) return null;
  return { correct: puzzle.parts.every((p) => partCorrect(p, answers[p.role][p.id])) };
}

// ---------- position ----------
export const sceneOf = (story, room) => story.sceneById[room?.state?.sceneId] || story.scenes[0];
export const beatOf = (story, room) => sceneOf(story, room).beats[room?.state?.beatIndex || 0];
export const sceneAt = (story, room) => story.sceneIndex[sceneOf(story, room).id];
export const reachedScene = (story, room, id) => sceneAt(story, room) >= story.sceneIndex[id];

/** The puzzle the phones should show now, if any. */
export function openPuzzle(story, room) {
  const beat = beatOf(story, room);
  return beat?.type === "puzzle" && !isSolved(room, beat.id) ? story.puzzleById[beat.id] : null;
}

export function interviewsOpen(story, room) {
  const at = sceneAt(story, room);
  const iv = story.sceneIndex[INTERVIEW_SCENE];
  if (at > iv) return true;
  const beats = story.scenes[iv].beats;
  return at === iv && (room?.state?.beatIndex || 0) >= beats.findIndex((b) => b.type === "interviews");
}

export const accusationOpen = (story, room) => beatOf(story, room)?.type === "accusation" && !room?.accusation?.submitted;
export const roleCardDue = (story, room) => reachedScene(story, room, ROLE_SCENE);
export function closingDue(story, room) {
  if (!reachedScene(story, room, CLOSING_SCENE)) return false;
  if (sceneOf(story, room).id !== CLOSING_SCENE) return true;
  return beatOf(story, room)?.type === "closingCards";
}
export const readyFor = (room, role, sceneId) => !!room?.ready?.[role]?.[sceneKey(sceneId)];

// ---------- gates ----------
const result = (waiting) => ({ done: waiting.length === 0, waiting });

/** Is a task finished, and who is still busy? */
export function taskStatus(story, room, task, sceneId) {
  const [kind, arg] = task.split(":");
  switch (kind) {
    case "join":
      return result(ROLES.filter((r) => !room?.slots?.[r]));
    case "readRole":
    case "readClosing":
      return result(ROLES.filter((r) => !readyFor(room, r, sceneId)));
    case "readReleased":
      return result(ROLES.filter((r) =>
        releasedIn(story, sceneId).some((id) => {
          const a = story.evidenceById[id].assignedTo;
          return (a === "shared" || a === r) && !room?.read?.[r]?.[id];
        })));
    case "puzzle":
      return result(isSolved(room, arg) ? [] : ROLES.filter((r) => !room?.answers?.[arg]?.[r]));
    case "interviews":
      return result(ROLES.filter((r) => essentialLeft(story, room, r).length));
    case "accusation":
      return result(room?.accusation?.submitted ? [] : ROLES.filter((r) => !room?.accusation?.confirm?.[r]));
    default:
      return result([]);
  }
}

// ---------- chapter start / restart ----------
export const chapterFirstScene = (story, chapter) => story.scenes.find((s) => s.chapter === chapter);

export function beforeChapter(story, chapter) {
  const scenes = story.scenes.filter((s) => s.chapter < chapter);
  const beats = scenes.flatMap((s) => s.beats);
  return {
    scenes,
    evidence: beats.filter((b) => b.type === "release").flatMap((b) => b.evidence),
    puzzles: beats.filter((b) => b.type === "puzzle").map((b) => b.id),
    interviews: beats.some((b) => b.type === "interviews"),
  };
}

/** Multi-path patch for a brand new room that starts at `chapter`. Only host-writable paths. */
export function chapterStartPatch(story, chapter, now) {
  const prior = beforeChapter(story, chapter);
  const patch = { state: { sceneId: chapterFirstScene(story, chapter).id, beatIndex: 0, updatedAt: now } };
  for (const id of prior.evidence) {
    patch[`delivered/${id}`] = true;
    patch[`pinned/${id}`] = "tv";
  }
  for (const id of prior.puzzles) patch[`solved/${id}`] = { at: now, attempts: 0 };
  if (prior.interviews) for (const id of Object.keys(story.questions)) patch[`solved/${id}`] = { at: now, forced: true };
  return patch;
}

/** Rewinds an existing room to the start of `chapter`. Deletes, plus host-writable values. */
export function restartPatch(story, room, chapter, now) {
  const prior = beforeChapter(story, chapter);
  const keep = new Set(prior.evidence);
  const keepPuzzles = new Set(prior.puzzles);
  const patch = { state: { sceneId: chapterFirstScene(story, chapter).id, beatIndex: 0, updatedAt: now } };
  for (const id of releaseOrder(story)) {
    if (keep.has(id)) continue;
    if (room?.delivered?.[id]) patch[`delivered/${id}`] = null;
    if (room?.pinned?.[id]) patch[`pinned/${id}`] = null;
    for (const r of ROLES) if (room?.read?.[r]?.[id]) patch[`read/${r}/${id}`] = null;
  }
  for (const p of story.puzzles) {
    if (keepPuzzles.has(p.id)) continue;
    if (room?.solved?.[p.id]) patch[`solved/${p.id}`] = null;
    for (const r of ROLES) if (room?.answers?.[p.id]?.[r]) patch[`answers/${p.id}/${r}`] = null;
    if (room?.hints?.[p.id] != null) patch[`hints/${p.id}`] = null;
  }
  if (!prior.interviews) {
    for (const id of Object.keys(story.questions)) {
      if (room?.interviews?.[id]) patch[`interviews/${id}`] = null;
      if (room?.solved?.[id]) patch[`solved/${id}`] = null;
    }
  }
  const laterScenes = story.scenes.filter((s) => s.chapter >= chapter);
  for (const r of ROLES) {
    for (const s of laterScenes) if (room?.ready?.[r]?.[sceneKey(s.id)]) patch[`ready/${r}/${sceneKey(s.id)}`] = null;
    for (const k of Object.keys(room?.ready?.[r] || {})) {
      const m = k.match(/^(hint|close)_(P\d)$/);
      if (m && !keepPuzzles.has(m[2])) patch[`ready/${r}/${k}`] = null;
    }
  }
  if (room?.accusation) patch.accusation = null;
  return patch;
}
