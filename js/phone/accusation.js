import { esc, rich } from "../ui.js";
import { inventory, other } from "../state.js";
import { chosen } from "../scoring.js";

export const answered = (story, draft) => story.accusation.questions.every((q) => (q.type === "multi" ? chosen(draft?.[q.id]).length > 0 : !!draft?.[q.id]));

export function accusationHtml({ story, room, role, ui }) {
  const draft = room.accusation?.draft || {};
  const confirm = room.accusation?.confirm || {};
  const evidence = inventory(story, room, role);
  const questions = story.accusation.questions.map((q) => {
    if (q.type === "single") {
      return `<fieldset class="row"><legend>${esc(q.question)}</legend>${q.options.map((o) => `<button class="opt ${draft[q.id] === o.id ? "on" : ""}" data-act="draft" data-q="${q.id}" data-value="${o.id}" data-key="d-${q.id}-${o.id}" aria-pressed="${draft[q.id] === o.id}">${rich(o.text)}</button>`).join("")}</fieldset>`;
    }
    const picks = chosen(draft[q.id]);
    return `<fieldset class="row"><legend>${esc(q.question)} <small>${picks.length} of ${q.pick}</small></legend>${evidence.map((id) => `<div class="ev-choice"><button class="opt ${picks.includes(id) ? "on" : ""}" data-act="draft-multi" data-q="${q.id}" data-value="${id}" data-key="d-${q.id}-${id}" aria-pressed="${picks.includes(id)}" ${!picks.includes(id) && picks.length >= q.pick ? "disabled" : ""}>${esc(story.evidenceById[id].title)}</button><button class="icon-btn small" data-act="open" data-id="${id}" data-key="v-${q.id}-${id}" aria-label="Read ${esc(story.evidenceById[id].title)}">👁</button></div>`).join("")}</fieldset>`;
  }).join("");
  const ready = answered(story, draft);
  const partner = story.roleById[other(role)];
  return `<p class="kicker">The final accusation</p><h2 lang="ja">告発</h2><p class="hint">One draft for both of you. Any change clears both confirmations.</p>${questions}
    <div class="confirm">
      <p role="status">${confirm[other(role)] ? `${esc(partner.name)} is holding CONFIRM.` : confirm[role] ? `Waiting for ${esc(partner.name)}.` : ui.tapMode ? "Both tap CONFIRM." : "Both hold CONFIRM together."}</p>
      <button class="btn gold wide hold ${confirm[role] ? "held" : ""}" id="confirm" data-key="confirm" ${ready ? "" : "disabled"}>${ui.tapMode && confirm[role] ? "CONFIRMED (tap to withdraw)" : "CONFIRM"}</button>
      ${ready ? "" : '<p class="hint">Answer all five questions first.</p>'}
    </div>`;
}
