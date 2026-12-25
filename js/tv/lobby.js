import qrcode from "../vendor/qrcode.js";
import { esc } from "../ui.js";

export function joinUrl(code, demo) {
  const url = new URL("phone.html", location.href);
  url.search = "";
  url.hash = "";
  url.searchParams.set("room", code);
  if (demo) url.searchParams.set("demo", "1");
  return url;
}

export function qrSvg(text) {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  return qr.createSvgTag({ scalable: true, margin: 2 });
}

export function lobbyHtml(story, room, code, demo) {
  const url = joinUrl(code, demo);
  const both = room.slots?.moon && room.slots?.star;
  const lamp = (role) => {
    const r = story.roleById[role];
    const joined = !!room.slots?.[role];
    return `<div class="seat ${joined ? "lit" : ""}"><span class="symbol" lang="ja">${r.ja}</span><span>${esc(room.names?.[role] || r.name)}</span><small>${joined ? "has joined" : "waiting"}</small></div>`;
  };
  const demoLinks = demo ? `<div class="demo">
      <p>Demo mode: play in this one browser. A phone cannot scan its way in.</p>
      ${["moon", "star"].map((r) => `<a class="btn" data-role="${r}" target="_blank" href="${esc(url.href)}&role=${r}">Open the ${r === "moon" ? "Moon" : "Star"} tab</a>`).join("")}
    </div>` : "";
  return `<div class="lobby">
    <header><h1>THE CHRISTMAS ALIBI</h1><p lang="ja">聖夜のアリバイ</p></header>
    <div class="join">
      ${demo ? "" : `<div class="qr">${qrSvg(url.href)}</div>`}
      <div>
        <p class="hint">${demo ? "Room code" : "Scan, or go to"}</p>
        ${demo ? "" : `<p class="address">${esc(url.host + url.pathname)}</p>`}
        <p class="code" data-code="${esc(code)}">${esc(code)}</p>
        <div class="seats">${lamp("moon")}${lamp("star")}</div>
      </div>
    </div>
    ${demoLinks}
    <button class="btn gold" data-action="begin" ${both ? "" : "disabled"}>${both ? "Begin" : "Begin when both detectives have joined"}</button>
  </div>`;
}
