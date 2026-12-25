import { esc, rich } from "../ui.js";
import { portrait } from "../art.js";

const LEVELS = ["—", "Little", "Some", "Strong"];
const slider = (id, key, label, value) => `<label class="slider"><span>${label}</span><input type="range" min="0" max="3" step="1" value="${value}" data-change="board" data-suspect="${id}" data-field="${key}" data-key="${key}-${id}"><output>${LEVELS[value]}</output></label>`;

export function suspectsHtml({ story, room }) {
  return `<h2>Suspects <span lang="ja">容疑者</span></h2>` + story.suspects.map((s) => {
    const b = room.board?.[s.id] || {};
    return `<section class="profile">
      <div class="face">${portrait(s.id, s.name)}</div>
      <div><h3>${esc(s.name)}</h3><p lang="ja">${esc(s.ja)}</p><p class="meta">${s.age} · ${esc(s.profession)}</p></div>
      <p class="relation">${rich(s.relation)}</p><p>${rich(s.public)}</p>
      ${slider(s.id, "motive", "Motive", b.motive || 0)}${slider(s.id, "trust", "Trust", b.trust || 0)}
      <input type="text" maxlength="120" placeholder="Shared one-line note" aria-label="Shared note on ${esc(s.name)}" value="${esc(b.note || "")}" data-change="board" data-suspect="${s.id}" data-field="note" data-key="note-${s.id}">
    </section>`;
  }).join("");
}
