// =============================================================
// sound.js — Meydanın sesleri (gerçek kayıtlar, sound/ klasöründe)
// Kadrajda ne varsa o duyulur: liman ve dalgalar, kalabalığın sohbeti, sahnedeki bando,
// havai fişekler, dumanın içindeki çığlıklar, uzaktan bir siren.
// Ses hiçbir zaman tek bilgi kanalı değil: her şey yazıyla da görünüyor.
//
// Neden <audio> öğeleri? Safari, Web Audio'yu sıkı kurallarla kilitliyor. Sıradan <audio>
// öğeleri ise bir tıklamanın içinde bir kez çalınınca açılıyor ve sonra serbestçe çalabiliyor.
// Bu yüzden ilk tıklamada bütün sesler bir kez "uyandırılıyor".
// Kaynaklar ve lisanslar: README.md → Credits.
// =============================================================

const SOUND = {
  STEP: 0.3,         // her 50 ms'de ses düzeyinin hedefe yaklaşma oranı: yaklaşık 0,3 sn'de geçiş biter
  LOOPS: {           // sürekli çalan katmanlar: dosya ve en yüksek ses düzeyi (0–1)
    harbour: { file: "sound/harbour.mp3", max: 0.55 },  // liman, halatlar, dalgalar
    crowd:   { file: "sound/crowd.mp3",   max: 0.8 },   // kalabalığın sohbeti
    band:    { file: "sound/band.mp3",    max: 0.65 },  // sahnedeki bando (El Capitan, kamu malı)
    siren:   { file: "sound/siren.mp3",   max: 0.75 },  // uzaktan iki tonlu siren
  },
  BOOMS: ["sound/boom0.mp3", "sound/boom1.mp3", "sound/boom2.mp3"], // havai fişek patlamaları
  SCREAMS: ["sound/screams.mp3", "sound/screams.mp3"],             // sevinç mi korku mu belli olmayan çığlıklar
  // Sadece ses için kullanılan bölgeler (fotoğraf koordinatları, 1536×864)
  STAGE: { x: 600, y: 300, w: 360, h: 180 },  // ışıkların altındaki sahne
  WATER: { x: 0, y: 340, w: 600, h: 230 },    // liman suyu ve tekneler
};

let on = true, started = false, notify = () => {}, state = "waiting";
const loops = {}, target = {}, now = {};
let booms = [], screams = [], fireworksLevel = 0, screamLevel = 0, fwTimer = null, scTimer = null, fader = null;
let volumeWorks = true; // iPhone'da ses düzeyi değiştirilemez: o zaman tek katman çalar

// Bir kutunun kadrajla örtüşme oranı (kutunun ne kadarı kadrajda)
function seen(box, crop) {
  if (!crop) return 0;
  const w = Math.max(0, Math.min(box.x + box.w, crop.x + crop.w) - Math.max(box.x, crop.x));
  const h = Math.max(0, Math.min(box.y + box.h, crop.y + crop.h) - Math.max(box.y, crop.y));
  return (w * h) / (box.w * box.h);
}

function audio(file, loop) {
  const a = new Audio(file);
  a.loop = loop; a.preload = "auto"; a.volume = 0;
  return a;
}

function setStatus(st) { state = st; notify(st); }

// İlk tıklamada: bütün sesleri tıklamanın içinde bir kez çal (Safari'nin kilidini açar)
function wakeAll() {
  const tries = [];
  Object.entries(SOUND.LOOPS).forEach(([id, l]) => {
    if (!loops[id]) { loops[id] = audio(l.file, true); target[id] = 0; now[id] = 0; }
    const a = loops[id];
    if (a.paused) tries.push(a.play().then(() => { if (!a.currentTime) a.currentTime = Math.random() * 20; }));
  });
  // Tek seferlik sesler: sessizce çal ve hemen durdur; artık zamanlayıcıyla da çalabilirler
  if (!booms.length) booms = SOUND.BOOMS.map(f => audio(f, false));
  if (!screams.length) screams = SOUND.SCREAMS.map(f => audio(f, false));
  [...booms, ...screams].forEach(a => {
    if (a.dataset.awake) return;
    tries.push(a.play().then(() => { a.pause(); a.currentTime = 0; a.dataset.awake = "1"; }));
  });
  // iPhone kontrolü: ses düzeyi gerçekten değişiyor mu?
  const probe = loops.harbour; probe.volume = 0.5; volumeWorks = Math.abs(probe.volume - 0.5) < 0.01; probe.volume = now.harbour;
  setStatus("loading");
  Promise.all(tries)
    .then(() => { started = true; setStatus("ready"); if (!lastMix) idle(); else apply(); })
    .catch(() => setStatus("blocked")); // tarayıcı izin vermedi: düğme "Click here for sound" der
}

// Ses düzeylerini yumuşakça hedefe yaklaştır
function fade() {
  Object.keys(loops).forEach(id => {
    const goal = on ? target[id] : 0;
    now[id] += (goal - now[id]) * SOUND.STEP;
    if (Math.abs(goal - now[id]) < 0.003) now[id] = goal;
    const a = loops[id];
    if (volumeWorks) a.volume = Math.max(0, Math.min(1, now[id]));
  });
  if (!volumeWorks) { // iPhone: sadece en yüksek katmanı çal
    const best = Object.keys(loops).reduce((b, id) => (now[id] > (now[b] || 0) ? id : b), "harbour");
    Object.entries(loops).forEach(([id, a]) => { if (id === best && on && now[id] > 0.05) { if (a.paused) a.play().catch(() => {}); } else if (!a.paused) a.pause(); });
  }
}

function playOne(pool, volume) {
  if (!on || !started) return;
  const a = pool.find(x => x.paused || x.ended) || pool[0];
  a.currentTime = 0; a.volume = Math.max(0, Math.min(1, volume));
  a.play().catch(() => {});
}

// Havai fişek: kadrajda ne kadar havai fişek varsa o kadar sık ve yakın. Hiç yoksa ara sıra uzaktan.
function scheduleFireworks() {
  clearTimeout(fwTimer);
  const lvl = fireworksLevel;
  const wait = lvl > 0.05 ? 2600 / (0.5 + lvl * 2.5) + Math.random() * 1200 : 6000 + Math.random() * 5000;
  fwTimer = setTimeout(() => { playOne(booms, 0.9 * Math.max(0.12, lvl)); scheduleFireworks(); }, wait);
}

// Çığlıklar: duman ve kaçışanlar kadrajdaysa
function scheduleScreams() {
  clearTimeout(scTimer);
  scTimer = setTimeout(() => {
    if (screamLevel > 0.1) playOne(screams, Math.min(1, 0.95 * screamLevel + 0.15));
    scheduleScreams();
  }, screamLevel > 0.3 ? 1600 + Math.random() * 1600 : 3500 + Math.random() * 4500); // koşuşanlar kadrajdaysa daha sık
}

let lastMix = null;
// Kadraj yokken: meydan uzaktan duyulur (liman, kalabalık ve bando hafifçe)
function idle() {
  target.harbour = SOUND.LOOPS.harbour.max * 0.6;
  target.crowd = SOUND.LOOPS.crowd.max * 0.5;
  target.band = SOUND.LOOPS.band.max * 0.3;
  target.siren = 0;
}
// PREMISE · RECIPROCITY: ses de kadraja cevap verir: kadrajda ne varsa o duyulur.
function apply() {
  if (!lastMix) return;
  const { parts, wide, crop } = lastMix;
  const s = id => (parts.find(p => p.id === id) || { share: 0 }).share * (wide ? 0.7 : 1);
  const fwBefore = fireworksLevel, scBefore = screamLevel;
  fireworksLevel = Math.min(1, s("fireworks") * 2.2);
  screamLevel = Math.min(1, s("smoke") * 1.5 + s("running") * 2);
  // Kadraj yeni geldiyse beklemeden çal: havai fişeğe dönünce patlama, dumana dönünce çığlık hemen gelir
  if (started && fireworksLevel > 0.2 && fwBefore <= 0.2) { clearTimeout(fwTimer); fwTimer = setTimeout(() => { playOne(booms, 0.9 * fireworksLevel); scheduleFireworks(); }, 200); }
  if (started && screamLevel > 0.2 && scBefore <= 0.2) { clearTimeout(scTimer); scTimer = setTimeout(() => { playOne(screams, 0.7 * screamLevel); scheduleScreams(); }, 300); }
  target.harbour = SOUND.LOOPS.harbour.max * (0.35 + 0.65 * Math.min(1, seen(SOUND.WATER, crop) * 1.5));
  const alarm = Math.min(1, s("police") * 5 + s("smoke") * 0.8); // polis ve duman ne kadar kadrajda
  // Kadrajın odağındaki ses öne çıksın: siren yükselirken müzik ve kalabalık geri çekilir
  target.crowd = SOUND.LOOPS.crowd.max * Math.min(1, 0.2 + s("crowd") * 2) * (1 - 0.4 * alarm);
  const stage = seen(SOUND.STAGE, crop);
  // Sahne kadrajda değilse müzik uzaklaşır, insanların sesi öne çıkar
  target.band = SOUND.LOOPS.band.max * Math.min(1, 0.06 + stage * 1.3) * (1 - 0.6 * alarm) * (stage < 0.2 ? 0.5 : 1);
  target.siren = SOUND.LOOPS.siren.max * alarm;
}

export const sound = {
  // Her kullanıcı hareketinde çağrılır (tıklama, dokunma, tuş). Sesler bir kez uyandırılır.
  start() {
    if (!on) return;
    if (!fader) { fader = setInterval(fade, 50); scheduleFireworks(); scheduleScreams(); }
    if (!started && state !== "loading") wakeAll();
  },
  // Anında duyulan bir deneme sesi: bir havai fişek
  test() { setTimeout(() => playOne(booms, 0.7), started ? 0 : 400); },
  // Kadrajdaki unsurlara göre karışımı ayarlar. parts: {id, share} listesi, crop: kadraj.
  mix(parts, wide, crop) { lastMix = { parts, wide, crop }; apply(); },
  // Gazete basılırken meydan susar, sadece liman kalır
  print() {
    target.crowd = 0; target.band = 0; target.siren = 0;
    target.harbour = SOUND.LOOPS.harbour.max * 0.3;
    fireworksLevel = 0; screamLevel = 0; lastMix = null;
  },
  toggle() {
    on = !on;
    if (on) { if (!lastMix) idle(); this.start(); }
    else [...booms, ...screams].forEach(a => a.pause());
    return on;
  },
  get on() { return on; },
  // Test ve sunum için: katmanların o anki ses düzeyleri ve toplam çıkış (yaklaşık)
  levels() { return Object.fromEntries(Object.keys(loops).map(k => [k, Math.round(now[k] * 100) / 100])); },
  meter() { return Math.round(Object.entries(loops).reduce((t, [k, a]) => t + (a.paused ? 0 : now[k]), 0) * 100) / 100; },
  // Ses durumunu bildirir: "loading", "ready", "blocked" (düğmenin yazısı için)
  onStatus(fn) { notify = fn; },
};
