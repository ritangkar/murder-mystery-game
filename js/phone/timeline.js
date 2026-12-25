// The common timeline is built by the players. The solution's timeline is never read here.
import { esc, rich } from "../ui.js";
import { isSolved } from "../state.js";

export function timelineHtml({ story, room, role }) {
  const own = Object.entries(room.notes || {}).filter(([, n]) => n.kind === "time")
    .sort(([, a], [, b]) => String(a.time).localeCompare(String(b.time)));
  const solved = story.puzzles.filter((p) => isSolved(room, p.id));
  return `<h3>Timeline <span lang="ja">時系列</span></h3>
    <ul class="timeline">${own.map(([id, n]) => `<li><time>${esc(n.time)}</time><span><b>${rich(n.who || "")}</b> ${rich(n.where || "")}${n.source ? `<small>Source: ${rich(n.source)}</small>` : ""}</span>
      <em lang="ja">${story.roleById[n.by]?.ja || ""}</em>${n.by === role ? `<button class="icon-btn small" data-act="del-note" data-id="${id}" data-key="del-${id}" aria-label="Remove entry">✕</button>` : ""}</li>`).join("")}
      ${solved.map((p) => `<li class="auto"><time>✓</time><span>Puzzle solved: ${esc(p.title)}</span></li>`).join("")}
      ${own.length + solved.length ? "" : '<li class="hint">No entries yet.</li>'}</ul>
    <form class="add-time" data-form="time">
      <input name="time" type="time" aria-label="Time" data-key="t-time" required>
      <input name="who" maxlength="40" placeholder="Who" aria-label="Who" data-key="t-who" required>
      <input name="where" maxlength="60" placeholder="Where" aria-label="Where" data-key="t-where">
      <input name="source" maxlength="60" placeholder="Source" aria-label="Source" data-key="t-source">
      <button class="btn small">Add to timeline</button></form>`;
}
