'use strict';
// VOWEL BELLS — Key Orchestra remix (Agency)
// Yapı: DESIGN → state → input → rule → output
// Fikir: Key Orchestra'da çalgıyı tuşun klavyedeki YERİ seçer. Burada harfin TÜRÜ seçer:
// sesli harfler çan, sessiz harfler davul çalar. Kelime yazmak bir ritim kurmak olur.

// =====================================================================
// 1) DESIGN — tasarımcının değiştirebileceği bütün ayarlar
// =====================================================================
const DESIGN = {
  // Koşul A (Orchestra rows): Türkçe Q klavyede tuşun hangi sırada olduğu çalgıyı seçer
  rows: {
    top: 'qwertyuıopğü',
    middle: 'asdfghjklşi',
    bottom: 'zxcvbnmöç'
  },
  rowInstrument: { top: 'brass', middle: 'strings', bottom: 'drums' },

  // Koşul B (Vowel Bells): sesli harfler çan, sessiz harfler davul
  vowels: 'aeıioöuü',
  vowelInstrument: 'bells',
  consonantInstrument: 'drums',

  // Her harfin notası SABİT: alfabedeki sırası pentatonik bir dizide bir basamak seçer.
  // Bu karar katılımcıya bırakılmadı; iki koşulda da aynıdır.
  alphabet: 'abcçdefgğhıijklmnoöprsştuüvyzqwx',
  scale: [0, 2, 4, 7, 9],      // pentatonik basamaklar (yarım ton cinsinden)
  baseNote: 57,                // en alçak nota (MIDI 57 = La3)
  octaves: 2,                  // notalar kaç oktava yayılsın

  // Çalgılar: şekil + renk + etiket (yalnızca renge güvenmemek için şekil ve yazı da var)
  instruments: {
    bells:   { label: 'Bell',   shape: 'circle',   color: '#e2a23a', text: '#1d1c1a', volume: 0.32, decay: 1.8 },
    drums:   { label: 'Drum',   shape: 'square',   color: '#e8462b', text: '#fffdf8', volume: 0.6,  decay: 0.35 },
    brass:   { label: 'Brass',  shape: 'triangle', color: '#3f78b5', text: '#fffdf8', volume: 0.2,  decay: 0.6 },
    strings: { label: 'String', shape: 'diamond',  color: '#5f9a6b', text: '#fffdf8', volume: 0.22, decay: 1.1 }
  },
  marks: { circle: '●', square: '■', triangle: '▲', diamond: '◆' },

  initialCondition: 'B',       // açılış kuralı: 'A' veya 'B'
  clearOnConditionChange: true,// kural değişince poster temizlensin (her deneme boş başlar)
  showMappingOnKeys: true,     // ekran klavyesinde her tuşun çalgı işareti görünsün mü
  masterVolume: 0.8,

  // Poster
  cellSize: 64,                // bir harfin posterde kapladığı kare (px)
  shapeScale: 0.82,            // şeklin hücreye göre büyüklüğü
  tilt: 0.18,                  // şekillerin rastgele eğikliği (radyan)
  popSeconds: 0.22,            // yeni şeklin büyüyerek belirme süresi
  ringSeconds: 0.9,            // çanın etrafındaki halkanın yayılma süresi
  fadeSeconds: 0.8,            // eski şekillerin silinme süresi
  paper: '#fffdf8',
  ink: '#1d1c1a'
};

// =====================================================================
// 2) STATE — arayüzden bağımsız, değişen veriler
// =====================================================================
const state = {
  condition: DESIGN.initialCondition,
  shapes: [],        // posterdeki şekiller: { letter, instrument, slot, born, tilt, fadeAt }
  count: 0,          // şimdiye kadar çalınan harf sayısı (posterde sıradaki yeri belirler)
  audio: null,       // Web Audio bağlamı (ilk tuşla açılır)
  master: null,
  noise: null,
  size: { w: 800, h: 400, dpr: 1, cols: 10, rows: 5 }
};

const $ = (id) => document.getElementById(id);
const canvas = $('poster');
const g = canvas.getContext('2d');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// =====================================================================
// 3) INPUT — fiziksel klavye, ekran klavyesi, kural düğmeleri, reset
// =====================================================================
function bindInput() {
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;          // kısayolları bozma
    if (e.repeat) return;                                    // basılı tutmak tekrar çalmaz: bir basış = bir nota
    const letter = normalise(e.key);
    if (!isLetter(letter)) return;                           // harf olmayan tuşlar yok sayılır
    e.preventDefault();
    play(letter);
    flashKey(letter);
  });

  document.querySelectorAll('[data-condition]').forEach((btn) => {
    btn.addEventListener('click', () => setCondition(btn.dataset.condition));
  });
  $('reset').addEventListener('click', () => { clearPoster(); announce('Poster cleared. The rule stays the same.'); });
  window.addEventListener('resize', resize);
}

// Ekran klavyesi: Türkçe Q düzeninde üç sıra; dokunmatik ve Tab + Enter ile kullanılabilir
function buildKeyboard() {
  const wrap = $('keys');
  wrap.replaceChildren();
  ['top', 'middle', 'bottom'].forEach((row) => {
    const line = document.createElement('div');
    line.className = 'key-row';
    [...DESIGN.rows[row]].forEach((letter) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'key';
      b.dataset.letter = letter;
      b.innerHTML = '<span class="ch"></span><span class="mark" aria-hidden="true"></span>';
      b.querySelector('.ch').textContent = letter.toLocaleUpperCase('tr');
      b.addEventListener('click', () => { play(letter); flashKey(letter); });
      line.append(b);
    });
    wrap.append(line);
  });
}

// =====================================================================
// 4) RULE — hangi harf hangi çalgıyı ve hangi notayı çalar (çizimden ayrı)
// =====================================================================
function normalise(key) {
  if (typeof key !== 'string' || [...key].length !== 1) return '';
  return key.toLocaleLowerCase('tr');                       // 'I' → 'ı', 'İ' → 'i'
}
function isLetter(letter) { return letter !== '' && DESIGN.alphabet.includes(letter); }
function rowOf(letter) {
  return Object.keys(DESIGN.rows).find((row) => DESIGN.rows[row].includes(letter)) || 'top';
}
function instrumentFor(letter, condition = state.condition) {
  if (condition === 'A') return DESIGN.rowInstrument[rowOf(letter)];          // yer belirler
  return DESIGN.vowels.includes(letter) ? DESIGN.vowelInstrument : DESIGN.consonantInstrument; // tür belirler
}
function noteFor(letter) {                                   // iki koşulda da aynı: sabit nota
  const i = DESIGN.alphabet.indexOf(letter);
  const steps = DESIGN.scale.length * DESIGN.octaves;
  const s = i % steps;
  return DESIGN.baseNote + 12 * Math.floor(s / DESIGN.scale.length) + DESIGN.scale[s % DESIGN.scale.length];
}
const freq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

function play(letter) {
  const instrument = instrumentFor(letter);
  sound(instrument, freq(noteFor(letter)));
  addShape(letter, instrument);
  const I = DESIGN.instruments[instrument];
  announce('<b>' + letter.toLocaleUpperCase('tr') + '</b> → ' + I.label + ' ' + DESIGN.marks[I.shape]);
}
function setCondition(c) {
  if (c === state.condition || !['A', 'B'].includes(c)) return;
  state.condition = c;
  if (DESIGN.clearOnConditionChange) clearPoster();
  renderControls();
  announce(c === 'A' ? 'Rule A: the row of the key decides who plays. The poster starts empty.' : 'Rule B: vowels ring bells, consonants hit drums. The poster starts empty.');
}
function addShape(letter, instrument) {
  const now = performance.now() / 1000;
  state.shapes.push({ letter, instrument, slot: state.count, born: now, tilt: (Math.random() * 2 - 1) * DESIGN.tilt, fadeAt: null });
  state.count += 1;
  // Poster dolmak üzereyse en eski şekiller yavaşça silinir (bir satır boşluk bırakılır)
  const keep = Math.max(1, state.size.cols * (state.size.rows - 1));
  const alive = state.shapes.filter((s) => s.fadeAt === null);
  for (let k = 0; k < alive.length - keep; k++) alive[k].fadeAt = now;
  $('emptyHint').hidden = true;
}
function clearPoster() {
  state.shapes = [];
  state.count = 0;
  $('emptyHint').hidden = false;
}

// =====================================================================
// 5) OUTPUT — ses, poster çizimi, arayüz metinleri
// =====================================================================
function announce(html) { $('status').innerHTML = html; }

function renderControls() {
  document.querySelectorAll('[data-condition]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.condition === state.condition)));
  $('ruleText').textContent = state.condition === 'A'
    ? 'The row of the key decides who plays: top row brass, middle row strings, bottom row drums.'
    : 'Vowels ring bells. Consonants hit drums.';
  const used = state.condition === 'A' ? ['brass', 'strings', 'drums'] : ['bells', 'drums'];
  $('legend').innerHTML = used.map((k) => { const I = DESIGN.instruments[k]; return '<li><span style="color:' + I.color + '">' + DESIGN.marks[I.shape] + '</span> ' + I.label + '</li>'; }).join('');
  document.querySelectorAll('.key').forEach((b) => {
    const I = DESIGN.instruments[instrumentFor(b.dataset.letter)];
    const mark = b.querySelector('.mark');
    mark.textContent = DESIGN.showMappingOnKeys ? DESIGN.marks[I.shape] : '';
    mark.style.color = I.color;
    b.setAttribute('aria-label', b.dataset.letter.toLocaleUpperCase('tr') + (DESIGN.showMappingOnKeys ? ', ' + I.label : ''));
  });
}
function flashKey(letter) {
  const b = document.querySelector('.key[data-letter="' + letter + '"]');
  if (!b) return;
  b.classList.add('hit');
  clearTimeout(b._t);
  b._t = setTimeout(() => b.classList.remove('hit'), 140);
}

// ---- ses: Web Audio ile kodda üretilir, dış dosya yok ----
function audio() {
  if (!state.audio) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    state.audio = new AC();
    state.master = state.audio.createGain();
    state.master.gain.value = DESIGN.masterVolume;
    state.master.connect(state.audio.destination);
  }
  if (state.audio.state === 'suspended') state.audio.resume();
  return state.audio;
}
function sound(instrument, f) {
  const A = audio(); if (!A) return;
  const I = DESIGN.instruments[instrument], t = A.currentTime;
  const env = (vol, attack, decay) => {
    const gain = A.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    gain.connect(state.master);
    return gain;
  };
  const osc = (type, hz, out, stop) => { const o = A.createOscillator(); o.type = type; o.frequency.value = hz; o.connect(out); o.start(t); o.stop(t + stop); return o; };
  if (instrument === 'bells') {                              // çan: temiz ton + metalik üst ses
    osc('sine', f * 2, env(I.volume, 0.005, I.decay), I.decay + 0.1);
    osc('sine', f * 2 * 2.76, env(I.volume * 0.35, 0.005, I.decay * 0.5), I.decay);
  }
  if (instrument === 'drums') {                              // davul: perdesi düşen gövde + kısa gürültü
    const body = env(I.volume, 0.003, I.decay), o = osc('sine', f / 2, body, I.decay + 0.05);
    o.frequency.setValueAtTime(f / 2, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f / 5), t + I.decay);
    if (!state.noise) { state.noise = A.createBuffer(1, A.sampleRate * 0.2, A.sampleRate); const d = state.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const n = A.createBufferSource(), bp = A.createBiquadFilter(); n.buffer = state.noise; bp.type = 'bandpass'; bp.frequency.value = 1400;
    n.connect(bp).connect(env(I.volume * 0.5, 0.002, 0.07)); n.start(t); n.stop(t + 0.12);
  }
  if (instrument === 'brass') {                              // nefesli: testere dalga + açılan filtre
    const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(2200, t + 0.08);
    lp.connect(env(I.volume, 0.03, I.decay)); osc('sawtooth', f, lp, I.decay + 0.1);
  }
  if (instrument === 'strings') {                            // telli: yumuşak giriş + titreşim
    const out = env(I.volume, 0.08, I.decay), o = osc('triangle', f, out, I.decay + 0.15);
    const lfo = A.createOscillator(), depth = A.createGain(); lfo.frequency.value = 5.5; depth.gain.value = f * 0.008;
    lfo.connect(depth).connect(o.frequency); lfo.start(t); lfo.stop(t + I.decay + 0.15);
    osc('sawtooth', f * 1.003, env(I.volume * 0.25, 0.1, I.decay), I.decay + 0.15);
  }
}

// ---- poster ----
function resize() {
  const r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
  const cell = r.width < 520 ? DESIGN.cellSize * 0.72 : DESIGN.cellSize;
  state.size = { w: r.width, h: r.height, dpr, cell, cols: Math.max(4, Math.floor((r.width - 24) / cell)), rows: Math.max(2, Math.floor((r.height - 24) / cell)) };
}
function slotPos(slot) {
  const { cols, rows, cell, w, h } = state.size, s = slot % (cols * rows);
  const ox = (w - cols * cell) / 2, oy = (h - rows * cell) / 2;
  return { x: ox + (s % cols + 0.5) * cell, y: oy + (Math.floor(s / cols) + 0.5) * cell };
}
function drawShape(kind, r) {
  g.beginPath();
  if (kind === 'circle') g.arc(0, 0, r, 0, Math.PI * 2);
  if (kind === 'square') g.rect(-r * 0.9, -r * 0.9, r * 1.8, r * 1.8);
  if (kind === 'triangle') { g.moveTo(0, -r * 1.05); g.lineTo(r * 1.05, r * 0.8); g.lineTo(-r * 1.05, r * 0.8); g.closePath(); }
  if (kind === 'diamond') { g.moveTo(0, -r * 1.1); g.lineTo(r * 1.1, 0); g.lineTo(0, r * 1.1); g.lineTo(-r * 1.1, 0); g.closePath(); }
}
function render() {
  const now = performance.now() / 1000, { w, h, dpr, cell } = state.size;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = DESIGN.paper; g.fillRect(0, 0, w, h);
  state.shapes = state.shapes.filter((s) => s.fadeAt === null || now - s.fadeAt < DESIGN.fadeSeconds);
  state.shapes.forEach((s) => {
    const I = DESIGN.instruments[s.instrument], p = slotPos(s.slot), age = now - s.born;
    const pop = reducedMotion ? 1 : Math.min(1, age / DESIGN.popSeconds);
    const scale = pop < 1 ? 0.4 + 0.6 * (1 - Math.pow(1 - pop, 3)) * 1.08 : 1;
    const alpha = s.fadeAt === null ? 1 : Math.max(0, 1 - (now - s.fadeAt) / DESIGN.fadeSeconds);
    const r = cell * DESIGN.shapeScale / 2;
    g.save(); g.globalAlpha = alpha; g.translate(p.x, p.y);
    if (s.instrument === 'bells' && !reducedMotion && age < DESIGN.ringSeconds) {   // çan: yayılan halka
      const k = age / DESIGN.ringSeconds;
      g.strokeStyle = I.color; g.lineWidth = 2; g.globalAlpha = alpha * (1 - k);
      g.beginPath(); g.arc(0, 0, r * (1 + k * 0.9), 0, Math.PI * 2); g.stroke(); g.globalAlpha = alpha;
    }
    const shake = s.instrument === 'drums' && !reducedMotion && age < 0.18 ? Math.sin(age * 90) * 2.5 : 0;   // davul: titreme
    g.translate(shake, 0); g.rotate(s.tilt); g.scale(scale, scale);
    drawShape(I.shape, r);
    g.fillStyle = I.color; g.fill();
    g.lineWidth = 2; g.strokeStyle = DESIGN.ink; g.stroke();
    g.rotate(-s.tilt);
    g.fillStyle = I.text; g.font = '700 ' + Math.round(r * 0.95) + 'px "Helvetica Neue", Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(s.letter.toLocaleUpperCase('tr'), 0, I.shape === 'triangle' ? r * 0.2 : r * 0.04);
    g.restore();
  });
  requestAnimationFrame(render);
}

// ---- başlat ----
buildKeyboard();
bindInput();
renderControls();
resize();
requestAnimationFrame(render);
