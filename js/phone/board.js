import { inventory, onBoard } from "../state.js";
import { card } from "./inbox.js";
import { sharedRecord } from "./interviews.js";
import { timelineHtml } from "./timeline.js";

export function boardHtml(ctx) {
  const { story, room, role } = ctx;
  const pins = inventory(story, room, role).filter((id) => onBoard(story, room, id));
  return `<h2>Board <span lang="ja">捜査ボード</span></h2><h3>On the table</h3>
    <div class="pins">${pins.map((id) => card(story, room, role, id)).join("") || '<p class="hint">Nothing pinned yet.</p>'}</div>
    ${sharedRecord(story, room)}${timelineHtml(ctx)}`;
}
