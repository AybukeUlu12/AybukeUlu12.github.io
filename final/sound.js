// =============================================================
// sound.js — Meydanın sesleri (Web Audio ile kodla üretiliyor, ses dosyası yok)
// Kadrajda ne varsa o duyulur: havai fişekler, kalabalık ve müzik, duman uğultusu,
// siren. Ses hiçbir zaman tek bilgi kanalı değil: her şey yazıyla da görünüyor.
// Tarayıcılar sesin bir tıklama/tuşla başlamasını ister, bu yüzden ilk etkileşimde açılır.
// =============================================================

const SOUND = {
  MASTER: 0.55,      // genel ses
  HARBOUR: 0.12,     // her zaman duyulan liman ve dalga sesi
  CROWD: 0.5,        // kalabalık uğultusu (kadrajdaki kalabalık oranıyla çarpılır)
  BAND: 0.16,        // ışıkların altındaki müzik
  FIREWORKS: 1.0,    // patlamaların sıklığı ve gücü
  SMOKE: 0.35,       // dumanın alçak uğultusu
  SIREN: 0.09,       // polis sireni
  FADE: 0.6,         // sesler arası geçiş süresi (saniye)
};

let ctx = null, master = null, layers = null, on = true, popTimer = null, fireworksLevel = 0;

function noiseBuffer(c, seconds, brown = false) {
  const buf = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate), d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i += 1) {
    const white = Math.random() * 2 - 1;
    if (brown) { last = (last + 0.02 * white) / 1.02; d[i] = last * 3.5; } else d[i] = white;
  }
  return buf;
}
function loopNoise(c, brown) {
  const src = c.createBufferSource(); src.buffer = noiseBuffer(c, 4, brown); src.loop = true; src.start(); return src;
}
function gainNode(c, value, dest) { const g = c.createGain(); g.gain.value = value; g.connect(dest); return g; }

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = gainNode(ctx, on ? SOUND.MASTER : 0, ctx.destination);

  // Liman: kahverengi gürültü + yavaşça kabaran dalgalar
  const harbour = gainNode(ctx, SOUND.HARBOUR, master);
  const sea = loopNoise(ctx, true), seaFilter = ctx.createBiquadFilter();
  seaFilter.type = "lowpass"; seaFilter.frequency.value = 500;
  const swell = ctx.createGain(); swell.gain.value = 0.6;
  const lfo = ctx.createOscillator(), lfoGain = ctx.createGain(); lfo.frequency.value = 0.12; lfoGain.gain.value = 0.4;
  lfo.connect(lfoGain).connect(swell.gain); lfo.start();
  sea.connect(seaFilter).connect(swell).connect(harbour);

  // Kalabalık: konuşma bandında titreşen gürültü
  const crowd = gainNode(ctx, 0, master);
  const babble = loopNoise(ctx, false), bp = ctx.createBiquadFilter();
  bp.type = "bandpass"; bp.frequency.value = 700; bp.Q.value = 0.8;
  const flutter = ctx.createGain(); flutter.gain.value = 0.5;
  const fl = ctx.createOscillator(), flg = ctx.createGain(); fl.frequency.value = 3.1; flg.gain.value = 0.25; fl.connect(flg).connect(flutter.gain); fl.start();
  babble.connect(bp).connect(flutter).connect(crowd);

  // Müzik: ışıkların altındaki grubun yumuşak akorları
  const band = gainNode(ctx, 0, master);
  [196, 247, 294, 392].forEach((f, i) => {
    const o = ctx.createOscillator(); o.type = "triangle"; o.frequency.value = f;
    const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 4 + i * 0.3; vg.gain.value = 1.5; vib.connect(vg).connect(o.frequency); vib.start();
    const og = gainNode(ctx, 0.25, band); o.connect(og); o.start();
  });

  // Duman: alçak uğultu
  const smoke = gainNode(ctx, 0, master);
  const rumble = loopNoise(ctx, true), lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 160;
  rumble.connect(lp).connect(smoke);

  // Siren: iki tonlu, uzaktan geliyormuş gibi süzülmüş
  const siren = gainNode(ctx, 0, master);
  const so = ctx.createOscillator(); so.type = "sawtooth"; so.frequency.value = 700;
  const sf = ctx.createBiquadFilter(); sf.type = "lowpass"; sf.frequency.value = 1400;
  const step = ctx.createOscillator(); step.type = "square"; step.frequency.value = 0.8;
  const stepGain = ctx.createGain(); stepGain.gain.value = 110; step.connect(stepGain).connect(so.frequency); step.start();
  so.connect(sf).connect(siren); so.start();

  layers = { crowd, band, smoke, siren };
  scheduleFireworks();
}

// Havai fişek: kısa bir patlama ve çıtırtı. Kadrajda ne kadar havai fişek varsa o kadar sık.
function pop() {
  if (!ctx || !on || fireworksLevel < 0.02) return;
  const t = ctx.currentTime, src = ctx.createBufferSource(); src.buffer = noiseBuffer(ctx, 1.2, false);
  const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(120, t + 0.9);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9 * fireworksLevel * SOUND.FIREWORKS, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
  src.connect(f).connect(g).connect(master); src.start(t); src.stop(t + 1.2);
}
function scheduleFireworks() {
  clearTimeout(popTimer);
  const wait = fireworksLevel > 0.02 ? 1800 / (0.4 + fireworksLevel * 3) + Math.random() * 900 : 1200;
  popTimer = setTimeout(() => { pop(); scheduleFireworks(); }, wait);
}

function set(node, value) {
  if (!ctx) return;
  node.gain.cancelScheduledValues(ctx.currentTime);
  node.gain.setTargetAtTime(value, ctx.currentTime, SOUND.FADE / 3);
}

export const sound = {
  // İlk etkileşimde sesi başlatır (tarayıcı kuralı)
  start() {
    if (!ctx) build();
    if (ctx.state === "suspended") ctx.resume();
  },
  // Kadrajdaki unsurlara göre karışımı ayarlar. parts: {id, share} listesi.
  mix(parts, wide) {
    if (!ctx) return;
    const s = id => (parts.find(p => p.id === id) || { share: 0 }).share * (wide ? 0.7 : 1);
    fireworksLevel = Math.min(1, s("fireworks") * 2);
    set(layers.crowd, SOUND.CROWD * Math.min(1, s("crowd") + 0.15));
    set(layers.band, SOUND.BAND * Math.min(1, s("crowd") * 1.6));
    set(layers.smoke, SOUND.SMOKE * Math.min(1, s("smoke") * 1.4));
    set(layers.siren, SOUND.SIREN * Math.min(1, (s("police") * 3 + s("smoke") * 0.5)));
  },
  // Baskı makinesi: gazete basılırken birkaç mekanik vuruş
  print() {
    if (!ctx || !on) return;
    ["crowd", "band", "smoke", "siren"].forEach(n => set(layers[n], 0));
    fireworksLevel = 0;
    for (let i = 0; i < 6; i += 1) {
      const t = ctx.currentTime + 0.1 + i * 0.22, src = ctx.createBufferSource(); src.buffer = noiseBuffer(ctx, 0.12, false);
      const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 900; f.Q.value = 2;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
      src.connect(f).connect(g).connect(master); src.start(t); src.stop(t + 0.12);
    }
  },
  toggle() {
    on = !on;
    if (!ctx && on) build();
    if (master) set(master, on ? SOUND.MASTER : 0);
    return on;
  },
  get on() { return on; },
};
