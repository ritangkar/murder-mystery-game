import { esc, rich } from "../ui.js";

export function notesHtml({ story, room, role, ui }) {
  const notes = Object.entries(room.notes || {}).filter(([, n]) => !n.kind).sort(([, a], [, b]) => a.at - b.at);
  return `<h2>Notes <span lang="ja">手帳</span></h2>
    ${notes.map(([id, n]) => `<div class="note"><span class="symbol" lang="ja">${story.roleById[n.by]?.ja || ""}</span>
      ${ui.editing === id
        ? `<form data-form="edit-note" data-id="${id}"><textarea name="text" maxlength="500" aria-label="Edit note" data-key="edit">${esc(n.text)}</textarea><button class="btn small">Save</button></form>`
        : `<p>${rich(n.text)}</p>${n.by === role ? `<button class="btn small" data-act="edit-note" data-id="${id}" data-key="e-${id}">Edit</button>` : ""}`}</div>`).join("") || '<p class="hint">Shared notes appear here.</p>'}
    <form class="add-note" data-form="note"><textarea name="text" maxlength="500" placeholder="Write a note for you both" aria-label="New note" data-key="new-note" required></textarea><button class="btn">Add note</button></form>`;
}
