// Hand-drawn SVG shared by the TV backdrops, portraits and evidence.
let uid = 0;
const id = (p) => `${p}${++uid}`;
export const rand = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

export const svg = (w, h, body, { cls = "", label = "", slice = true } = {}) =>
  `<svg class="${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid ${slice ? "slice" : "meet"}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'} xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

export function glowDef(name, color, mid = 0.45) {
  return `<radialGradient id="${name}"><stop offset="0" stop-color="${color}" stop-opacity="1"/><stop offset="${mid}" stop-color="${color}" stop-opacity=".28"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
}
export function glow(x, y, r, color, opacity = 1) {
  const g = id("g");
  return `<defs>${glowDef(g, color)}</defs><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${g})" opacity="${opacity}"/>`;
}

/** A small standing figure. */
export function person(x, y, s, fill = "#0b0c10", extra = "") {
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="${fill}">
    <circle cx="0" cy="-150" r="20"/><path d="M-30 -125 q30 -18 60 0 l10 75 -14 4 -4 46 -12 0 -4 -55 -12 0 -4 55 -12 0 -4 -46 -14 -4z"/>${extra}</g>`;
}

/** A paper hand lantern. */
export const lantern = (x, y, s = 1, on = true) => `<g transform="translate(${x} ${y}) scale(${s})">
  ${on ? glow(0, 0, 70, "#ffc873", 0.9) : ""}<ellipse rx="15" ry="20" fill="${on ? "#ffd99a" : "#3a3428"}"/>
  <path d="M-9 -20h18M-9 20h18" stroke="#3b2a1a" stroke-width="5"/><path d="M0 -20v-16" stroke="#3b2a1a" stroke-width="2"/></g>`;

/**
 * Naka-dori in one-point perspective. trees: "gold" | "dark" | "lighting".
 * lanterns: walkers carry paper lanterns.
 */
export function avenue({ trees = "gold", lanterns = false, walkers = true, snow = false, seed = 7 } = {}) {
  const r = rand(seed);
  const lit = trees !== "dark";
  let body = `<rect width="1600" height="900" fill="${lit ? "#16131a" : "#07080c"}"/>`;
  body += `<path d="M0 0h520L760 430v30L0 700z" fill="${lit ? "#1c1a22" : "#0b0c11"}"/><path d="M1600 0h-520L840 430v30L1600 700z" fill="${lit ? "#1c1a22" : "#0b0c11"}"/>`;
  body += `<path d="M0 900V680L770 455h60L1600 680v220z" fill="${lit ? "#2a2225" : "#101117"}"/>`;
  for (let i = 0; i < 70; i++) {
    const side = i % 2 ? 1 : -1;
    const d = r();
    const x = 800 + side * (90 + d * 720), y = 120 + r() * 300 - d * 80;
    body += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${(6 + d * 16).toFixed(0)}" height="${(9 + d * 22).toFixed(0)}" fill="#e8c98a" opacity="${lit ? (0.12 + r() * 0.2).toFixed(2) : 0.05}"/>`;
  }
  const count = 9;
  for (let i = count - 1; i >= 0; i--) {
    const d = (count - i) / count; // 0 far .. 1 near
    const depth = (1 - i / count) ** 1.9;
    for (const side of [-1, 1]) {
      const x = 800 + side * (55 + depth * 640), ground = 462 + depth * 300;
      const h = 70 + depth * 520, w = 30 + depth * 230;
      let t = `<path d="M${x} ${ground}V${ground - h * 0.55}" stroke="#14100e" stroke-width="${3 + depth * 20}"/>`;
      t += `<path d="M${x} ${ground - h * 0.45}l${-w * 0.35} ${-h * 0.3}M${x} ${ground - h * 0.5}l${w * 0.35} ${-h * 0.32}" stroke="#14100e" stroke-width="${1.5 + depth * 8}" fill="none"/>`;
      if (lit) {
        t += glow(x, ground - h * 0.75, w * 0.95, "#e6c47a", 0.55);
        const n = Math.round(45 + depth * 110);
        for (let k = 0; k < n; k++) {
          const a = r() * Math.PI * 2, q = Math.sqrt(r());
          t += `<circle cx="${(x + Math.cos(a) * q * w * 0.55).toFixed(0)}" cy="${(ground - h * 0.75 + Math.sin(a) * q * h * 0.3).toFixed(0)}" r="${(0.9 + depth * 3.2).toFixed(1)}" fill="${r() > 0.75 ? "#fff3d0" : "#e9c678"}"/>`;
        }
        t += `<ellipse cx="${x}" cy="${ground + 14 + depth * 50}" rx="${w * 0.3}" ry="${8 + depth * 60}" fill="#d9b267" opacity=".1"/>`;
      }
      body += `<g class="${trees === "lighting" ? "lightup" : ""}" style="animation-delay:${((1 - d) * 0.2 + i * -0.9 + 8).toFixed(1)}s">${t}</g>`;
    }
  }
  if (walkers) {
    const spots = [[640, 560, 0.45], [905, 545, 0.4], [730, 520, 0.3], [560, 700, 0.95], [1010, 690, 0.9], [860, 500, 0.22], [1130, 820, 1.35], [450, 830, 1.4]];
    spots.forEach(([x, y, s], i) => {
      body += person(x, y, s, "#07070a", i % 3 === 0 ? `<path d="M-55 -185q55 -48 110 0z"/><path d="M0 -185v60" stroke="#07070a" stroke-width="3"/>` : "");
      if (lanterns) body += lantern(x + 40 * s, y - 70 * s, s);
    });
  }
  if (snow) body += `<g fill="#f3ecdd" opacity=".75">${Array.from({ length: 60 }, () => `<circle cx="${(r() * 1600).toFixed(0)}" cy="${(r() * 900).toFixed(0)}" r="${(1 + r() * 3).toFixed(1)}"/>`).join("")}</g>`;
  return body;
}

/** A glove held out. button: "pearl" | "steel" | "open". */
export function manager(x, y, s, button) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    ${glow(40, -10, 190, "#ffd9a0", 0.5)}
    <path d="M150 -40c-4 -34 20 -54 46 -50s40 26 34 56-24 44-44 40-34-20-36-46z" fill="#d2a98c"/>
    <path d="M150 -44c-2-40 30-58 58-48s30 40 24 62c-6-28-18-40-40-44s-30 8-42 30z" fill="#e8e6e0"/>
    <path d="M140 22q50 -22 100 8l34 330h-170z" fill="#0c0c10"/>
    <path d="M180 24l16 40 18-38z" fill="#f4f2ee"/>
    <path d="M160 50Q130 40 90 4" stroke="#0c0c10" stroke-width="58" stroke-linecap="round" fill="none"/>
    ${glove(0, 0, 1, button)}</g>`;
}

/** A glove held out. button: "pearl" | "steel" | "open". */
export function glove(x, y, s, button) {
  const b = button === "pearl"
    ? `${glow(62, 2, 22, "#fff", 0.6)}<circle cx="62" cy="2" r="8" fill="#f7f1ea" stroke="#b9a9b4" stroke-width="1.5"/><circle cx="59.5" cy="-1" r="3" fill="#fff"/><path d="M60 3h.1M65 3h.1M60 6h.1M65 6h.1" stroke="#8d8088" stroke-width="1.6" stroke-linecap="round"/>`
    : button === "steel"
      ? `<circle cx="62" cy="2" r="7.5" fill="#767d86" stroke="#3b4048" stroke-width="2"/><circle cx="62" cy="2" r="3" fill="#b8c0ca"/>`
      : `<path d="M50 -20l26 -8M50 22l28 10" stroke="#f4f2ee" stroke-width="7" stroke-linecap="round"/><circle cx="76" cy="31" r="6" fill="none" stroke="#999" stroke-width="2"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M78 -26 L150 -34 L150 38 L78 28z" fill="#0c0c10"/>
    <path d="M45 -22h34v46H45z" fill="#f4f2ee"/>
    <path d="M48 -20C20 -28 -2 -30 -18 -20l-52 4c-10 2-9 13 2 13l40 0-58 4c-11 1-10 14 1 14l56-2-50 8c-10 2-8 14 3 13l52-6-32 12c-9 4-4 15 6 12C2 39 30 34 48 22z" fill="#f4f2ee" stroke="#c9c6c0" stroke-width="1.5"/>
    <path d="M-10 -20q14 -18 34 -16q6 4 0 10l-18 10" fill="#f4f2ee" stroke="#c9c6c0" stroke-width="1.5"/>${b}</g>`;
}

/** The pearl button, large. back shows the engraving. */
export function pearlButton(x, y, r, back = false) {
  const g = id("p");
  return `<g transform="translate(${x} ${y})"><defs><radialGradient id="${g}" cx=".35" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#ece5e0"/><stop offset=".8" stop-color="#c8bcc6"/><stop offset="1" stop-color="#8f858e"/></radialGradient></defs>
    <circle r="${r}" fill="url(#${g})"/><circle r="${r * 0.78}" fill="none" stroke="#a99da6" stroke-width="${r * 0.03}" opacity=".6"/>
    ${[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => `<circle cx="${a * r * (back ? 0.38 : 0.17)}" cy="${b * r * (back ? 0.38 : 0.17)}" r="${r * 0.08}" fill="#3b343b"/>`).join("")}
    ${back ? `<text y="${r * 0.13}" text-anchor="middle" font-family="Shippori Mincho, serif" font-size="${r * 0.4}" fill="#6d6069">灯</text>` : ""}
    <path d="M${-r * 0.15} ${-r * 0.15}q${-r * 0.5} ${-r * 0.2} ${-r * 0.9} ${r * 0.05}M${r * 0.12} ${r * 0.18}q${r * 0.4} ${r * 0.5} ${r * 0.95} ${r * 0.35}" stroke="#fbfaf7" stroke-width="${r * 0.035}" fill="none" opacity="${back ? 0.7 : 1}"/></g>`;
}

/** The nine-metre fir. light: null | "white" | "gold" | "blue". */
export function fir(x, base, h, light, seed = 3) {
  const r = rand(seed);
  const w = h * 0.55;
  let s = "";
  if (light) s += glow(x, base - h * 0.45, h * 0.75, light === "white" ? "#dfe9ff" : "#ffbf3f", 0.75);
  for (let i = 0; i < 6; i++) {
    const top = base - h + i * h * 0.14, half = (w / 2) * (0.28 + i * 0.145);
    s += `<path d="M${x} ${top}L${x + half} ${top + h * 0.24}Q${x} ${top + h * 0.19} ${x - half} ${top + h * 0.24}Z" fill="#132a20"/>`;
  }
  s += `<rect x="${x - h * 0.025}" y="${base - h * 0.08}" width="${h * 0.05}" height="${h * 0.08}" fill="#1a120d"/>`;
  if (light) {
    const color = light === "white" ? "#f4f8ff" : "#ffc445";
    let dots = "";
    for (let i = 0; i < 260; i++) {
      const t = Math.sqrt(r());
      const y = base - h * 0.93 + t * h * 0.8;
      const half = (w / 2) * (0.08 + t * 0.9);
      dots += `<circle cx="${(x + (r() * 2 - 1) * half).toFixed(0)}" cy="${y.toFixed(0)}" r="${(2.5 + r() * 3.5).toFixed(1)}" style="animation-delay:${((1 - t) * 2.5).toFixed(2)}s"/>`;
    }
    s += `<g class="bloom" fill="${color}">${dots}</g>`;
  }
  return s;
}

export function carillon(x, y, s = 1) {
  const bell = (dx, dy, k) => `<g transform="translate(${dx} ${dy}) scale(${k})"><path d="M0 -26c14 0 18 14 19 30l9 14h-56l9 -14c1 -16 5 -30 19 -30z" fill="#8a6a3c"/><circle cy="24" r="5" fill="#5e4728"/></g>`;
  return `<g class="bells" transform="translate(${x} ${y}) scale(${s})"><path d="M-150 -40Q0 -100 150 -40" stroke="#6b5230" stroke-width="8" fill="none"/>${[[-130, -15, 0.8], [-78, -35, 0.95], [-20, -48, 1.15], [46, -40, 1], [102, -26, 0.85], [140, -8, 0.7]].map((a) => bell(...a)).join("")}</g>`;
}

const LOOKS = {
  reiko: { hair: "M62 92c-6-52 28-66 40-66s46 14 40 66c-2-28-18-40-40-40s-36 12-40 40z M84 30a20 16 0 0 1 36 0z", coat: "#4a1522", skin: "#d9b39a", extra: `<path d="M84 160q18 20 36 0" fill="none" stroke="#c9b07a" stroke-width="3"/><circle cx="102" cy="171" r="4" fill="#c9b07a"/>` },
  toru: { hair: "M62 90c-10-50 26-66 46-62s40 20 34 62c-6-24-10-32-18-38-16 14-38 20-62 38z", coat: "#2b3446", skin: "#d6ad8e", extra: `<path d="M90 146l12 30 12-30z" fill="#f3ecdd"/><path d="M96 170l-4 40" stroke="#6d2b32" stroke-width="7"/>` },
  haruka: { hair: "M58 150c-16-90 6-124 44-124s62 34 44 124c-6-20-4-40-6-70-24-6-40-16-48-28-6 18-18 26-28 30 0 30-2 50-6 68z", coat: "#1f3b30", skin: "#dcb8a0", extra: `<circle cx="102" cy="168" r="3" fill="#d8d2c4"/><circle cx="102" cy="186" r="3" fill="#d8d2c4"/>` },
  kuze: { hair: "M64 82c0-40 22-52 38-52s38 12 38 52c-10-22-20-30-38-30s-28 8-38 30z", coat: "#2a2b30", skin: "#cfa688", tone: "#9a9a9a", extra: `<g fill="none" stroke="#222" stroke-width="3"><circle cx="86" cy="94" r="13"/><circle cx="118" cy="94" r="13"/><path d="M99 92h6"/></g>` },
  ashworth: { hair: "M62 86c-4-44 20-58 44-58s40 20 36 56c-12-20-26-26-48-24-14 2-22 8-32 26z", coat: "#35414a", skin: "#dcb49a", tone: "#5a3b26", extra: `<path d="M86 148l16 26 16-26z" fill="#e9e4da"/><path d="M84 122q18 8 36 0" stroke="#7b5238" stroke-width="3" fill="none" opacity=".6"/>` },
  mizuno: { hair: "M64 82c-2-38 18-52 38-52s40 14 38 52c-8-24-20-32-38-32s-30 8-38 32z", coat: "#111216", skin: "#d2a98c", tone: "#e8e6e0", extra: `<path d="M88 148l14 22 14-22z" fill="#f4f2ee"/><path d="M92 152h20" stroke="#111" stroke-width="7"/><g fill="#f6f4f0"><path d="M58 236c-4-18 8-30 20-26l12 16-8 16z"/><path d="M146 236c4-18-8-30-20-26l-12 16 8 16z"/></g>` },
  seiichiro: { hair: "M66 78c0-36 18-46 36-46s36 10 36 46c-6-16-14-22-36-22s-30 6-36 22z", coat: "#3a2a22", skin: "#d1a588", tone: "#d8d5cf", extra: `<path d="M84 118q18 12 36 0" stroke="#8b5e48" stroke-width="3" fill="none"/>` },
};

/** Painted portrait, lit from below. */
export function portrait(who, name = "") {
  const k = LOOKS[who], g = id("l");
  return svg(204, 250, `<defs><linearGradient id="${g}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#7a5a34"/><stop offset=".55" stop-color="#2a2330"/><stop offset="1" stop-color="#14151a"/></linearGradient></defs>
    <rect width="204" height="250" fill="url(#${g})"/><path d="M28 250c2-70 30-100 74-104 44 4 72 34 74 104z" fill="${k.coat}"/>
    <path d="M88 118h28v34q-14 10-28 0z" fill="${k.skin}"/><ellipse cx="102" cy="92" rx="37" ry="45" fill="${k.skin}"/>
    <path d="${k.hair}" fill="${k.tone || "#17120f"}"/><path d="M78 84q8-4 16 0M110 84q8-4 16 0M94 120q8 3 16 0" stroke="#3b2a22" stroke-width="2.5" fill="none" stroke-linecap="round"/><g fill="#241812"><ellipse cx="86" cy="94" rx="4" ry="3.4"/><ellipse cx="118" cy="94" rx="4" ry="3.4"/></g>${k.extra}`,
    { cls: "portrait", label: name, slice: true });
}
