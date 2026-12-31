// =============================================================
// photo.js — Liman meydanının fotoğrafı (Port Lira, 5 Ocak gecesi, 23:39)
// Fotoğraf yapay zekâyla üretildi (Figma AI). Hayali bir şehir ve hayali insanlar.
// Kadraj bu fotoğrafın üstünde kayar. ZONES: fotoğrafta her unsurun kapladığı alan
// (piksel olarak). Kadraj bu alanlarla ne kadar örtüşürse haber o yöne kayar.
// =============================================================

export const SCENE_W = 1536;
export const SCENE_H = 864;

// Hangi fotoğraf kullanılıyor (iki aday var: 1 ve 2).
export const PHOTO = 3;

// tone: haberi hangi yöne ittiği (eksi = sıcak / kutlama, artı = alarm)
const ZONES_BY_PHOTO = { // 1 = first candidate (not chosen), 2 = chosen illustration, 3 = the same scene as a realistic photo (ChatGPT); all kept in process/
  1: [
    { id: "fireworks", x: 20,   y: 0,   w: 450,  h: 370, tone: -2.0 },
    { id: "crowd",     x: 0,    y: 330, w: 1080, h: 534, tone: -1.0 },
    { id: "smoke",     x: 1040, y: 0,   w: 496,  h: 640, tone: 1.5 },
    { id: "police",    x: 1300, y: 400, w: 236,  h: 180, tone: 2.0 },
    { id: "barrier",   x: 1030, y: 620, w: 300,  h: 160, tone: 1.5 },
  ],
  2: [
    { id: "fireworks", x: 20,   y: 0,   w: 460,  h: 360, tone: -2.0 },
    { id: "crowd",     x: 0,    y: 360, w: 1040, h: 504, tone: -1.0 },
    { id: "smoke",     x: 1040, y: 0,   w: 496,  h: 560, tone: 1.5 },
    { id: "police",    x: 1220, y: 300, w: 240,  h: 220, tone: 2.0 },
    { id: "barrier",   x: 1060, y: 580, w: 220,  h: 130, tone: 1.5 },
    { id: "running",   x: 1180, y: 470, w: 356,  h: 394, tone: 1.2 },
  ],
};
ZONES_BY_PHOTO[3] = ZONES_BY_PHOTO[2]; // same composition, so the same zones
export const ZONES = ZONES_BY_PHOTO[PHOTO];
export const PHOTO_SRC = `img/harbour-${PHOTO}.jpg`;

// vb: viewBox = kadraj. Aynı fotoğraf, sadece görünen kısmı değişir.
export function drawPhoto(vb = `0 0 ${SCENE_W} ${SCENE_H}`, alt = "") {
  return `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" ${alt ? `role="img" aria-label="${alt}"` : 'aria-hidden="true"'}>
    <image href="${PHOTO_SRC}" x="0" y="0" width="${SCENE_W}" height="${SCENE_H}" preserveAspectRatio="none"/>
  </svg>`;
}
