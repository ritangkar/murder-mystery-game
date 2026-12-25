import { esc, rich } from "../ui.js";
import { other, canSee } from "../state.js";

function partHtml(story, part, value, disabled) {
  if (part.type === "match") {
    return part.rows.map((row) => `<fieldset class="row"><legend>${esc(story.suspectById[row].name)}</legend>${part.options.map((o) =>
      `<button class="opt ${value?.[row] === o.id ? "on" : ""}" data-act="pick" data-part="${part.id}" data-row="${row}" data-value="${o.id}" data-key="o-${part.id}-${row}-${o.id}" aria-pressed="${value?.[row] === o.id}" ${disabled ? "disabled" : ""}>${esc(o.text)}</button>`).join("")}</fieldset>`).join("");
  }
  return part.options.map((o) => `<button class="opt ${value === o.id ? "on" : ""}" data-act="pick" data-part="${part.id}" data-value="${o.id}" data-key="o-${part.id}-${o.id}" aria-pressed="${value === o.id}" ${disabled ? "disabled" : ""}>${rich(o.text)}</button>`).join("");
}

const complete = (part, value) => (part.type === "match" ? part.rows.every((r) => value?.[r]) : value != null);

export function puzzleHtml({ story, room, role, ui }, puzzle) {
  const partner = story.roleById[other(role)];
  const mine = puzzle.parts.filter((p) => p.role === role);
  const theirs = puzzle.parts.filter((p) => p.role !== role);
  const locked = room.answers?.[puzzle.id]?.[role];
  const picks = locked || ui.picks[puzzle.id] || {};
  const hints = room.hints?.[puzzle.id] || 0;
  const asked = (r) => (room.ready?.[r]?.[`hint_${puzzle.id}`] || 0) > hints;
  const seen = puzzle.requires.filter((id) => canSee(story, room, role, id));
  return `<p class="kicker">Puzzle</p><h2>${esc(puzzle.title)}</h2><p>${rich(puzzle.prompt)}</p>
    ${room.solved?.[puzzle.id]?.attempts ? `<p class="nudge" role="status">${rich(puzzle.nudge)}</p>` : ""}
    <div class="refs">${seen.map((id) => `<button class="chip" data-act="open" data-id="${id}" data-key="ref-${id}">${esc(story.evidenceById[id].title)}</button>`).join("")}</div>
    ${mine.map((part) => `<section class="part mine"><h4>Your part</h4><p>${rich(part.question)}</p>${partHtml(story, part, picks[part.id], !!locked)}</section>`).join("")}
    ${locked
      ? `<p class="status" role="status">Locked. Waiting for ${esc(partner.name)}.</p><button class="btn small" data-act="unlock" data-key="unlock">Change my answer</button>`
      : `<button class="btn gold wide" data-act="lock" data-key="lock" ${mine.every((p) => complete(p, picks[p.id])) ? "" : "disabled"}>Lock in</button>`}
    ${theirs.map((part) => `<section class="part theirs"><h4>${esc(partner.name)}'s part</h4><p>${rich(part.question)}</p>${part.type === "match" ? `<p class="hint">${part.rows.map((r) => esc(story.suspectById[r].name)).join(", ")}</p>` : `<ul>${part.options.map((o) => `<li>${rich(o.text)}</li>`).join("")}</ul>`}</section>`).join("")}
    <section class="hints">${puzzle.hints.slice(0, hints).map((h, i) => `<p class="hint-text"><b>Hint ${i + 1}.</b> ${rich(h)}</p>`).join("")}
      ${hints < 3
        ? asked(other(role))
          ? `<button class="btn" data-act="accept-hint" data-key="accept">${esc(partner.name)} asks for a hint. Accept</button>`
          : asked(role)
            ? `<p class="hint">Waiting for ${esc(partner.name)} to agree to a hint.</p>`
            : `<button class="btn small" data-act="ask-hint" data-key="askhint">Ask for a hint (${hints + 1} of 3)</button>`
        : `<button class="btn small" data-act="close-puzzle" data-key="closep">Close this puzzle for us</button>`}
    </section>`;
}
