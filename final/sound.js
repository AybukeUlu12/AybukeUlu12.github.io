// =============================================================
// sound.js — Meydanın sesleri (gerçek kayıtlar, sound/ klasöründe)
// Kadrajda ne varsa o duyulur: liman ve dalgalar, kalabalığın sohbeti, sahnedeki bando,
// havai fişekler, dumanın içindeki çığlıklar, uzaktan bir siren.
// Ses hiçbir zaman tek bilgi kanalı değil: her şey yazıyla da görünüyor.
// Tarayıcılar sesin bir tıklama/tuşla başlamasını ister; ses düğmesiyle açılır.
// Kaynaklar ve lisanslar: README.md → Credits.
// =============================================================

const SOUND = {
  MASTER: 1.0,       // genel ses
  FADE: 0.5,         // katmanlar arası geçiş süresi (saniye)
  // Döngü katmanları: dosya ve en yüksek ses düzeyi
  LOOPS: {
    harbour: { file: "sound/harbour.mp3", max: 0.55 },  // liman, halatlar, dalgalar
    crowd:   { file: "sound/crowd.mp3",   max: 0.75 },  // kalabalığın sohbeti
    band:    { file: "sound/band.mp3",    max: 0.6 },   // sahnedeki bando (El Capitan, kamu malı)
    siren:   { file: "sound/siren.mp3",   max: 0.35 },  // uzaktan iki tonlu siren
  },
  BOOMS: ["sound/boom0.mp3", "sound/boom1.mp3", "sound/boom2.mp3"], // havai fişek patlamaları
  SCREAMS: "sound/screams.mp3",                                    // sevinç mi korku mu belli olmayan çığlıklar
  // Sadece ses için kullanılan bölgeler (fotoğraf koordinatları, 1536×864)
  STAGE: { x: 600, y: 300, w: 360, h: 180 },  // ışıkların altındaki sahne
  WATER: { x: 0, y: 340, w: 600, h: 230 },    // liman suyu ve tekneler
};

let ctx = null, master = null, on = true, loading = null, notify = () => {}, unlocked = false, loaded = false;
const buffers = {}, gains = {};
let fireworksLevel = 0, screamLevel = 0, fwTimer = null, scTimer = null;

// Bir kutunun kadrajla örtüşme oranı (kutunun ne kadarı kadrajda)
function seen(box, crop) {
  if (!crop) return 0;
  const w = Math.max(0, Math.min(box.x + box.w, crop.x + crop.w) - Math.max(box.x, crop.x));
  const h = Math.max(0, Math.min(box.y + box.h, crop.y + crop.h) - Math.max(box.y, crop.y));
  return (w * h) / (box.w * box.h);
}

async function load(url) {
  const res = await fetch(url);
  return ctx.decodeAudioData(await res.arrayBuffer());
}

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain(); master.gain.value = on ? SOUND.MASTER : 0; master.connect(ctx.destination);
  const jobs = Object.entries(SOUND.LOOPS).map(async ([id, l]) => {
    buffers[id] = await load(l.file);
    const g = ctx.createGain(); g.gain.value = 0; g.connect(master); gains[id] = g;
    const src = ctx.createBufferSource(); src.buffer = buffers[id]; src.loop = true;
    src.connect(g); src.start(0, Math.random() * buffers[id].duration); // her açılışta farklı yerden başlar
  });
  jobs.push(Promise.all(SOUND.BOOMS.map(load)).then(b => { buffers.booms = b; }));
  jobs.push(load(SOUND.SCREAMS).then(b => { buffers.screams = b; }));
  loading = Promise.all(jobs)
    .then(() => { loaded = true; if (lastMix) apply(); else idle(); report(); })
    .catch(() => { notify("error"); /* ses yüklenemezse iş sessiz devam eder */ });
  notify("loading");
  scheduleFireworks(); scheduleScreams();
}

function play(buffer, volume, rate = 1) {
  if (!ctx || !on || !buffer) return;
  const src = ctx.createBufferSource(); src.buffer = buffer; src.playbackRate.value = rate;
  const g = ctx.createGain(); g.gain.value = volume; src.connect(g).connect(master); src.start();
}

// Patlamanın ardından gelen çıtırtı: çok kısa, seyrek tıkırtılar (uğultu değil)
function crackle(volume) {
  const t0 = ctx.currentTime + 0.25, n = 26 + Math.floor(Math.random() * 20);
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.012), ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  for (let i = 0; i < n; i += 1) {
    const src = ctx.createBufferSource(); src.buffer = buf; src.playbackRate.value = 0.6 + Math.random() * 1.2;
    const f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 2500;
    const g = ctx.createGain(); g.gain.value = volume * (0.2 + Math.random() * 0.5);
    src.connect(f).connect(g).connect(master); src.start(t0 + Math.random() * 1.4);
  }
}

// Havai fişek: kadrajda ne kadar havai fişek varsa o kadar sık ve yakın. Hiç yoksa ara sıra uzaktan.
function scheduleFireworks() {
  clearTimeout(fwTimer);
  const lvl = fireworksLevel;
  const wait = lvl > 0.05 ? 2600 / (0.5 + lvl * 2.5) + Math.random() * 1200 : 6000 + Math.random() * 5000;
  fwTimer = setTimeout(() => {
    if (buffers.booms) {
      const near = Math.max(0.08, lvl);
      play(buffers.booms[Math.floor(Math.random() * buffers.booms.length)], 0.9 * near, 0.85 + Math.random() * 0.3);
      if (near > 0.2) crackle(0.35 * near);
    }
    scheduleFireworks();
  }, wait);
}

// Çığlıklar: duman ve kaçışanlar kadrajdaysa. Kalabalığın içinde mi, dumanın içinde mi belli değil.
function scheduleScreams() {
  clearTimeout(scTimer);
  scTimer = setTimeout(() => {
    if (screamLevel > 0.1) play(buffers.screams, 0.55 * screamLevel, 0.9 + Math.random() * 0.2);
    scheduleScreams();
  }, 3500 + Math.random() * 4500);
}

function set(id, value) {
  const g = id === "master" ? master : gains[id];
  if (!ctx || !g) return;
  g.gain.cancelScheduledValues(ctx.currentTime);
  g.gain.setTargetAtTime(value, ctx.currentTime, SOUND.FADE / 3);
}

// Durumu düğmeye bildirir: tarayıcı sesi kilitlediyse "blocked"
function report() {
  if (!ctx) return;
  notify(ctx.state !== "running" ? "blocked" : loaded ? "ready" : "loading");
}

let lastMix = null;
// Kadraj yokken: meydan uzaktan duyulur (liman, kalabalık ve bando hafifçe)
function idle() {
  set("harbour", SOUND.LOOPS.harbour.max * 0.6);
  set("crowd", SOUND.LOOPS.crowd.max * 0.5);
  set("band", SOUND.LOOPS.band.max * 0.3);
  set("siren", 0);
}
function apply() {
  if (!lastMix) return;
  const { parts, wide, crop } = lastMix;
  const s = id => (parts.find(p => p.id === id) || { share: 0 }).share * (wide ? 0.7 : 1);
  fireworksLevel = Math.min(1, s("fireworks") * 2.2);
  screamLevel = Math.min(1, s("smoke") * 1.5 + s("running") * 2);
  set("harbour", SOUND.LOOPS.harbour.max * (0.35 + 0.65 * Math.min(1, seen(SOUND.WATER, crop) * 1.5)));
  set("crowd", SOUND.LOOPS.crowd.max * Math.min(1, 0.15 + s("crowd") * 1.6));
  set("band", SOUND.LOOPS.band.max * Math.min(1, 0.06 + seen(SOUND.STAGE, crop) * 1.3));
  set("siren", SOUND.LOOPS.siren.max * Math.min(1, s("police") * 4 + s("smoke") * 0.6));
}

export const sound = {
  // Her kullanıcı hareketinde çağrılır: sesi hazırlar ve tarayıcının kilidini açar.
  // Safari sesi ancak bir tıklama/tuş içinde başlatır; bu yüzden her tıklamada yeniden denenir.
  start() {
    if (!ctx) build();
    if (ctx.state !== "running") ctx.resume().then(report, report);
    if (!unlocked) { // Safari için: kullanıcı hareketi içinde çok kısa sessiz bir ses çal
      const b = ctx.createBuffer(1, 1, 22050), src = ctx.createBufferSource();
      src.buffer = b; src.connect(ctx.destination); src.start(0); unlocked = true;
    }
    report();
  },
  // Anında duyulan bir deneme sesi (ses açıldığında): bir havai fişek
  test() {
    const go = () => buffers.booms && play(buffers.booms[0], 0.6);
    if (loading) loading.then(go); else go();
  },
  // Kadrajdaki unsurlara göre karışımı ayarlar. parts: {id, share} listesi, crop: kadraj.
  mix(parts, wide, crop) {
    lastMix = { parts, wide, crop };
    if (!ctx) return;
    if (loading) loading.then(apply); else apply();
  },
  // Gazete basılırken meydan susar, sadece liman kalır
  print() {
    if (!ctx) return;
    ["crowd", "band", "siren"].forEach(id => set(id, 0));
    set("harbour", SOUND.LOOPS.harbour.max * 0.3);
    fireworksLevel = 0; screamLevel = 0; lastMix = null;
  },
  toggle() {
    on = !on;
    if (!ctx && on) build();
    if (ctx && ctx.state === "suspended") ctx.resume();
    set("master", on ? SOUND.MASTER : 0);
    if (on && !lastMix) idle();
    return on;
  },
  get on() { return on; },
  // Test için: çıkan sesin o anki gücü (0 = sessiz)
  meter() {
    if (!ctx) return 0;
    if (!this._an) { this._an = ctx.createAnalyser(); master.connect(this._an); }
    const d = new Float32Array(this._an.fftSize); this._an.getFloatTimeDomainData(d);
    return Math.round(Math.sqrt(d.reduce((a, v) => a + v * v, 0) / d.length) * 1000) / 1000;
  },
  // Ses durumunu bildirir: "loading", "ready" ya da "error" (düğmenin yazısı için)
  onStatus(fn) { notify = fn; },
  // Test ve sunum için: katmanların o anki ses düzeyleri
  levels() { return Object.fromEntries(Object.entries(gains).map(([k, g]) => [k, Math.round(g.gain.value * 100) / 100])); },
};
