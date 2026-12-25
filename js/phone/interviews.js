import { esc, rich } from "../ui.js";
import { portrait } from "../art.js";
import { isAsked, pressUnlocked, canSee, interviewsOpen } from "../state.js";

function answerHtml(q, ui) {
  const typing = ui.typing?.id === q.id;
  const text = typing ? q.answer.slice(0, ui.typing.shown) : q.answer;
  return `<div class="qa"><p class="q">${rich(q.question)}</p><p class="a" ${typing ? 'data-act="finish-typing"' : ""} data-qid="${q.id}">${rich(text)}${typing ? '<span class="caret">▍</span>' : ""}</p></div>`;
}

function questionHtml(story, room, role, q, ui) {
  if (isAsked(room, q.id)) return answerHtml(story.questions[q.id], ui);
  if (q.kind === "press" && !pressUnlocked(story, room, q)) {
    const known = (q.requiresShared || []).filter((id) => canSee(story, room, role, id)).map((id) => story.evidenceById[id].title);
    return `<div class="locked"><span aria-hidden="true">🔒</span> You need to put something on the table${known.length ? `<small>${esc(known.join(", "))}</small>` : ""}</div>`;
  }
  return `<button class="btn question ${q.kind}" data-act="ask" data-id="${q.id}" data-key="q-${q.id}">${rich(q.question)}</button>`;
}

export function interviewsHtml({ story, room, role, ui }) {
  if (!interviewsOpen(story, room)) return `<h2>Interviews <span lang="ja">取り調べ</span></h2><p class="hint">You will question people later.</p>`;
  const mine = story.roleById[role].interviews;
  const current = ui.suspect;
  if (current) {
    const iv = story.interviews.find((v) => v.suspect === current);
    const s = story.suspectById[current];
    const own = iv.interviewer === role;
    const list = iv.questions.filter((q) => own || isAsked(room, q.id));
    return `<button class="btn small" data-act="suspect" data-id="" data-key="backiv">‹ All interviews</button>
      <div class="iv-head"><div class="face">${portrait(s.id, s.name)}</div><h3>${esc(s.name)}</h3></div>
      <p class="room">${rich(iv.room)}</p><p class="opening">${rich(iv.opening)}</p>
      ${list.map((q) => (own ? questionHtml(story, room, role, q, ui) : answerHtml(story.questions[q.id], ui))).join("") || '<p class="hint">Nothing asked yet.</p>'}`;
  }
  const row = (iv) => {
    const s = story.suspectById[iv.suspect];
    const done = iv.questions.filter((q) => isAsked(room, q.id)).length;
    const left = iv.interviewer === role && iv.questions.some((q) => q.essential && !isAsked(room, q.id));
    return `<button class="card iv" data-act="suspect" data-id="${s.id}" data-key="iv-${s.id}"><span class="face">${portrait(s.id)}</span><strong>${esc(s.name)}</strong><small>${done} of ${iv.questions.length} asked${left ? " · more to ask" : ""}</small></button>`;
  };
  return `<h2>Interviews <span lang="ja">取り調べ</span></h2><h4>Yours to question</h4>${story.interviews.filter((v) => mine.includes(v.suspect)).map(row).join("")}
    <h4>Shared transcript</h4>${story.interviews.filter((v) => !mine.includes(v.suspect)).map(row).join("")}`;
}

export function sharedRecord(story, room) {
  const done = Object.values(story.questions).filter((q) => q.resolves && isAsked(room, q.id));
  return done.length ? `<h3>Shared record</h3><ul class="record">${done.map((q) => `<li>${rich(q.resolves)}</li>`).join("")}</ul>` : "";
}
