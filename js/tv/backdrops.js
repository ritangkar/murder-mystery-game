// Composes each scene from its `visual` direction. Returns {key, html, particles, fade}.
import { svg, glow, avenue, person, lantern, glove, manager, pearlButton, fir, carillon, portrait, rand } from "../art.js";
import { esc } from "../ui.js";

const W = 1600, H = 900;
const rect = (x, y, w, h, fill, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
const bg = (fill = "#0f1014") => rect(0, 0, W, H, fill);
const full = (body) => svg(W, H, body);
const lamp = (x, y, r = 260, o = 0.8) => glow(x, y, r, "#ffc873", o);

function brickWall(fill = "#2a1a19") {
  let s = bg(fill);
  for (let y = 0; y < 900; y += 34) for (let x = (y / 34) % 2 ? -40 : 0; x < W; x += 84) s += rect(x, y, 80, 30, "#000", `opacity="${((x * 7 + y * 3) % 11) / 60}"`);
  return s;
}

function facade(lit = () => true, plate = false) {
  let s = bg("#0c0e15");
  for (const [x, w] of [[0, 360], [1240, 360]]) {
    s += rect(x, 0, w, 900, "#141b27");
    for (let i = 20; i < w; i += 46) for (let j = 30; j < 860; j += 52) s += rect(x + i, j, 30, 30, "#8fb0d0", `opacity="${((i + j) % 7) / 55}"`);
  }
  s += rect(450, 190, 700, 710, "#3a211d") + rect(430, 170, 740, 34, "#2a1713");
  let n = 0;
  for (let row = 0; row < 3; row++) for (let col = 0; col < 5; col++) {
    const x = 500 + col * 130, y = 240 + row * 150, on = lit(n++);
    if (on) s += lamp(x + 40, y + 60, 90, 0.7);
    s += rect(x, y, 80, 110, on ? "#f2c97c" : "#171011") + `<path d="M${x + 40} ${y}v110M${x} ${y + 50}h80" stroke="#2a1713" stroke-width="5"/>`;
    if (on) s += `<circle cx="${x + 40}" cy="${y + 82}" r="10" fill="#fff1c9"/>`;
  }
  s += rect(700, 690, 200, 210, "#1a0f0c") + rect(712, 702, 82, 198, "#c99a55", 'opacity=".75"') + rect(806, 702, 82, 198, "#c99a55", 'opacity=".75"');
  s += `<path d="M660 690h280l-22 -52h-236z" fill="#4a1522"/>`;
  if (plate) s += rect(940, 740, 96, 130, "#b8954f") + `<text x="988" y="778" writing-mode="tb" font-size="22" letter-spacing="3" fill="#2a1a10" font-family="Shippori Mincho, serif" lang="ja">朝倉 康平</text>`;
  return s + rect(0, 870, W, 30, "#0a0a0d");
}

function atrium({ tree = "dark", chair = false, piano = false, camera = false, mic = false, dawn = false, snowing = false } = {}) {
  let s = brickWall(dawn ? "#3a3836" : "#231615");
  for (const x of [130, 420, 1180, 1470]) s += rect(x - 18, 0, 36, 900, "#140d0b");
  for (const y of [190, 400]) s += rect(0, y, W, 20, "#170f0d") + Array.from({ length: 40 }, (_, i) => rect(i * 40 + 12, y - 46, 6, 46, "#170f0d")).join("");
  for (const x of [270, 1320]) s += [110, 320, 560].map((y) => lamp(x, y, 90, dawn ? 0.25 : 0.55) + `<circle cx="${x}" cy="${y}" r="9" fill="#ffe2a8"/>`).join("");
  for (const x of [590, 1010]) s += rect(x - 55, 60, 110, 110, dawn || snowing ? "#8a97a8" : "#1c2536", 'opacity=".8"') + `<path d="M${x} 60v110M${x - 55} 115h110" stroke="#140d0b" stroke-width="8"/>`;
  s += rect(0, 780, W, 120, "#1b120f");
  s += carillon(800, 150, 0.9);
  s += fir(800, 800, 590, tree === "dark" ? null : tree);
  if (mic) s += `<path d="M430 800V600" stroke="#888" stroke-width="7"/><ellipse cx="430" cy="588" rx="17" ry="24" fill="#333" stroke="#999" stroke-width="3"/>` + person(375, 800, 1.35, "#09090c");
  if (chair) s += `<g stroke="#b08a52" stroke-width="10" fill="none"><path d="M535 800V640M600 800v-70M535 730h70M535 660q25 -18 45 0v70"/></g>`;
  if (camera) s += rect(120, 660, 90, 60, "#101013", 'rx="8"') + `<path d="M165 720v90M165 760l-40 50M165 760l40 50" stroke="#101013" stroke-width="9"/><circle cx="196" cy="674" r="7" fill="#ff3b30"/>`;
  if (piano) s += `<path d="M1090 700q150 -90 320 -10l10 60h-330z" fill="#050506"/><path d="M1110 760v60M1390 760v60" stroke="#050506" stroke-width="14"/>` + rect(1085, 718, 130, 14, "#e8e4da") + person(1040, 820, 1.15, "#173327");
  return s;
}

const mizunoBow = () => manager(330, 350, 1.55, "pearl");

const corridor = ({ light = true, padlock = false, mono = false, chains = false, people = 0 } = {}) => {
  let s = bg(mono ? "#2b2b2b" : "#140d0f");
  const wall = mono ? ["#4a4a4a", "#3a3a3a", "#222"] : ["#2e1b1c", "#241516", "#3c1420"];
  s += `<path d="M0 0L680 250V640L0 900z" fill="${wall[0]}"/><path d="M1600 0L920 250V640L1600 900z" fill="${wall[0]}"/><path d="M0 0h1600L920 250H680z" fill="${wall[1]}"/><path d="M0 900L680 640h240L1600 900z" fill="${wall[2]}"/>`;
  s += rect(680, 250, 240, 390, mono ? "#1b1b1b" : "#0c0809") + rect(735, 330, 130, 310, mono ? "#555" : "#2a1812");
  if (light) s += glow(800, 642, 130, "#ffcf7d") + rect(737, 634, 126, 6, "#ffe3ac");
  if (!mono) for (const [x, y, r] of [[180, 300, 100], [430, 340, 70], [1420, 300, 100], [1170, 340, 70]]) s += lamp(x, y, r, 0.65) + `<circle cx="${x}" cy="${y}" r="${r / 11}" fill="#ffe2a8"/>`;
  if (chains) for (let i = 0; i < 26; i++) s += `<ellipse cx="${60 + i * 60}" cy="${90 + Math.abs(Math.sin(i * 0.7)) * 90}" rx="34" ry="14" fill="none" stroke="${i % 2 ? "#bbb" : "#777"}" stroke-width="8"/>`;
  if (padlock) s += `<path d="M786 478v-14a14 14 0 0 1 28 0v14" fill="none" stroke="#ddd" stroke-width="7"/>` + rect(778, 478, 44, 36, "#cfcfcf", 'rx="4"') + `<path d="M735 470h130" stroke="#999" stroke-width="9"/>`;
  if (people) s += person(700, 790, 1.5, "#060507") + person(850, 800, 1.45, "#060507");
  return s;
};

const study = ({ markers = false, panel = false, snow = true } = {}) => {
  let s = bg("#1d1310") + rect(0, 640, W, 260, "#120b09");
  for (let k = 0; k < 3; k++) {
    s += rect(60, 120 + k * 150, 330, 14, "#3b261b");
    for (let i = 0; i < 17; i++) s += rect(70 + i * 19, 40 + k * 150 + (i % 3) * 8, 15, 80 - (i % 3) * 8, ["#4a1522", "#2c3a4a", "#5a472a", "#3a2a22"][(i + k) % 4]);
  }
  s += rect(1180, 80, 320, 400, "#17213a") + `<path d="M1340 80v400M1180 280h320" stroke="#3b261b" stroke-width="12"/>`;
  if (snow) { const r = rand(11); for (let i = 0; i < 50; i++) s += `<circle cx="${1185 + r() * 310}" cy="${85 + r() * 390}" r="${1 + r() * 2}" fill="#dfe6f2" opacity=".8"/>`; }
  s += rect(520, 250, 440, 30, "#4a3121") + rect(560, 280, 360, 360, "#24140f") + rect(620, 420, 240, 220, "#0a0605") + glow(740, 620, 260, "#ff8b3d", 0.8) + `<path d="M690 640q10 -70 50 -40q20 -60 40 0q40 -20 30 40z" fill="#ff9a3c" class="flicker"/>`;
  s += `<path d="M1010 620h320v50h-320z" fill="#1f3b30"/>` + rect(1030, 670, 24, 170, "#2a1b13") + rect(1290, 670, 24, 170, "#2a1b13");
  s += `<ellipse cx="640" cy="790" rx="380" ry="80" fill="#4a1522" opacity=".75"/>`;
  s += lanternBronze(560, 760, 1.1, 78) + `<path d="M615 800l30 8" stroke="#d8c6a0" stroke-width="6"/><circle cx="648" cy="809" r="6" fill="#222"/>`;
  s += `<path d="M820 800q80 -60 220 -20q60 30 120 20v50h-340z" fill="#2b2a30" opacity=".9"/>`;
  if (panel) s += soundPanel(410, 220, 0.55, "");
  if (markers) [[900, 800], [560, 830], [1100, 590], [1180, 600], [1040, 560], [440, 270], [110, 560], [1250, 700], [930, 760]].forEach(([x, y], i) => {
    s += `<g class="marker" style="animation-delay:${i * 0.5}s"><path d="M${x - 20} ${y + 16}l20 -40 20 40z" fill="#f2c230"/><text x="${x}" y="${y + 10}" text-anchor="middle" font-size="20" font-weight="700" fill="#111">${i + 1}</text></g>`;
  });
  return s;
};

export const lanternBronze = (x, y, s = 1, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
  <path d="M-30 -55h60l12 14h-84z" fill="#7a5a30"/><path d="M-34 -41h68v82h-68z" fill="#1d1208" stroke="#9a743f" stroke-width="7"/><path d="M0 -41v82M-34 0h68" stroke="#9a743f" stroke-width="4"/>
  <rect x="-6" y="14" width="12" height="24" fill="#eee3cc"/><path d="M-42 41h84v14h-84z" fill="#7a5a30"/><path d="M-12 -55q12 -22 24 0" fill="none" stroke="#9a743f" stroke-width="5"/></g>`;

export function soundPanel(x, y, s, text) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-200" y="-120" width="400" height="240" rx="14" fill="#0b0b0d" stroke="#59462a" stroke-width="6"/>
    ${glow(0, 0, 210, "#ffb02e", 0.25)}<text text-anchor="middle" y="-50" font-family="monospace" font-size="24" fill="#ffb02e">HOUSE SOUND</text>
    <text text-anchor="middle" y="32" font-family="monospace" font-size="72" fill="#ffc35a">${text}</text>
    ${Array.from({ length: 24 }, (_, i) => `<rect x="${-168 + i * 14}" y="${80 - ((i * 37) % 28)}" width="8" height="${6 + ((i * 37) % 28)}" fill="#ffb02e" opacity=".7"/>`).join("")}</g>`;
}

const sheet = (x, y, rot, w = 260, h = 340, lines = "#4a4038", extra = "") => {
  let s = `<g transform="translate(${x} ${y}) rotate(${rot})">${rect(-w / 2, -h / 2, w, h, "#efe7d4")}`;
  for (let i = 0; i < Math.floor(h / 30) - 2; i++) s += `<path d="M${-w / 2 + 24} ${-h / 2 + 46 + i * 28}q${w * 0.2} -5 ${w * 0.4} 0t${(w - 60) - (i % 3) * 30 - w * 0.4} 0" stroke="${lines}" stroke-width="3" fill="none"/>`;
  return s + extra + "</g>";
};

const tableTop = () => bg("#0e0a09") + `<ellipse cx="800" cy="470" rx="720" ry="400" fill="#2a1a12"/>` + lamp(800, 420, 520, 0.28);

const phoneTop = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})">${glow(0, 0, 190, "#cfd8ff", 0.35)}<rect x="-75" y="-150" width="150" height="300" rx="24" fill="#08080a" stroke="#555" stroke-width="3"/><rect x="-64" y="-132" width="128" height="260" rx="6" fill="#aeb9d6" opacity=".55"/></g>`;

const cake = (x, y) => rect(x - 75, y - 55, 150, 100, "#f4f1ea") + rect(x - 75, y - 15, 150, 16, "#a32a33") + rect(x - 9, y - 55, 18, 100, "#a32a33") + `<path d="M${x} ${y - 55}q-45 -40 -20 2q-5 -5 20 -2q25 3 20 -2q25 -42 -20 -2" fill="#a32a33"/>`;

const cup = (x, y) => `<ellipse cx="${x}" cy="${y + 24}" rx="42" ry="10" fill="#cfc6b4"/><path d="M${x - 26} ${y - 14}h52l-7 36h-38z" fill="#e9e2d2"/><path d="M${x + 24} ${y - 8}q22 4 -3 22" fill="none" stroke="#e9e2d2" stroke-width="6"/>`;

const longTable = () => {
  let s = brickWall("#171011") + fir(1330, 690, 470, null) + lamp(800, 300, 420, 0.55) + `<path d="M800 0v150" stroke="#000" stroke-width="5"/><path d="M730 215l30 -65h80l30 65z" fill="#b08a52"/>`;
  s += [280, 500, 720, 940, 1160, 390].map((x, i) => person(x, i === 5 ? 650 : 640, 1.5, "#070608")).join("");
  s += `<g stroke="#8a6a3c" stroke-width="12" fill="none"><path d="M1290 700V440q40 -30 80 0v260M1290 560h80"/></g>`;
  s += `<path d="M120 640h1360l90 110H30z" fill="#3a2418"/>` + rect(120, 750, 30, 150, "#20140d") + rect(1450, 750, 30, 150, "#20140d");
  return s + [250, 440, 630, 1010, 1180, 1350, 120].map((x) => cup(x + 40, 665)).join("") + cake(815, 668);
};

const glasses = () => bg("#2a1018") + `<ellipse cx="800" cy="650" rx="430" ry="120" fill="#b9bcc2"/><ellipse cx="800" cy="638" rx="400" ry="102" fill="#777b83"/>` +
  [[660, true], [940, false]].map(([x, lip]) => `<path d="M${x - 46} 270h92q6 150 -46 190q-52 -40 -46 -190z" fill="#fff" opacity=".12" stroke="#fff" stroke-opacity=".6" stroke-width="3"/><path d="M${x - 45} 345h90q-4 80 -45 112q-41 -32 -45 -112z" fill="#e8c265" opacity=".65"/><path d="M${x} 460v170M${x - 50} 636h100" stroke="#fff" stroke-opacity=".6" stroke-width="5"/>${lip ? `<path d="M${x - 40} 271q14 -10 24 0q10 -8 22 2q-20 18 -46 -2z" fill="#a32a33"/>` : ""}${[0, 1, 2, 3, 4].map((i) => `<circle class="bubble" style="animation-delay:${i * 0.7}s" cx="${x - 14 + i * 7}" cy="440" r="3" fill="#fff"/>`).join("")}`).join("");

const bar = () => {
  let s = brickWall("#1a1011") + rect(250, 130, 1100, 14, "#3b261b") + rect(250, 300, 1100, 14, "#3b261b");
  for (let i = 0; i < 30; i++) for (const y of [130, 300]) s += rect(270 + i * 36, y - 80 - (i % 4) * 9, 20, 80 + (i % 4) * 9, ["#31503f", "#7a5523", "#47202a"][(i + y) % 3], 'rx="5" opacity=".85"');
  s += lamp(800, 200, 480, 0.3) + rect(0, 560, W, 44, "#5a3a22") + rect(0, 604, W, 296, "#22140e");
  for (const [x, dy] of [[300, 0], [540, 0], [780, 90], [1100, 0], [1340, 0]]) s += `<ellipse cx="${x}" cy="${650 + dy}" rx="70" ry="22" fill="#4a1522"/><path d="M${x} ${665 + dy}V900M${x - 45} ${800 + dy / 2}h90" stroke="#777" stroke-width="10"/>`;
  return s + `<g class="spin" style="transform-origin:560px 545px">${rect(505, 515, 110, 68, "#3f8a78", 'rx="9"')}${rect(505, 532, 110, 14, "#c9ced4")}</g>`;
};

const newspaper = () => bg("#181312") + lamp(800, 300, 500, 0.3) + rect(470, 80, 660, 700, "#0a0a0a") + rect(495, 105, 610, 650, "#d8cba7") +
  `<text x="800" y="180" text-anchor="middle" font-family="Shippori Mincho, serif" font-size="40" font-weight="700" fill="#231c12">THE GUARDIAN</text><text x="800" y="228" text-anchor="middle" font-family="Shippori Mincho, serif" font-size="40" font-weight="700" fill="#231c12">OF CHRISTMAS EVE</text>` +
  rect(535, 270, 250, 250, "#776c55") + `<path d="M660 290l80 190H580z" fill="#2a241a"/>` + Array.from({ length: 16 }, (_, i) => rect(820, 275 + i * 28, 245, 9, "#5b503d")).join("") + Array.from({ length: 6 }, (_, i) => rect(535, 555 + i * 28, 250, 9, "#5b503d")).join("");

/** Six small lit windows, one per suspect. */
function sixWindows(story, active) {
  return `<div class="six-windows">${story.suspects.map((p) => `<figure class="${active.includes(p.id) ? "on" : ""}">${portrait(p.id, p.name)}<figcaption>${esc(p.name)}</figcaption></figure>`).join("")}</div>`;
}
const portraitRow = (story, dim = false) => `<div class="portrait-row ${dim ? "dimming" : ""}">${story.suspects.map((p, i) => `<figure style="--i:${i}">${portrait(p.id, p.name)}<figcaption>${esc(p.name)}</figcaption></figure>`).join("")}</div>`;

const constellation = () => {
  const r = rand(29);
  let s = tableTop();
  for (let i = 0; i < 30; i++) {
    const x = 230 + (i % 10) * 128 + r() * 50, y = 190 + Math.floor(i / 10) * 210 + r() * 90;
    s += sheet(x, y, r() * 40 - 20, 96, 126);
  }
  return s;
};

const platformHands = () => bg("#101318") + lamp(800, 500, 600, 0.35) +
  `<g fill="#d9a48c"><path d="M420 300h120v210q50 20 40 100q-5 90 -90 90t-95 -90q-5 -70 25 -100z"/><path d="M1060 300h120v210q30 30 25 100q-10 90 -95 90t-90 -90q-10 -80 40 -100z"/></g>` +
  `<g stroke="#b77b66" stroke-width="7" fill="none" stroke-linecap="round"><path d="M430 600v60M470 610v70M510 608v66M1090 608v66M1130 610v70M1170 600v60"/></g><g fill="#c76a5c" opacity=".55"><ellipse cx="480" cy="560" rx="60" ry="18"/><ellipse cx="1120" cy="560" rx="60" ry="18"/></g>` +
  rect(400, 180, 160, 150, "#0b0b0e") + rect(1040, 180, 160, 150, "#0b0b0e");

const facePortrait = () => `<div class="memory">${portrait("seiichiro", "Shirakawa Seiichirō")}</div>`;
const matchFlame = (lit) => `<div class="match ${lit ? "lit" : "out"}"><i></i></div>`;

/**
 * @param ctx {story, sceneId, beatIndex, beat, talking, confirms, submitted}
 */
export function backdrop(ctx) {
  const { story, sceneId, beatIndex: i } = ctx;
  const beats = story.sceneById[sceneId].beats;
  const passed = (pred) => beats.slice(0, i + 1).some(pred);
  const cue = (c) => passed((b) => b.cue === c);
  const make = (key, html, particles = null, extra = {}) => ({ key: `${sceneId}:${key}`, html, particles, ...extra });

  switch (sceneId) {
    case "1.0": return make("lobby", full(bg("#0b0b0e")));
    case "1.1": return i < 2
      ? make("dusk", `<div class="drift">${full(avenue({ trees: "dark" }))}</div>`, "rain")
      : make("lights", `<div class="drift">${full(avenue({ trees: "lighting" }))}</div>`, "rain");
    case "1.2":
      if (i < 3) return make("front", full(facade()), "rain");
      return make("lobby", full(atrium({ tree: "dark", piano: true }) + mizunoBow()));
    case "1.3": {
      if (!cue("carillon-silent-night")) return make("dark", full(atrium()));
      if (i >= beats.length - 1) return make("window", full(facade((n) => n === 4)));
      const who = beats.slice(0, i + 1).filter((b) => b.type === "title").length;
      const ids = ["reiko", "toru", "kuze", "ashworth", "haruka", "mizuno"];
      const spot = who && i < 18 ? `<div class="spot" key="${who}">${portrait(ids[who - 1])}</div>` : "";
      return make(`white${spot ? who : ""}`, full(atrium({ tree: "white" })) + spot);
    }
    case "1.4": return make("gold", full(atrium({ tree: "gold", chair: true, mic: true, camera: true, piano: true })));
    case "1.5": return make("snow", full(facade() + rect(1010, 760, 330, 90, "#101014", 'rx="30"') + rect(1070, 710, 190, 70, "#101014", 'rx="24"') + person(1010, 885, 1.6, "#08080a") + person(1140, 890, 1.05, "#4b2441") + manager(300, 370, 1.55, "steel") + cake(640, 500)), "snow");
    case "1.6":
      if (cue("music-stops")) return i >= beats.length - 1 ? make("name", full(bg("#000"))) : make("black", full(bg("#000")));
      if (cue("lock-gold-card")) return make("open", full(corridor({ light: true }) + glow(800, 480, 330, "#ffd99c", 0.75) + person(800, 780, 1.6, "#060507")));
      return make("corridor", full(corridor({ people: 2 })));
    case "1.7":
      if (i >= beats.length - 4 && i < beats.length - 1) return make("six", full(atrium({ tree: "dark", snowing: true })) + portraitRow(story, i >= beats.length - 2), "snow");
      return make("atrium", full(atrium({ tree: "gold", snowing: true }) + [220, 330, 560, 1240, 1400].map((x) => person(x, 860, 1.2)).join("")), "snow");
    case "2.1": return make("study", `<div class="pan">${full(study({ markers: true }))}</div>`);
    case "2.2":
      if (i < 4) return make("chairs", full(bg("#1a1210") + lamp(800, 450, 500, 0.35) + [0, 1, 2, 3, 4, 5].map((k) => { const a = Math.PI * (0.1 + k * 0.16); const x = 800 - Math.cos(a) * 560, y = 720 - Math.sin(a) * 260; return `<g stroke="#8a6a3c" stroke-width="12" fill="none"><path d="M${x - 45} ${y + 90}v-190q45 -25 90 0v190M${x - 45} ${y}h90"/></g>${cup(x, y - 14)}`; }).join("")));
      return make("letter", full(tableTop() + sheet(800, 440, -2, 520, 660, "#23593c")));
    case "2.3": return make("table", full(tableTop() + phoneTop(560, 560, -14) + phoneTop(1040, 560, 14) + `<g class="slide-left">${sheet(230, 330, -9)}${sheet(300, 620, 7)}</g><g class="slide-right">${sheet(1360, 330, 8)}${sheet(1290, 620, -6)}</g>`));
    case "2.4": return make("bar", full(bar()));
    case "3.1":
      if (i < 4) return make("halls", full(corridor({ light: true })));
      return make("paper", `<div class="push">${full(newspaper())}</div>`);
    case "3.2": return make(`six-${ctx.talking.join("")}`, full(facade(() => false)) + sixWindows(story, ctx.talking), "snow", { fade: 500 });
    case "3.3": return make("glasses", full(glasses()));
    case "3.4": return make("ink", full(tableTop() + sheet(470, 450, -7, 320, 430, "#23593c") + sheet(820, 430, 2, 320, 430, "#23593c") + sheet(1150, 470, 8, 320, 430, "#4a4038") + lamp(800, 300, 380, 0.25)));
    case "4.1": return cue("carillon-silent-night")
      ? make("white", full(atrium({ tree: "white", piano: true })) + (beats[i].speaker === "HARUKA" ? `<div class="spot">${portrait("haruka")}</div>` : ""))
      : make("dark", full(atrium({ piano: true })));
    case "4.2": return make("pages", full(tableTop() + sheet(800, 250, 0, 460, 330, "#23593c") + sheet(800, 620, 0, 460, 330, "#23593c", `<text x="120" y="140" font-family="Klee One, cursive" font-size="54" fill="#23593c">S.</text>`) + `<g fill="#cfa688"><path d="M360 900l150 -270 70 30 -50 240z"/><path d="M1240 900l-150 -270 -70 30 50 240z"/></g>`));
    case "4.3": {
      if (passed((b) => b.id === "P6" && b.type === "puzzle")) return make("times", full(longTable()) + portraitRow(story) + `<div class="burned">21:03 – 21:12</div>`);
      if (passed((b) => b.type === "onSolved" && b.id === "P5")) return make("window", `<div class="rollback">${portraitRow(story)}<div class="burned"><s>21:45 – 22:10</s> 21:03 – 21:12</div></div>`);
      return make("panel", full(study({ snow: true }) + soundPanel(1050, 330, 1.1, "21:12") + rect(150, 560, 200, 180, "#222") + rect(170, 580, 160, 140, "#333") + `<circle cx="250" cy="650" r="34" fill="#888" stroke="#222" stroke-width="8"/>`));
    }
    case "4.4": return make("bench", full(avenue({ trees: "dark", walkers: false, snow: true }) + rect(930, 520, 460, 26, "#3a281c") + rect(950, 546, 18, 90, "#20160f") + rect(1350, 546, 18, 90, "#20160f") + lantern(1160, 490, 2, true)), "snow");
    case "4.5": return make("2006", full(corridor({ light: false, mono: true, padlock: true, chains: true })) + (passed((b) => b.type === "onSolved") ? `<div class="red-seal" lang="ja">第四号</div>` : ""));
    case "4.6": return make("constellation", `<div class="pull">${full(constellation())}</div>`);
    case "5.1": return make("long", full(longTable()));
    case "5.2": {
      const n = ctx.submitted ? 3 : ctx.confirms;
      return ctx.submitted
        ? make("one-lamp", full(bg("#030303") + lamp(800, 330, 280, 0.9) + `<path d="M760 340l20 -45h40l20 45z" fill="#b08a52"/>`))
        : make("faces", full(longTable()) + portraitRow(story), null, { confirm: n });
    }
    case "5.3":
      if (i === 0) return make("long", full(longTable()));
      if (i < 4) return make("door", full(corridor({ light: true }) + person(800, 640, 1.7, "#1f4a37")));
      return make("panel", full(study({ snow: true }) + soundPanel(800, 360, 1.4, "21:12") + glove(1010, 400, 2, "open")));
    case "5.4": {
      const lit = [1, 3, 3, 5, 7].filter((beat) => i >= beat).length;
      const order = [6, 8, 2, 11, 13];
      return make(`cleared${lit}`, full(facade((n) => order.indexOf(n) > -1 && order.indexOf(n) < lit)), "snow", { fade: 700 });
    }
    case "5.5": {
      if (i < 4) return make("gold", full(avenue({ trees: "gold", walkers: true })));
      const stepped = i >= 6;
      const figure = stepped ? person(800, 800, 1.8, "#000") + glow(800, 560, 120, "#cfe0ff", 0.8) + rect(778, 590, 44, 70, "#dbe6ff", 'rx="7"') : "";
      return make(stepped ? (i >= 8 ? "read" : "stepped") : "dark", full(avenue({ trees: "dark", lanterns: true }) + figure) + (i >= 8 ? `<div class="read-by">Read by 9</div>` : ""), "snow");
    }
    case "5.6": {
      if (i === 0) return make("panel", full(bg("#140f10") + lamp(800, 450, 420, 0.4) + rect(560, 330, 480, 300, "#c9a54e", 'rx="28"') + rect(610, 390, 100, 76, "#8c7233", 'rx="10"') + `<text x="610" y="585" font-size="52" letter-spacing="8" fill="#4a3a16" font-family="Shippori Mincho, serif">G-3</text>`));
      if (i === 1) return make("button", full(bg("#07070a") + lamp(800, 450, 520, 0.2) + pearlButton(800, 450, 210, true)));
      if (i < 6) return make("hands", full(platformHands()));
      return make("table", full(tableTop() + glove(620, 320, 2.4, "open") + glove(1000, 400, 2.4, "open") + cake(1280, 230)));
    }
    case "5.7": {
      const match = i >= 11 ? matchFlame(i === 11) : "";
      const face = i === 10 || i === 11 ? facePortrait() : "";
      return make(face ? `face${i}` : i >= 12 ? "after" : "study", full(study({ snow: true })) + face + match);
    }
    case "5.8": return passed((b) => b.speaker === "HARUKA" || b.speaker === "REIKO")
      ? make("mic", full(atrium({ tree: i >= beats.length - 1 ? "white" : "dark", mic: true, piano: true, dawn: true })))
      : make("dawn", full(atrium({ dawn: true, mic: true }) + [1330, 1430].map((x) => person(x, 860, 1.6)).join("")));
    case "5.9":
      if (i < 5) return make("gold", `<div class="drift">${full(avenue({ trees: "gold", snow: true, walkers: false }) + person(760, 860, 1.5, "#06060a") + person(850, 865, 1.4, "#06060a"))}</div>`, "snow");
      if (i < beats.length - 3) return make("door", full(facade(() => true, true)), "snow");
      return make("lamp", full(bg("#07070a") + lamp(800, 500, 260, 0.9) + `<circle cx="800" cy="500" r="12" fill="#ffe9bd"/>`));
    case "5.10": return make("case", full(bg("#0d0e12") + lamp(800, 80, 500, 0.3)), "snow");
    default: return make("plain", full(bg()));
  }
}
