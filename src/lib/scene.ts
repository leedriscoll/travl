/**
 * Drawn destination scenes, used behind every photo slot. They show while a Google photo loads,
 * and stay when there's no Places key or no photo for that place.
 */

type Pal = Record<"s1" | "s2" | "sea1" | "sea2" | "sun" | "hill" | "hill2" | "sand" | "sand2" | "green", string>;
const PAL: Record<string, Pal> = {
  day: { s1: "#4F9FD9", s2: "#CBE6F4", sea1: "#1F7FB3", sea2: "#79C3DE", sun: "#FFF6D8", hill: "#8FB6A0", hill2: "#5E8C74", sand: "#EBD3A6", sand2: "#D9B983", green: "#2F5D45" },
  gold: { s1: "#F29E5C", s2: "#FCE1B3", sea1: "#2E6E99", sea2: "#E9B38A", sun: "#FFF1C9", hill: "#C99A73", hill2: "#9B6E52", sand: "#F0CF9C", sand2: "#D8A869", green: "#3E5A3A" },
  dusk: { s1: "#3E4E8F", s2: "#F2A37E", sea1: "#2B3F70", sea2: "#C9858A", sun: "#FFD9A8", hill: "#6E5B7E", hill2: "#4B3F5E", sand: "#D9A383", sand2: "#B9806A", green: "#2C3A3E" },
  mint: { s1: "#6FBFC4", s2: "#E4F5EC", sea1: "#25858C", sea2: "#8ED4CB", sun: "#FFFBE6", hill: "#9CC5A1", hill2: "#5F977A", sand: "#F1E2BF", sand2: "#DCC593", green: "#2E5C4A" },
  rose: { s1: "#E08AA6", s2: "#FCE3D0", sea1: "#3F6A9A", sea2: "#D9A0B5", sun: "#FFF0DC", hill: "#B98AA0", hill2: "#87637E", sand: "#F2D3B8", sand2: "#DDB091", green: "#3D5146" },
};
const PALS = Object.keys(PAL);
const MOOD: Record<string, string> = {
  faro: "gold", bordeaux: "gold", girona: "dusk", pula: "dusk", dunes: "gold", puy: "dusk", sables: "gold",
  tuscany: "gold", desert: "gold", volcano: "rose", lake: "mint", canal: "rose", city: "dusk", forest: "mint", windmill: "mint",
};
export const SCENES = [
  "vendee", "plage", "sables", "faro", "malaga", "bordeaux", "girona", "rochelle", "pula", "pins", "dunes", "generic", "puy", "marsh", "chateau",
  "alpine", "lake", "island", "canal", "tuscany", "harbour", "volcano", "windmill", "cliffs", "city", "forest", "tents", "desert",
];

let seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const ridge = (y: number, amp: number, col: string, n = 6) => {
  let d = `M0 250L0 ${y}`;
  for (let i = 0; i <= n; i++) {
    const x = (i * 400) / n, yy = y - rnd() * amp;
    d += ` Q${x - 200 / n} ${yy - amp * 0.4} ${x} ${yy}`;
  }
  return `<path d="${d} L400 250Z" fill="${col}"/>`;
};
const pine = (x: number, y: number, s: number, c: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 C-2 -30 2 -50 -4 -70" stroke="#4a3a2c" stroke-width="4" fill="none"/><ellipse cx="-6" cy="-74" rx="32" ry="11" fill="${c}"/><ellipse cx="10" cy="-80" rx="22" ry="8" fill="${c}" opacity=".9"/><ellipse cx="-18" cy="-70" rx="16" ry="6" fill="${c}"/></g>`;
const palm = (x: number, y: number, s: number, c: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})" stroke="${c}" fill="none" stroke-linecap="round"><path d="M0 0 Q4 -40 -2 -78" stroke-width="5" stroke="#6b5440"/>${[-60, -25, 10, 40, 75]
    .map((a) => {
      const r = (a * Math.PI) / 180;
      return `<path d="M-2 -78 q${30 * Math.cos(r)} ${-14 + 20 * Math.sin(r)} ${46 * Math.cos(r)} ${10 + 22 * Math.sin(r)}" stroke-width="6"/>`;
    })
    .join("")}</g>`;
const houses = (x: number, y: number, n: number, s: number, cols: string[]) => {
  let o = "";
  for (let i = 0; i < n; i++) {
    const w = (14 + rnd() * 12) * s, h = (12 + rnd() * 16) * s, xx = x + i * 20 * s, c = cols[i % cols.length];
    o += `<rect x="${xx}" y="${y - h}" width="${w}" height="${h}" fill="${c}"/><path d="M${xx - 1} ${y - h} L${xx + w / 2} ${y - h - 6 * s} L${xx + w + 1} ${y - h}Z" fill="#C2603F"/><rect x="${xx + w * 0.35}" y="${y - h * 0.6}" width="${w * 0.25}" height="${h * 0.3}" fill="#40576b" opacity=".6"/>`;
  }
  return o;
};
const tower = (x: number, y: number, s: number, c: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><rect x="-14" y="-80" width="28" height="80"/>${[-14, -6, 2, 10].map((v) => `<rect x="${v}" y="-88" width="5" height="8"/>`).join("")}<rect x="-3" y="-60" width="6" height="12" fill="#2f2a26" opacity=".5"/></g>`;
const castle = (x: number, y: number, s: number, c: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><rect x="-60" y="-50" width="120" height="50"/>${tower(-60, 0, 0.8, c)}${tower(60, 0, 0.8, c)}<path d="M-12 -50 L0 -95 L12 -50Z"/><rect x="-10" y="-28" width="20" height="28" fill="#2f2a26" opacity=".45" rx="10"/></g>`;
const lighthouse = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-9 0 L-6 -70 L6 -70 L9 0Z" fill="#fff"/><path d="M-8 -20 L8 -20 L7.5 -32 L-7.5 -32Z M-7 -46 L7 -46 L6.6 -58 L-6.6 -58Z" fill="#D2483D"/><rect x="-7" y="-82" width="14" height="12" fill="#333"/><path d="M-9 -82 L0 -92 L9 -82Z" fill="#D2483D"/></g>`;
const arena = (x: number, y: number, s: number, c: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-90" y="-60" width="180" height="60" fill="${c}"/>${[0, 1]
    .map((r) => Array.from({ length: 9 }, (_, i) => `<rect x="${-84 + i * 19.5}" y="${-54 + r * 28}" width="11" height="20" rx="5.5" fill="#000" opacity=".28"/>`).join(""))
    .join("")}</g>`;
const mobile = (x: number, y: number, s: number, c: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="0" y="-22" width="60" height="22" rx="2" fill="${c}"/><rect x="-6" y="-4" width="28" height="4" fill="#8a6a4c"/><rect x="8" y="-16" width="10" height="8" fill="#5c7c93"/><rect x="36" y="-16" width="16" height="8" fill="#5c7c93"/><rect x="-2" y="-25" width="64" height="3" fill="#b9b1a4"/></g>`;
const parasol = (x: number, y: number, s: number, c: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 L0 -20" stroke="#555" stroke-width="1.5"/><path d="M-14 -18 Q0 -30 14 -18Z" fill="${c}"/></g>`;
const pool = (x: number, y: number, w: number, h: number) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="#3FC1D9"/><path d="M${x + 10} ${y + h * 0.4} h${w * 0.3} M${x + w * 0.5} ${y + h * 0.65} h${w * 0.3}" stroke="#bff0f8" stroke-width="2" stroke-linecap="round"/>`;

const fir = (x: number, y: number, s: number, c: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><rect x="-2" y="-8" width="4" height="8" fill="#4a3a2c"/><path d="M0 -60 L14 -30 L8 -30 L18 -8 L-18 -8 L-8 -30 L-14 -30Z"/></g>`;
const cypress = (x: number, y: number, s: number, c: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 C-9 -12 -8 -42 0 -62 C8 -42 9 -12 0 0Z" fill="${c}"/></g>`;
const peak = (x: number, base: number, h: number, w: number, c: string, snow = true) =>
  `<path d="M${x - w} ${base} L${x} ${base - h} L${x + w} ${base}Z" fill="${c}"/>` +
  (snow ? `<path d="M${x - w * 0.28} ${base - h * 0.72} L${x} ${base - h} L${x + w * 0.28} ${base - h * 0.72} L${x + w * 0.12} ${base - h * 0.66} L${x} ${base - h * 0.75} L${x - w * 0.14} ${base - h * 0.64}Z" fill="#fff"/>` : "");
const boat = (x: number, y: number, s: number, c: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-16 0 L16 0 L11 7 L-11 7Z" fill="${c}"/><path d="M0 0 L0 -26" stroke="#555" stroke-width="1.2"/><path d="M1 -24 L13 -2 L1 -2Z" fill="#fff"/></g>`;
const cube = (x: number, y: number, w: number, h: number, dome?: string) =>
  `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="#fff"/><rect x="${x + w * 0.3}" y="${y - h * 0.55}" width="${w * 0.22}" height="${h * 0.3}" fill="#2D6CB5" opacity=".8"/>` +
  (dome ? `<path d="M${x + w * 0.15} ${y - h} A${w * 0.35} ${w * 0.35} 0 0 1 ${x + w * 0.85} ${y - h}Z" fill="${dome}"/>` : "");
const gable = (x: number, y: number, w: number, h: number, c: string) =>
  `<path d="M${x} ${y} L${x} ${y - h} L${x + w * 0.2} ${y - h} L${x + w * 0.2} ${y - h - 6} L${x + w * 0.5} ${y - h - 16} L${x + w * 0.8} ${y - h - 6} L${x + w * 0.8} ${y - h} L${x + w} ${y - h} L${x + w} ${y}Z" fill="${c}"/>` +
  [0.3, 0.6].map((f) => `<rect x="${x + w * 0.22}" y="${y - h * f - 8}" width="${w * 0.2}" height="9" fill="#fff" opacity=".7"/><rect x="${x + w * 0.58}" y="${y - h * f - 8}" width="${w * 0.2}" height="9" fill="#fff" opacity=".7"/>`).join("");
const windmill = (x: number, y: number, s: number, a: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-9 0 L-6 -44 L6 -44 L9 0Z" fill="#7a5a44"/><path d="M-7 -44 L0 -54 L7 -44Z" fill="#4a3a2c"/><g transform="translate(0 -46) rotate(${a})">${[0, 90, 180, 270]
    .map((r) => `<rect x="-2" y="-40" width="4" height="40" fill="#f4efe6" transform="rotate(${r})"/><rect x="2" y="-38" width="8" height="30" fill="#f4efe6" opacity=".8" transform="rotate(${r})"/>`)
    .join("")}</g></g>`;
const tent = (x: number, y: number, s: number, c: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-24 0 L0 -34 L24 0Z" fill="${c}"/><path d="M-6 0 L0 -14 L6 0Z" fill="#4a3a2c" opacity=".6"/><path d="M0 -34 L0 -40" stroke="#555" stroke-width="1.5"/></g>`;
const bunting = (x1: number, x2: number, y: number) => {
  const n = Math.floor((x2 - x1) / 14);
  const cols = ["#FF6B4A", "#FFD23F", "#1668E3", "#fff"];
  return `<path d="M${x1} ${y} Q${(x1 + x2) / 2} ${y + 10} ${x2} ${y}" stroke="#555" stroke-width="1" fill="none"/>` +
    Array.from({ length: n }, (_, i) => {
      const xx = x1 + 7 + i * 14, t = (xx - x1) / (x2 - x1), yy = y + 20 * t * (1 - t);
      return `<path d="M${xx - 4} ${yy} L${xx + 4} ${yy} L${xx} ${yy + 8}Z" fill="${cols[i % 4]}"/>`;
    }).join("");
};
const domeTower = (x: number, y: number, s: number, c: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><rect x="-30" y="-40" width="60" height="40"/><rect x="-20" y="-58" width="40" height="18"/><path d="M-20 -58 A20 22 0 0 1 20 -58Z"/><rect x="-2" y="-90" width="4" height="12"/></g>`;

const cache = new Map<string, string>();

/**
 * SVG markup for a scene. `kind` is one of SCENES, optionally with a variant after a colon,
 * e.g. "harbour:Split": the same kind of place, drawn a little differently (light, layout, time of day).
 */
export function scene(full: string): string {
  const hit = cache.get(full);
  if (hit) return hit;
  const cut = full.indexOf(":");
  const kind = cut < 0 ? full : full.slice(0, cut);
  const variant = cut < 0 ? "" : full.slice(cut + 1);
  seed = ([...full].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 2147483646, 7) % 2147483646) + 1;
  const mood = MOOD[kind] ?? "day";
  const p = PAL[variant && rnd() < 0.55 ? PALS[Math.floor(rnd() * PALS.length)] : mood];
  const id = "sc" + [...full].reduce((a, c) => (a * 33 + c.charCodeAt(0)) >>> 0, 5).toString(36);
  let o = `<defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.s1}"/><stop offset="1" stop-color="${p.s2}"/></linearGradient><linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sea2}"/><stop offset="1" stop-color="${p.sea1}"/></linearGradient></defs><rect width="400" height="250" fill="url(#${id}s)"/><circle cx="${280 + rnd() * 60}" cy="${60 + rnd() * 30}" r="22" fill="${p.sun}" opacity=".9"/>`;
  const sea = (y: number, fill = `url(#${id}w)`) =>
    `<rect y="${y}" width="400" height="${250 - y}" fill="${fill}"/>` +
    Array.from({ length: 7 }, () => `<rect x="${rnd() * 360}" y="${y + 6 + rnd() * 40}" width="${20 + rnd() * 40}" height="1.5" fill="#fff" opacity=".45"/>`).join("");
  const sand = (y: number, c = p.sand) => `<path d="M0 ${y + 20} Q120 ${y - 6} 220 ${y + 8} T400 ${y} L400 250 L0 250Z" fill="${c}"/>`;
  switch (kind) {
    case "vendee":
    case "plage":
    case "sables":
      o += ridge(150, 10, p.hill) + sea(150) + sand(185) + [300, 340, 375].map((x, i) => pine(x, 200 + i * 6, 0.9 + i * 0.1, p.green)).join("");
      if (kind !== "vendee") o += [60, 95, 130, 170].map((x, i) => parasol(x, 215 + (i % 2) * 8, 1.2, ["#FF6B4A", "#FFD23F", "#1668E3"][i % 3])).join("");
      if (kind === "plage") o += mobile(150, 190, 1.1, "#F4F1EA") + mobile(215, 195, 1, "#E9EEF2");
      if (kind === "vendee") o += lighthouse(235, 165, 0.9);
      break;
    case "faro":
      o += sea(160) + `<path d="M0 120 L140 110 L190 140 L200 250 L0 250Z" fill="#D98B4E"/><path d="M0 150 L120 140 L150 165 L160 250 L0 250Z" fill="#C2713A"/><path d="M40 250 Q60 200 80 250Z" fill="#7a4325"/><path d="M230 190 L270 160 L300 195Z" fill="#C2713A"/>` + sand(210, p.sand);
      break;
    case "malaga":
      o += ridge(110, 30, p.hill) + ridge(140, 20, p.hill2) + houses(30, 175, 16, 1.2, ["#fff", "#F6EBDD", "#F2F2F2"]) + sea(200) + palm(60, 250, 1, "#2F6B45") + palm(350, 250, 1.1, "#2F6B45");
      break;
    case "bordeaux":
      o += ridge(120, 20, p.hill) + `<rect y="140" width="400" height="110" fill="#8CA45C"/>` + Array.from({ length: 12 }, (_, i) => `<path d="M200 140 L${-200 + i * 70} 250" stroke="#55702F" stroke-width="5"/>`).join("") + castle(300, 142, 0.45, "#E8D3B0");
      break;
    case "girona":
      o += ridge(120, 25, p.hill) + houses(0, 190, 22, 1.3, ["#E8A15D", "#D9694A", "#F2C46B", "#C9B08A", "#E58C6F"]) + `<path d="M180 120 L195 60 L210 120Z" fill="#D9C2A0"/><rect x="170" y="120" width="50" height="70" fill="#D9C2A0"/>` + sea(200, "#3a4f7a");
      break;
    case "rochelle":
      o += sea(165) + tower(150, 180, 1, "#CDBB9A") + tower(240, 180, 1.15, "#C3AF8C") + `<rect x="0" y="175" width="400" height="10" fill="#B59E7A"/>` + [60, 90, 300, 330].map((x) => `<path d="M${x} 205 l20 0 l-4 8 l-12 0Z" fill="#fff"/><path d="M${x + 10} 205 L${x + 10} 175 L${x + 22} 200Z" fill="#fff"/>`).join("");
      break;
    case "pula":
      o += sea(170) + ridge(170, 10, p.hill2) + arena(200, 200, 1.1, "#D9B89A") + sand(215, p.sand2);
      break;
    case "pins":
      o += ridge(120, 20, p.hill) + `<rect y="150" width="400" height="100" fill="#6E9C5A"/>` + [20, 70, 330, 380, 120].map((x, i) => pine(x, 175 + i * 5, 1 + rnd() * 0.3, p.green)).join("") + `<g transform="translate(170 205)"><rect x="0" y="-36" width="80" height="36" fill="#9C6B43"/><path d="M-6 -36 L40 -60 L86 -36Z" fill="#5a3b26"/><rect x="30" y="-22" width="18" height="22" fill="#3b2a1d"/></g>` + pool(110, 215, 120, 20);
      break;
    case "dunes":
    case "generic":
      o += ridge(140, 20, p.sand2) + sea(150) + `<path d="M0 170 Q100 140 200 170 T400 160 L400 250 L0 250Z" fill="${p.sand}"/>` + mobile(40, 215, 1.2, "#F4F1EA") + mobile(140, 220, 1.2, "#EEF2F4") + pool(250, 225, 130, 18) + [310, 370].map((x) => pine(x, 215, 0.8, p.green)).join("");
      break;
    case "puy":
      o += ridge(150, 20, p.hill2) + castle(200, 200, 1.1, "#C9B79C") + Array.from({ length: 5 }, (_, i) => `<circle cx="${40 + i * 80}" cy="${40 + rnd() * 40}" r="2" fill="#FFE8B0"/>`).join("") + `<rect y="200" width="400" height="50" fill="#2C3A3E"/>`;
      break;
    case "marsh":
      o += ridge(140, 8, p.hill) + Array.from({ length: 6 }, (_, i) => `<rect y="${160 + i * 15}" width="400" height="9" fill="${i % 2 ? "#8FC3D6" : "#B8D9C4"}"/>`).join("") + [80, 140, 250, 320].map((x) => `<path d="M${x - 14} 205 L${x} 186 L${x + 14} 205Z" fill="#fff"/>`).join("");
      break;
    case "chateau":
      o += `<rect y="170" width="400" height="80" fill="#7FA86A"/>` + castle(200, 190, 1.3, "#EDE3D1") + `<rect y="195" width="400" height="55" fill="#5f8fb3"/>`;
      break;
    case "alpine": {
      const off = rnd() * 60 - 30;
      o += peak(90 + off, 170, 120, 110, p.hill2) + peak(250 + off, 170, 150, 120, p.hill) + peak(370 + off, 170, 95, 90, p.hill2) + ridge(165, 12, p.green, 5) + sea(185) +
        `<g transform="translate(${70 + rnd() * 200} 190)"><rect x="0" y="-22" width="40" height="22" fill="#8a5a3a"/><path d="M-6 -22 L20 -38 L46 -22Z" fill="#5a3b26"/><rect x="8" y="-15" width="8" height="8" fill="#FFE8B0"/><rect x="24" y="-15" width="8" height="8" fill="#FFE8B0"/></g>` +
        [20, 330, 360].map((x) => fir(x, 192, 0.9, p.green)).join("");
      break;
    }
    case "lake":
      o += ridge(120, 40, p.hill2) + ridge(145, 20, p.hill) + sea(160) + houses(250, 172, 6, 0.9, ["#F2C46B", "#E58C6F", "#fff", "#F6EBDD"]) + `<rect x="240" y="172" width="150" height="6" fill="${p.sand2}"/>` +
        [30, 52, 74].map((x) => cypress(x, 200, 1, p.green)).join("") + boat(150 + rnd() * 60, 205, 1.1, "#fff") + boat(100, 225, 0.8, "#D2483D");
      break;
    case "island":
      o += sea(140) + `<path d="M60 250 Q90 150 200 140 Q320 135 360 250Z" fill="${p.sand}"/>` +
        [[120, 200, 30, 26], [150, 182, 26, 24, "#2D6CB5"], [185, 172, 30, 28], [220, 168, 24, 22], [250, 180, 30, 30, "#2D6CB5"], [282, 200, 26, 24], [170, 215, 28, 22], [230, 218, 32, 24]]
          .map(([x, y, w, h, d]) => cube(x as number, y as number, w as number, h as number, d as string | undefined)).join("") + boat(40, 215, 1, "#fff") + boat(370, 200, 0.8, "#fff");
      break;
    case "canal": {
      const cols = ["#9C4A3A", "#3E5A6B", "#C98A4B", "#6E3B3B", "#E2C79A", "#58704A"];
      o += Array.from({ length: 10 }, (_, i) => gable(i * 40, 175, 40, 70 + rnd() * 40, cols[(i + Math.floor(rnd() * 6)) % 6])).join("") +
        sea(175, "#4A6F8F") + `<path d="M120 250 L120 205 A80 40 0 0 1 280 205 L280 250 L262 250 L262 212 A62 28 0 0 0 138 212 L138 250Z" fill="#B59E7A"/>` + boat(60, 228, 1, "#2F2A26");
      break;
    }
    case "tuscany":
      o += `<path d="M0 150 Q100 110 200 140 T400 130 L400 250 L0 250Z" fill="${p.hill}"/><path d="M0 185 Q120 150 240 180 T400 170 L400 250 L0 250Z" fill="#B8B160"/><path d="M0 215 Q140 190 260 215 T400 205 L400 250 L0 250Z" fill="#8CA45C"/>` +
        `<g transform="translate(250 148)"><rect x="0" y="-22" width="44" height="22" fill="#E8C9A0"/><rect x="30" y="-36" width="14" height="14" fill="#E8C9A0"/><path d="M-3 -22 L22 -32 L47 -22Z" fill="#C2603F"/></g>` +
        [140, 158, 176, 194, 212].map((x, i) => cypress(x, 158 + i * 2, 0.7, p.green)).join("") + [40, 340].map((x) => cypress(x, 200, 1.1, p.green)).join("");
      break;
    case "harbour":
      o += ridge(110, 30, p.hill2) + houses(20, 160, 18, 1.1, ["#E58C6F", "#F2C46B", "#7FB2C9", "#fff", "#D9694A", "#B6D49A"]) + houses(60, 140, 14, 0.9, ["#F6EBDD", "#E8A15D", "#C9B08A"]) +
        `<rect y="160" width="400" height="8" fill="#B59E7A"/>` + sea(168) + [70, 140, 230, 320].map((x, i) => boat(x + rnd() * 20, 190 + (i % 2) * 18, 1, ["#fff", "#1668E3", "#D2483D", "#FFD23F"][i])).join("");
      break;
    case "volcano":
      o += `<path d="M60 170 L170 60 L200 66 L230 58 L340 170Z" fill="#7A4B3C"/><path d="M170 60 L200 66 L230 58 L218 80 L200 74 L184 82Z" fill="#5a3528"/>` + ridge(170, 12, "#9B6E52") + sea(175) +
        `<path d="M0 215 Q120 195 220 210 T400 205 L400 250 L0 250Z" fill="#3B3535"/>` + palm(50, 250, 1, "#2F6B45") + palm(360, 250, 0.9, "#2F6B45") + parasol(150, 232, 1.2, "#FFD23F") + parasol(250, 230, 1.2, "#FF6B4A");
      break;
    case "windmill":
      o += ridge(160, 6, p.hill) + Array.from({ length: 6 }, (_, i) => `<rect y="${165 + i * 15}" width="400" height="15" fill="${["#E9C46A", "#8CA45C", "#E58C9C", "#B6D49A", "#F4A261", "#6E9C5A"][i]}"/>`).join("") +
        windmill(90, 180, 1, rnd() * 90) + windmill(230, 172, 0.8, rnd() * 90) + windmill(340, 185, 1.1, rnd() * 90);
      break;
    case "cliffs":
      o += sea(150) + `<path d="M0 110 L150 100 L175 125 L185 250 L0 250Z" fill="#EDE3D1"/><path d="M0 104 L150 96 L156 104 L0 112Z" fill="${p.green}"/><path d="M170 125 L185 250 L160 250Z" fill="#D8CBB0"/>` +
        `<path d="M250 250 L258 160 L272 155 L284 250Z" fill="#E4D8C0"/><path d="M256 162 L272 152 L276 160Z" fill="${p.green}"/>` + sand(222, p.sand) + lighthouse(60, 102, 0.6);
      break;
    case "city":
      o += Array.from({ length: 14 }, (_, i) => {
        const h = 40 + rnd() * 60;
        return `<rect x="${i * 30 - 5}" y="${175 - h}" width="${24 + rnd() * 10}" height="${h}" fill="${i % 2 ? p.hill : p.hill2}"/>`;
      }).join("") + domeTower(220, 175, 1, "#E8DCC4") + tower(90, 175, 0.9, "#D9C2A0") + sea(175, "#4A6F8F") +
        `<path d="M0 195 L400 195 L400 202 L0 202Z" fill="#8a7a66"/>` + [40, 120, 200, 280, 360].map((x) => `<path d="M${x - 30} 202 A30 22 0 0 1 ${x + 30} 202" stroke="#8a7a66" stroke-width="6" fill="none"/>`).join("");
      break;
    case "forest":
      o += ridge(120, 30, p.hill2) + Array.from({ length: 16 }, (_, i) => fir(i * 26 + rnd() * 10, 165, 0.9 + rnd() * 0.4, p.green)).join("") + sea(165) +
        `<g transform="translate(${60 + rnd() * 220} 228)"><rect x="0" y="-20" width="44" height="20" fill="#B0402F"/><path d="M-4 -20 L22 -36 L48 -20Z" fill="#fff"/><rect x="18" y="-12" width="8" height="12" fill="#fff"/></g>` +
        [20, 370].map((x) => fir(x, 250, 1.6, p.green)).join("");
      break;
    case "tents":
      o += ridge(130, 20, p.hill) + `<rect y="160" width="400" height="90" fill="#7FA86A"/>` + [20, 70, 350, 385].map((x) => pine(x, 175, 0.8, p.green)).join("") +
        bunting(110, 300, 170) + [[110, 215, "#F4EFE6"], [190, 205, "#E9C46A"], [270, 220, "#F4EFE6"], [150, 240, "#E58C6F"], [330, 240, "#F4EFE6"]].map(([x, y, c]) => tent(x as number, y as number, 1.2, c as string)).join("") +
        `<circle cx="230" cy="238" r="5" fill="#FF8A3D"/>`;
      break;
    case "desert":
      o += `<path d="M0 160 Q90 130 180 160 T400 150 L400 250 L0 250Z" fill="${p.sand2}"/><path d="M0 200 Q140 170 260 200 T400 190 L400 250 L0 250Z" fill="${p.sand}"/>` +
        `<g transform="translate(200 175)" fill="#C2713A"><rect x="-70" y="-30" width="140" height="30"/>${tower(-70, 0, 0.5, "#B5652F")}${tower(70, 0, 0.5, "#B5652F")}<rect x="-10" y="-20" width="20" height="20" rx="10" fill="#2f2a26" opacity=".45"/></g>` +
        palm(50, 220, 1, "#2F6B45") + palm(80, 225, 0.8, "#2F6B45") + palm(350, 230, 1.1, "#2F6B45") + pool(150, 215, 110, 16);
      break;
  }
  const svg = `<svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${o}</svg>`;
  cache.set(kind, svg);
  return svg;
}

/** Pick a stable scene for any text, e.g. a stay's name. */
export function sceneFor(text: string, pool: string[] = SCENES): string {
  let h = 0;
  for (const c of text.toLowerCase()) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `${pool[h % pool.length]}:${text}`;
}

// Airports whose place has an obvious look.
const BY_IATA: Record<string, string> = {
  NTE: "vendee", FAO: "faro", AGP: "malaga", BOD: "bordeaux", GRO: "girona", LRH: "rochelle", PUY: "pula", VRN: "lake", RNS: "plage", PGF: "dunes",
  GVA: "alpine", INN: "alpine", SZG: "alpine", ZRH: "alpine", TRN: "alpine", GNB: "alpine", CMF: "alpine", BSL: "alpine", LJU: "lake", BGY: "lake", MXP: "lake",
  AMS: "canal", VCE: "canal", TSF: "canal", BRU: "canal", CPH: "harbour", EIN: "windmill", RTM: "windmill",
  PSA: "tuscany", FLR: "tuscany", PEG: "tuscany", BLQ: "tuscany", OPO: "harbour", SPU: "harbour", DBV: "harbour", ZAD: "harbour", TIV: "harbour", NAP: "harbour", GOA: "harbour", BIO: "harbour", SDR: "harbour",
  TFS: "volcano", TFN: "volcano", ACE: "volcano", LPA: "volcano", FUE: "volcano", SPC: "volcano", FNC: "volcano", PDL: "volcano", CTA: "volcano", KEF: "volcano",
  RAK: "desert", AGA: "desert", RAI: "desert", HRG: "desert", SSH: "desert", DXB: "desert", TUN: "desert", NBE: "desert", DJE: "desert",
  JTR: "island", JMK: "island", HER: "island", CHQ: "island", RHO: "island", KGS: "island", CFU: "island", ZTH: "island", EFL: "island", SMI: "island", PVK: "island", MLA: "cliffs",
  LIS: "city", MAD: "city", ROM: "city", FCO: "city", CIA: "city", PRG: "city", BUD: "city", VIE: "city", KRK: "city", BER: "city", CDG: "city", ORY: "city", BCN: "city", ATH: "city", IST: "city",
  OSL: "forest", BGO: "harbour", ARN: "forest", HEL: "forest", RVN: "forest", TOS: "forest", INV: "forest", BLL: "windmill",
};
// Words in a place's name that suggest a look.
const BY_WORD: [RegExp, string][] = [
  [/alps|alpine|switzerland|austria|tyrol|dolomit|chamonix|savoie|ski/i, "alpine"],
  [/lake|lago|garda|como|annecy|bled|lakes/i, "lake"],
  [/greece|greek|cyclades|santorini|mykonos|crete|corfu|rhodes|kos\b|zante|cyprus/i, "island"],
  [/netherlands|holland|amsterdam|venice|bruges|canal/i, "canal"],
  [/tuscany|toscana|umbria|provence|chianti|florence|pisa|douro|rioja/i, "tuscany"],
  [/croatia|montenegro|istria|dalmatia|liguria|cinque|amalfi|basque|cornwall|norway/i, "harbour"],
  [/canary|canaries|tenerife|lanzarote|fuerteventura|gran canaria|madeira|azores|iceland|sicily|etna/i, "volcano"],
  [/morocco|marrakech|agadir|egypt|tunisia|dubai|jordan|desert|sahara/i, "desert"],
  [/sweden|finland|lapland|scotland|highland|black forest|bavaria|forest/i, "forest"],
  [/denmark|friesland|belgium|zeeland/i, "windmill"],
  [/malta|gozo|dorset|étretat|etretat|cliff|algarve|normandy/i, "cliffs"],
  [/camp|eurocamp|glamping|tent|caravan|holiday park|village/i, "tents"],
  [/vendée|vendee|brittany|bretagne|landes|charente|atlantic/i, "vendee"],
  [/paris|rome|prague|budapest|vienna|berlin|lisbon|madrid|krak|seville|city/i, "city"],
];
const COAST = ["vendee", "faro", "malaga", "girona", "rochelle", "pula", "harbour", "island", "cliffs", "plage"];

/** Scene for a destination: by its airport, then words in its name, else a coastal one. Varied per place. */
export function destinationScene(destination: string, iata?: string): string {
  const kind = (iata && BY_IATA[iata.toUpperCase()]) || BY_WORD.find(([re]) => re.test(destination))?.[1];
  return kind ? `${kind}:${destination}` : sceneFor(destination, COAST);
}

/** Scenes used for stays without a picture of their own. */
export const STAY_SCENES = ["plage", "pins", "dunes", "generic", "sables", "tents", "forest", "lake"];
