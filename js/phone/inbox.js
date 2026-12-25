import { esc } from "../ui.js";
import { inventory } from "../state.js";

export function card(story, room, role, id) {
  const e = story.evidenceById[id];
  const unread = !room.read?.[role]?.[id];
  const personal = e.assignedTo !== "shared";
  const tag = personal ? (e.assignedTo === role ? "Only you" : room.pinned?.[id] === "tv" ? "On the shared board" : "Pinned by partner") : "Shared";
  return `<button class="card ${unread ? "unread" : ""}" data-act="open" data-id="${id}" data-key="ev-${id}">
    ${unread ? '<span class="wax" aria-label="Unread"></span>' : ""}<strong>${esc(e.title)}</strong><span lang="ja">${esc(e.ja)}</span>
    <small class="tag-${personal ? "only" : "shared"}">${tag}${room.pinned?.[id] && e.assignedTo === role ? " · pinned" : ""}</small></button>`;
}

export const unreadCount = (story, room, role) => inventory(story, room, role).filter((id) => !room.read?.[role]?.[id]).length;

export function inboxHtml({ story, room, role }) {
  const ids = inventory(story, room, role).reverse();
  return `<h2>Inbox <span lang="ja">受信箱</span></h2>${ids.length ? ids.map((id) => card(story, room, role, id)).join("") : '<p class="hint">Nothing yet. Watch the screen.</p>'}`;
}
