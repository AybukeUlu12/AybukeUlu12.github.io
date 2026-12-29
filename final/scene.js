// =============================================================
// scene.js — Liman meydanının çizimi (Port Lira, 5 Ocak gecesi)
// Fotoğraf yok: sahne SVG ile kodla çiziliyor, telif sorunu yok.
// Aynı sahne iki yerde kullanılıyor: masadaki kaynak fotoğraf ve
// gazetedeki kırpılmış fotoğraf (viewBox = kadraj).
// "One week later" için üç farklı hâli var: festival, paused, closed.
// =============================================================

// Sahne 800 x 450 birimlik bir koordinat sisteminde çiziliyor.
export const SCENE_W = 800;
export const SCENE_H = 450;

// Kadrajın ölçtüğü bölgeler. Her unsur sahnede bir dikdörtgen kaplıyor.
// tone: haberi hangi yöne ittiği (eksi = sıcak / kutlama, artı = alarm).
export const ZONES = [
  { id: "fireworks", x: 20,  y: 0,   w: 330, h: 240, tone: -2.0 },
  { id: "crowd",     x: 170, y: 190, w: 390, h: 250, tone: -1.0 },
  { id: "smoke",     x: 480, y: 60,  w: 320, h: 300, tone: 1.5 },
  { id: "police",    x: 620, y: 230, w: 180, h: 120, tone: 2.0 },
  { id: "barrier",   x: 570, y: 300, w: 160, h: 90,  tone: 1.5 },
];

// Aynı çizimi her seferinde aynı yapmak için basit, tekrarlanabilir rastgelelik.
function seeded(seed) {
  let s = seed;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}

function people(variant) {
  const r = seeded(7);
  const count = variant === "closed" ? 6 : variant === "paused" ? 26 : 70;
  let out = "";
  for (let i = 0; i < count; i += 1) {
    let x = r() * 820 - 10;
    const y = 345 + r() * 95;
    if (variant === "closed") x = 20 + r() * 200; // a few people far from the square
    const s = 0.75 + ((y - 345) / 95) * 0.7;
    const left = x < 330, right = x > 540;
    const night = variant === "night";
    const tilt = night && right ? (r() * 18 + 6) * (r() > 0.5 ? 1 : -1) : (r() - 0.5) * 6;
    let arms = "";
    if ((night && left && r() > 0.35) || (variant === "festival" && r() > 0.5)) {
      arms = `<line x1="-6" y1="-24" x2="-12" y2="-48" stroke="#05060c" stroke-width="5" stroke-linecap="round"/><rect x="-16" y="-58" width="7" height="11" rx="1.5" fill="#cfe3ff"/>`;
    }
    out += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)}) rotate(${tilt.toFixed(1)})"><rect x="-11" y="-30" width="22" height="46" rx="10" fill="#05060c"/><circle cx="0" cy="-40" r="10" fill="#05060c"/>${arms}</g>`;
  }
  return out;
}

function fireworks(list) {
  let out = "";
  list.forEach(([cx, cy, c, R]) => {
    for (let k = 0; k < 28; k += 1) {
      const a = (k / 28) * Math.PI * 2, r1 = R * 0.25, r2 = R * (0.85 + (k % 3) * 0.07);
      out += `<line x1="${(cx + Math.cos(a) * r1).toFixed(1)}" y1="${(cy + Math.sin(a) * r1).toFixed(1)}" x2="${(cx + Math.cos(a) * r2).toFixed(1)}" y2="${(cy + Math.sin(a) * r2).toFixed(1)}" stroke="${c}" stroke-width="1.6" stroke-linecap="round" opacity="0.9"/><circle cx="${(cx + Math.cos(a) * r2 * 1.06).toFixed(1)}" cy="${(cy + Math.sin(a) * r2 * 1.06).toFixed(1)}" r="1.8" fill="${c}"/>`;
    }
  });
  return out;
}

function smoke(amount) {
  const r = seeded(3);
  let out = "";
  for (let k = 0; k < amount; k += 1) {
    const x = 500 + r() * 320, y = 90 + r() * 250, rx = 40 + r() * 70;
    out += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${rx.toFixed(0)}" ry="${(rx * 0.6).toFixed(0)}" fill="#9a9fae" opacity="${(0.12 + r() * 0.22).toFixed(2)}"/>`;
  }
  return out;
}

function stringLights(colors) {
  let out = `<path d="M250 215 Q415 290 580 215" fill="none" stroke="#3a3346" stroke-width="1.5"/>`;
  for (let k = 0; k <= 18; k += 1) {
    const t = k / 18, x = 250 + t * 330, y = 215 + Math.sin(t * Math.PI) * 38, c = colors[k % colors.length];
    out += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="3.4" fill="${c}"/><circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="9" fill="${c}" opacity="0.18"/>`;
  }
  return out;
}

function city() {
  const r = seeded(11);
  let out = "";
  for (let x = 0; x < 800; x += 26 + r() * 20) {
    const h = 40 + r() * 70;
    out += `<rect x="${x.toFixed(0)}" y="${(318 - h).toFixed(0)}" width="${(22 + r() * 16).toFixed(0)}" height="${h.toFixed(0)}" fill="#0b1126"/>`;
    for (let w = 0; w < 4; w += 1) if (r() > 0.55) out += `<rect x="${(x + 4 + r() * 14).toFixed(0)}" y="${(318 - h + 8 + r() * (h - 16)).toFixed(0)}" width="3" height="4" fill="#ffcf7a" opacity="0.8"/>`;
  }
  return out;
}

const barrier = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect width="110" height="14" fill="#f3f0ea"/><rect x="10" width="14" height="14" fill="#c8312a"/><rect x="44" width="14" height="14" fill="#c8312a"/><rect x="78" width="14" height="14" fill="#c8312a"/><rect x="8" y="14" width="5" height="22" fill="#2a2a33"/><rect x="96" y="14" width="5" height="22" fill="#2a2a33"/></g>`;

function sign(x, y, w, text, bg, ink) {
  return `<g transform="translate(${x} ${y})"><rect x="${w / 2 - 3}" y="40" width="6" height="70" fill="#2a2a33"/><rect width="${w}" height="44" rx="4" fill="${bg}"/><text x="${w / 2}" y="28" text-anchor="middle" font-family="Libre Franklin, Arial, sans-serif" font-weight="800" font-size="15" letter-spacing="1.5" fill="${ink}">${text}</text></g>`;
}

// id: aynı sayfada birden fazla SVG olunca gradyan adları karışmasın diye.
// vb: viewBox, yani kadraj. variant: "night" | "festival" | "paused" | "closed".
export function drawScene(id, vb = `0 0 ${SCENE_W} ${SCENE_H}`, variant = "night") {
  const night = variant === "night";
  const fw = night
    ? fireworks([[110, 95, "#f6c453", 62], [235, 60, "#ff7aa8", 48], [175, 175, "#ffd9a0", 40], [300, 125, "#9fd7ff", 34]])
    : variant === "festival" ? fireworks([[150, 80, "#ffd9a0", 30], [620, 70, "#ff7aa8", 26]]) : "";
  const lights = variant === "closed" ? "" : stringLights(variant === "festival" ? ["#ff7aa8", "#ffd27a", "#9fd7ff", "#b6f0a0"] : ["#ffd27a"]);
  const police = night || variant === "closed"
    ? `<circle cx="700" cy="300" r="${night ? 120 : 80}" fill="url(#${id}blue)"/><circle cx="770" cy="292" r="${night ? 95 : 60}" fill="url(#${id}red)"/><rect x="660" y="296" width="120" height="30" rx="8" fill="#0a0c16"/><rect x="690" y="286" width="12" height="9" fill="#5b8cff"/><rect x="740" y="286" width="12" height="9" fill="#ff5050"/>`
    : "";
  let props = "";
  if (night) props = barrier(600, 352, -24);
  if (variant === "festival") props = `<g><rect x="330" y="300" width="170" height="40" fill="#2b2140"/><rect x="330" y="296" width="170" height="6" fill="#ff7aa8"/></g>` + sign(440, 230, 300, "HARBOUR NIGHTS · EXTENDED", "#ffd27a", "#16130f");
  if (variant === "paused") props = barrier(560, 352, 0) + sign(470, 236, 250, "FIREWORKS PAUSED", "#f3f0ea", "#16130f");
  if (variant === "closed") props = [120, 250, 380, 510, 640].map(x => barrier(x, 352, 0)).join("")
    + `<line x1="0" y1="330" x2="800" y2="300" stroke="#f2c230" stroke-width="10"/><line x1="0" y1="330" x2="800" y2="300" stroke="#16130f" stroke-width="10" stroke-dasharray="18 18"/>`
    + sign(300, 218, 300, "SQUARE CLOSED AFTER 22:00", "#c8312a", "#ffffff");

  return `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="${id}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1630"/><stop offset="1" stop-color="#2a2f55"/></linearGradient>
    <radialGradient id="${id}blue"><stop offset="0" stop-color="#4f7dff" stop-opacity="0.9"/><stop offset="1" stop-color="#4f7dff" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}red"><stop offset="0" stop-color="#ff4040" stop-opacity="0.85"/><stop offset="1" stop-color="#ff4040" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}warm"><stop offset="0" stop-color="#ffb347" stop-opacity="0.45"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="800" height="450" fill="url(#${id}sky)"/>
  ${fw}
  ${night || variant === "festival" ? `<circle cx="200" cy="120" r="170" fill="url(#${id}warm)"/>` : ""}
  ${city()}
  <rect y="318" width="800" height="16" fill="#1a1f36"/>
  <rect y="334" width="800" height="120" fill="#0a1328"/>
  ${lights}
  ${police}
  ${night ? smoke(26) : ""}
  ${props}
  ${people(variant)}
</svg>`;
}
