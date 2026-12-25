// Scoreboard and clue-by-clue recap, one idea per page.
import { esc, rich } from "../ui.js";
import { score, chosen } from "../scoring.js";

const title = (story, id) => story.evidenceById[id]?.title || story.questions[id]?.question || id;
const names = { seiichiro: "Seiichirō", all: "Everyone", "-": "" };
const who = (story, id) => (id in names ? names[id] : story.suspectById[id]?.name || id);

function answerText(story, q, value) {
  if (q.type === "single") return q.options.find((o) => o.id === value)?.text || "No answer";
  const list = chosen(value);
  return list.length ? list.map((id) => title(story, id)).join(" · ") : "No answer";
}

export function scorePages(story, room) {
  const draft = room.accusation?.draft || {};
  const result = score(story.accusation, draft);
  const overview = `<div class="page rank"><p class="score">${result.total}<small> / 100</small></p>
    <h2>${esc(result.rank.title)}</h2><p class="ja" lang="ja">${esc(result.rank.ja)}</p><p class="body">${rich(result.rank.text)}</p></div>`;
  const pages = story.accusation.questions.map((q, i) => {
    const truth = q.type === "single" ? answerText(story, q, q.answer) : q.accept.map((id) => title(story, id)).join(" · ");
    return `<div class="page answer"><p class="kicker">${i + 1} of 5 · ${result.parts[i].points} / ${q.points}</p><h3>${esc(q.question)}</h3>
      <dl><dt>Your answer</dt><dd>${rich(answerText(story, q, draft[q.id]))}</dd><dt>${q.type === "multi" ? `The truth (any ${q.pick})` : "The truth"}</dt><dd class="truth">${rich(truth)}</dd></dl></div>`;
  });
  return [overview, ...pages];
}

export function recapPages(story) {
  const page = (kicker, body) => `<div class="page"><p class="kicker">${kicker}</p>${body}</div>`;
  const split = story.splitMoments.map((m) => page("Two halves", `<dl class="split"><dt><span lang="ja">月</span> Moon held</dt><dd>${esc(title(story, m.moon))}</dd><dt><span lang="ja">星</span> Star held</dt><dd>${esc(title(story, m.star))}</dd></dl><p class="body">${rich(m.together)}</p>`));
  const herrings = story.redHerrings.map((r) => page("A false light", `<h3>${rich(r.what)}</h3><dl><dt>It looked like</dt><dd>${rich(r.looks)}</dd><dt>In truth</dt><dd class="truth">${rich(r.truth)}</dd></dl>`));
  const proof = story.solution.proof.map((p, i) => page(`The proof · ${i + 1} of ${story.solution.proof.length}`, `<p class="body">${rich(p)}</p>`));
  const timeline = [];
  for (let i = 0; i < story.timeline.length; i += 3) {
    timeline.push(page("What really happened", `<ol class="truth-line">${story.timeline.slice(i, i + 3).map((e) =>
      `<li><time>${esc(e.time)}</time><span>${rich(e.event)}${who(story, e.who) ? ` <em>${esc(who(story, e.who))}</em>` : ""}</span></li>`).join("")}</ol>`));
  }
  return [...split, ...herrings, ...proof, ...timeline];
}
