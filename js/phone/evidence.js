// Each document is drawn as the object it is. All wording comes from story.json.
import { svg, glow, avenue, person, pearlButton } from "../art.js";
import { esc, rich } from "../ui.js";
import { lanternBronze, soundPanel } from "../tv/backdrops.js";

const paras = (t) => t.split("\n\n");
const lines = (t) => t.split("\n");
const p = (t, cls = "") => `<p class="${cls}">${rich(t).replace(/\n/g, "<br>")}</p>`;
const ps = (list, cls) => list.map((x) => p(x, cls)).join("");
const pre = (t) => `<div class="pre">${rich(t)}</div>`;
const pic = (w, h, body, label) => `<div class="zoomable" data-act="zoom">${svg(w, h, body, { label, slice: false })}</div>`;
const box = (x, y, w, h, fill, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;

function studyPhoto(selected) {
  const marks = [[250, 230], [150, 250], [320, 190], [355, 205], [300, 175], [95, 90], [40, 120], [390, 250], [235, 205]];
  let s = box(0, 0, 420, 300, "#24170f") + box(0, 200, 420, 100, "#160e0a") + box(10, 40, 80, 150, "#3b261b");
  for (let i = 0; i < 24; i++) s += box(16 + (i % 8) * 9, 46 + Math.floor(i / 8) * 46, 7, 34, ["#4a1522", "#2c3a4a", "#5a472a"][i % 3]);
  s += box(310, 30, 90, 110, "#17213a") + box(120, 70, 150, 14, "#4a3121") + box(140, 84, 110, 116, "#2a1810") + box(165, 130, 60, 60, "#0a0605") + glow(195, 182, 70, "#ff8b3d", 0.8);
  s += box(285, 165, 120, 16, "#1f3b30") + box(295, 181, 8, 60, "#2a1b13") + box(390, 181, 8, 60, "#2a1b13");
  s += `<ellipse cx="180" cy="250" rx="140" ry="32" fill="#4a1522" opacity=".8"/>` + lanternBronze(150, 240, 0.4, 76);
  // A covered shape beyond the desk. Nothing else is shown.
  s += `<path d="M300 250q25-30 70-14q22 10 45 8v22h-115z" fill="#8e8a84"/>`;
  s += marks.map(([x, y], i) => `<g data-act="marker" data-n="${i + 1}" class="mk ${selected === i + 1 ? "on" : ""}" tabindex="0" role="button" aria-label="Marker ${i + 1}"><circle cx="${x}" cy="${y}" r="17" fill="transparent"/><path d="M${x - 11} ${y + 9}l11-22 11 22z" fill="#f2c230"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-size="11" font-weight="700" fill="#111">${i + 1}</text></g>`).join("");
  return `<div class="zoomable">${svg(420, 300, s, { slice: false }).replace('aria-hidden="true"', 'role="group" aria-label="Photograph of the study with numbered markers"')}</div>`;
}

function handsPhoto() {
  let s = box(0, 0, 360, 420, "#27303c") + box(0, 0, 360, 90, "#161b24") + `<path d="M0 110h170q30 0 60 40l30 60H0z" fill="#d9dee4"/><path d="M0 150h230" stroke="#2c6fb0" stroke-width="10"/>`;
  for (let i = 0; i < 5; i++) s += box(14 + i * 40, 122, 28, 20, "#394c64", 'rx="5"');
  s += box(0, 340, 360, 80, "#777d84") + box(0, 340, 360, 7, "#e8c94a");
  // Hatano, small, in plum.
  s += `<g><circle cx="120" cy="212" r="25" fill="#e0bba2"/><path d="M95 208c0-34 50-34 50 0q-25-16-50 0z" fill="#d8d5cf"/><path d="M93 238q27-12 54 0l16 120H77z" fill="#6b3354"/><path d="M108 214h8M126 214h8M110 224q10 9 22 0" stroke="#5b3a30" stroke-width="2" fill="none"/></g>`;
  // Mizuno: black overcoat, cake box in one hand, suitcase in the other, both hands bare.
  s += `<g><circle cx="238" cy="140" r="29" fill="#d2a98c"/><path d="M209 138c0-42 58-42 58 0q-29-24-58 0z" fill="#e8e6e0"/><path d="M225 143h9M244 143h9M226 156q12 8 24 0" stroke="#4a3228" stroke-width="2.5" fill="none"/>
    <path d="M208 172q30-12 60 0l18 190h-96z" fill="#101115"/><path d="M212 180L172 262M264 180l40 82" stroke="#101115" stroke-width="22" stroke-linecap="round"/></g>`;
  s += box(140, 290, 56, 42, "#f4f1ea") + box(140, 306, 56, 7, "#a32a33") + `<path d="M168 268v22M168 268l-26 22M168 268l26 22" stroke="#a32a33" stroke-width="2"/>`;
  s += box(282, 290, 62, 56, "#7a4f2c", 'rx="6"') + `<path d="M300 290v-12h26v12" fill="none" stroke="#4a2f1a" stroke-width="6"/>`;
  const hand = (x, y) => `<g transform="translate(${x} ${y})"><ellipse rx="13" ry="12" fill="#e2a08c"/><path d="M-9 3v9M-3 5v10M3 5v10M9 3v9" stroke="#d9907e" stroke-width="4.5" stroke-linecap="round"/><path d="M-9 -3q9-5 18 0" stroke="#c46a5c" stroke-width="2.5" fill="none"/></g>`;
  s += hand(170, 266) + hand(307, 266);
  s += `<text x="345" y="410" text-anchor="end" font-family="monospace" font-size="20" fill="#ff8a1e">'26 12 24  21:36</text>`;
  return pic(360, 420, s, "Instant photograph on a station platform: a small woman in a plum coat beside a tall man in a long black coat carrying a box and a suitcase");
}

const seal = (cx, cy, r, text) => `<g transform="rotate(-6 ${cx} ${cy})"><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#c2272d" stroke-width="${r / 11}"/><text x="${cx}" y="${cy + r * 0.18}" text-anchor="middle" font-size="${r * 0.5}" fill="#c2272d" lang="ja" font-family="Shippori Mincho, serif">${text}</text></g>`;

const RENDER = {
  E01(e, ui) {
    const [head, list, foot] = paras(e.document);
    const entries = lines(list);
    return `${p(head, "stamp-head")}${studyPhoto(ui.marker)}<p class="marker-line" role="status">${ui.marker ? rich(entries[ui.marker - 1]) : "Tap a marker."}</p><ol class="markers">${entries.map((l, i) => `<li class="${ui.marker === i + 1 ? "on" : ""}">${rich(l.replace(/^\d+\.\s*/, ""))}</li>`).join("")}</ol>${p(foot)}`;
  },
  E02(e) {
    const all = paras(e.document);
    return `<div class="letterhead">✚ <span lang="ja">東京 検視所見</span></div>${p(all[0], "form-title")}${all.slice(1, -1).map((x) => p(x, "field")).join("")}${p(all.at(-1), "handnote")}`;
  },
  E03: (e) => `<div class="letterpaper torn-below"><div class="hotel" lang="ja">灯火館</div>${ps(paras(e.document), "victim-hand")}</div>`,
  E04(e) {
    const all = paras(e.document);
    return all.slice(0, -1).map((block, i) => {
      const [name, ...rest] = lines(block);
      return `<div class="strip" style="--tilt:${i % 2 ? 0.8 : -0.8}deg"><span class="pin" aria-hidden="true"></span><h4><span class="silhouette" aria-hidden="true"></span>${esc(name)}</h4>${p(rest.join("\n"))}</div>`;
    }).join("") + `<div class="theory">${p(all.at(-1))}</div>`;
  },
  E05(e, ui) {
    let s = box(0, 0, 320, 250, "#09080b") + glow(160, 110, 150, "#8a7f95", 0.35) + pearlButton(160, 110, 58, ui.flipped);
    s += box(40, 205, 240, 24, "#d9d4c8");
    for (let i = 0; i <= 40; i++) s += `<path d="M${44 + i * 5.8} 205v${i % 10 === 0 ? 14 : i % 5 === 0 ? 10 : 6}" stroke="#222"/>`;
    s += [0, 10, 20, 30, 40].map((mm) => `<text x="${44 + mm * 5.8}" y="227" font-size="8" text-anchor="middle" fill="#222">${mm}</text>`).join("");
    return `${pic(320, 250, s, ui.flipped ? "The back of the button, engraved" : "A mother-of-pearl button on black velvet")}<button class="btn small" data-act="flip" data-key="flip">Turn it over</button>${ps(paras(e.document), "tag")}`;
  },
  E06(e) {
    const all = paras(e.document);
    const till = all.at(-1);
    return `<div class="coaster" aria-hidden="true"><span lang="ja">ほたる火</span></div><div class="slip stapled">${pre(till)}</div><div class="orderpad">${ps(all.slice(0, -1), "pencil")}</div>`;
  },
  E07(e) { return `<div class="matrix">${pre(e.document)}</div>`; },
  E08(e) {
    const [chat] = e.document.split("\n\nTHE PHOTOGRAPH:");
    const blocks = paras(chat);
    const photo = pic(1600, 900, avenue({ trees: "gold", walkers: true }), "Photograph of the avenue posted in the chat");
    const bubbles = blocks.slice(1).map((b) => {
      if (!/^[A-Z]+ /.test(b)) return `<p class="readby">${esc(b)}</p>`;
      const [who, ...rest] = lines(b);
      return `<div class="bubble"><strong>${esc(who)}</strong>${rest.map((l) => (l === "[photograph]" ? photo : `<span>${rich(l)}</span>`)).join("")}</div>`;
    }).join("");
    return `<div class="chat"><div class="chat-head">${rich(blocks[0])}</div>${bubbles}</div>`;
  },
  E09(e) {
    const blocks = paras(e.document);
    const rows = blocks.join("\n").split("\n").reduce((acc, l) => {
      if (l.trim() === "UNREAD") acc.at(-1).unread = true;
      else if (/^\s*\d\d:\d\d\s+HE REPLIED/.test(l)) acc.push({ text: l.trim(), out: true });
      else acc.push({ text: l.trim() });
      return acc;
    }, []);
    return `<div class="lockscreen"><div class="clock">22:31</div>${rows.map((r) => `<div class="msg ${r.out ? "out" : ""} ${r.unread ? "unread" : ""}">${rich(r.text)}${r.unread ? '<span class="dot">UNREAD</span>' : ""}</div>`).join("")}</div>`;
  },
  E10(e) {
    const all = paras(e.document);
    return `<div class="iccard" aria-hidden="true"><b>IC</b><i></i><span lang="ja">交通系ICカード</span></div><div class="thermal">${ps([all[0]])}${pre(all[1])}${p(all[2])}</div>`;
  },
  E11: (e) => `<div class="thermal narrow"><span class="ribbon" aria-hidden="true">🎀</span>${ps(paras(e.document), "centre")}</div>`,
  E12(e) {
    const all = paras(e.document);
    const s = box(0, 0, 320, 180, "#140d0d") + glow(220, 70, 120, "#e9bd5c", 0.5) + `<path d="M220 20l44 120h-88z" fill="#132a20"/>` + person(70, 170, 0.75, "#08080a") + `<path d="M70 92v-20" stroke="#aaa" stroke-width="3"/><path d="M180 128q50-30 100 0v10h-100z" fill="#050506"/>` + person(300, 172, 0.6, "#173327") + `<text x="12" y="22" font-size="13" fill="#ff5b50">● LIVE</text>`;
    return `<div class="player">${p(all[0], "player-title")}${pic(320, 180, s, "Still from the broadcast: one woman at a microphone, one at a piano")}<div class="scrub" aria-hidden="true"><i></i></div>${all.slice(1).map(pre).join("")}</div>`;
  },
  E13(e) {
    const all = paras(e.document);
    return `<div class="instant">${handsPhoto()}</div><div class="photo-back">${p(all[0], "pencil")}</div>${p(all.at(-1))}`;
  },
  E14(e) {
    const [from, msg] = paras(e.document);
    return `<div class="bartop"><div class="phone-shell"><div class="clock">23:31</div><div class="preview"><strong>${rich(from)}</strong>${p(msg)}</div></div></div>`;
  },
  E15: (e) => `<div class="carbon">${paras(e.document).slice(0, -1).map(pre).join("")}${p(paras(e.document).at(-1), "signature")}</div>`,
  E16: (e) => `<div class="notebook police"><span class="tea-ring" aria-hidden="true"></span>${ps(paras(e.document), "pencil")}</div>`,
  E17(e) {
    const [call, mail] = paras(e.document);
    return `<div class="window"><div class="titlebar">● ● ●</div>${pre(call)}</div><div class="email">${p(mail)}</div>`;
  },
  E18(e) {
    const all = paras(e.document);
    const art = box(0, 0, 200, 140, "#8d8269") + `<path d="M100 15l60 105H40z" fill="#2c261c" opacity=".85"/><path d="M95 120h10v14h-10z" fill="#2c261c"/>` + Array.from({ length: 300 }, (_, i) => `<circle cx="${(i * 47) % 200}" cy="${(i * 29) % 140}" r="1.2" fill="#3a3327" opacity=".5"/>`).join("");
    return `<div class="newsprint">${p(all[0], "dateline")}<h3>${rich(all[1])}</h3>${pic(200, 140, art, "Halftone picture of a tree-shaped shadow")}<div class="columns">${all.slice(2).map((x) => (x.startsWith('"THE') ? `<h4>${rich(x.split("\n")[0])}</h4>${p(x.split("\n").slice(1).join(" "))}` : p(x))).join("")}</div></div>`;
  },
  E19(e) {
    return `<div class="ticket"><div class="shichi" lang="ja" aria-hidden="true">質</div>${paras(e.document).map((x) => p(x)).join("")}</div>`;
  },
  E20: (e) => `<div class="letterpaper"><div class="hotel" lang="ja">灯火館</div>${ps(paras(e.document), "victim-hand")}</div>`,
  E21(e) {
    const staff = `<svg class="staff" viewBox="0 0 300 40" aria-hidden="true">${[8, 14, 20, 26, 32].map((y) => `<path d="M0 ${y}h300" stroke="#8a8274" stroke-width=".8"/>`).join("")}${[[40, 20], [62, 17], [80, 20], [104, 29], [150, 20], [172, 17], [190, 20], [214, 29]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4.5" ry="3.3" fill="#333"/><path d="M${x + 4} ${y}v-17" stroke="#333"/>`).join("")}</svg>`;
    return `<div class="manuscript">${staff}${ps(paras(e.document), "pencil")}${staff}</div>`;
  },
  E22(e) {
    const all = paras(e.document);
    const rows = lines(all[2]).map((l) => l.match(/^(\S+)\s+(.*?)\s{2,}(\S+)$/));
    return `<div class="programme"><div class="tree-emboss" aria-hidden="true">▲</div><h3>${rich(all[0].split("\n")[0])}</h3>${p(all[0].split("\n")[1])}${p(all[1])}<table>${rows.map((m, i) => (m ? `<tr><td>${esc(m[1])}</td><td>${rich(m[2])}</td><td>${esc(m[3])}</td></tr>` : `<tr><td colspan="3">${rich(lines(all[2])[i])}</td></tr>`)).join("")}</table>${p(all[3])}</div>`;
  },
  E23(e) {
    return `<div class="panel">${svg(420, 250, soundPanel(210, 125, 1, "21:40"), { slice: false })}${paras(e.document).map(pre).join("")}</div>`;
  },
  E24(e) {
    const all = paras(e.document);
    const [changed, ...rest] = lines(all[3]);
    return `<div class="flyer"><div class="lanterns" aria-hidden="true">🏮 🏮 🏮 🏮 🏮</div>${p(all[0], "flyer-title")}${p(all[1])}<p class="struck"><s>${esc(all[2].split("<-")[0].trim())}</s></p><div class="red-stamp">${p([changed, ...rest].join("\n"))}</div>${p(all[4])}</div>`;
  },
  E25: (e) => `<div class="letterpaper torn-above"><div class="hotel" lang="ja">灯火館</div>${ps(paras(e.document), "victim-hand")}</div>`,
  E26(e) {
    const all = paras(e.document);
    const [stamp, pencil] = lines(all.at(-1));
    return `<div class="office">${ps(all.slice(0, -1), "ballpoint")}<div class="stamps">${svg(120, 120, seal(60, 60, 50, "第四号"), { slice: false, label: "Round red seal reading number four" })}<div>${p(stamp, "stamp-text")}${p(pencil, "pencil")}</div></div></div>`;
  },
  E27(e) {
    const all = paras(e.document);
    const seals = lines(all[1]).map((l, i) => `<tr><td>${svg(40, 40, seal(20, 20, 17, ["一", "二", "三", "四", "五"][i]), { slice: false })}</td><td>${rich(l.replace(/\s{2,}/g, " · "))}</td></tr>`).join("");
    return `<div class="ledger">${p(all[0], "form-title")}<table>${seals}</table>${all.slice(2).map((x) => p(x)).join("")}</div>`;
  },
  E28(e) {
    return `<div class="ledger fountain"><div class="sample">${svg(60, 60, pearlButton(30, 30, 24), { slice: false, label: "Sample button sewn to the margin" })}</div>${ps(paras(e.document), "ink")}</div>`;
  },
  E29: (e) => `<div class="notebook gentle"><span class="maple" aria-hidden="true">🍁</span>${ps(paras(e.document), "large-hand")}</div>`,
  E30(e) {
    const [head, list, note] = paras(e.document);
    const cards = lines(list).map((l) => `<li class="${l.includes("CANCELLED") ? "crossed" : ""}"><span class="goldcard" aria-hidden="true"></span><span>${rich(l.replace(/\s{2,}/g, " · "))}</span></li>`).join("");
    return `<div class="ledger security">${p(head, "form-title")}<ul>${cards}</ul></div><div class="sticky">${p(note)}</div>`;
  },
};

export const TREATMENTS = Object.keys(RENDER);
export const renderEvidence = (e, ui = {}) => `<article class="ev ev-${e.id}">${RENDER[e.id](e, ui)}</article>`;
export const renderPlain = (e) => `<article class="plain">${pre(e.document)}</article>`;

export function viewerHtml(story, room, role, ui) {
  const e = story.evidenceById[ui.viewer];
  const personal = e.assignedTo !== "shared";
  const by = room.pinned?.[e.id];
  const byName = by === "tv" ? "for both of you" : by === role ? "by you" : by ? `by ${by === "moon" ? "Moon" : "Star"}` : "";
  return `<div class="viewer-head"><button class="icon-btn" data-act="close-viewer" data-key="close" aria-label="Close">✕</button>
      <div><h2>${esc(e.title)}</h2><p lang="ja">${esc(e.ja)}</p></div></div>
    <p class="context"><span class="tag-${personal ? "only" : "shared"}">${personal ? (e.assignedTo === role ? "Only you" : "Partner's") : "Shared"}</span> ${rich(e.context)}</p>
    ${by && personal ? `<p class="pinned-note">📌 Pinned ${byName}</p>` : ""}
    <div class="viewer-tools"><button class="btn small" data-act="as-text" data-key="astext" aria-pressed="${!!ui.asText}">${ui.asText ? "See the object" : "Read as text"}</button>
      ${personal && e.assignedTo === role && !by ? `<button class="btn small gold" data-act="pin" data-id="${e.id}" data-key="pin">Pin to shared board</button>` : ""}</div>
    <div class="doc ${ui.zoom ? "zoomed" : ""}">${ui.asText ? renderPlain(e) : renderEvidence(e, ui)}</div>`;
}
