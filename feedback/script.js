'use strict';
// FREQUENCY 404 — Feedback ödevi
// Yapı: DESIGN → state → input → rule → output

// 1) DESIGN: Deneyin değiştirilebilir parametreleri.
const DESIGN = Object.freeze({
  minFrequency: 87.5,
  maxFrequency: 108.0,
  startFrequency: 96.5,
  hiddenFrequency: 101.7,
  frequencyStep: 0.1,
  receptionRadius: 5.0,
  lockThreshold: 99,
  initialCondition: 'A',
  initialMuted: false,
  dragPixelsPerStep: 5,
  waveformColor: '#e8ad67',
  broadcastFile: 'broadcast.wav',
  broadcastAudibleFrom: 0.18
});

// 2) STATE: Kullanıcının ve alıcının o anki durumu.
const state = {
  frequency: DESIGN.startFrequency,
  condition: DESIGN.initialCondition,
  started: false,
  paused: false,
  muted: DESIGN.initialMuted,
  strength: 0,
  locked: false,
  dragging: false,
  dragStartX: 0,
  dragStartFrequency: DESIGN.startFrequency,
  animationTime: 0,
  previousFrame: 0,
  audio: null,
  broadcastLoading: false
};

const $ = id => document.getElementById(id);
const ui = {
  frequency: $('frequencyValue'), dial: $('dial'), waveform: $('waveform'),
  trackFill: $('trackFill'), trackNeedle: $('trackNeedle'),
  conditionA: $('conditionA'), conditionB: $('conditionB'),
  diagnostics: $('diagnostics'), meter: $('strengthMeter'), meterFill: $('meterFill'),
  strengthNumber: $('strengthNumber'), strengthWord: $('strengthWord'),
  receiverStatus: $('receiverStatus'), displayMode: $('displayMode'),
  signalText: $('signalText'), feedbackMessage: $('feedbackMessage'),
  powerButton: $('powerButton'), powerText: $('powerText'),
  pauseButton: $('pauseButton'), resetButton: $('resetButton'),
  muteButton: $('muteButton'), muteIcon: $('muteIcon'), muteText: $('muteText'),
  decrease: $('decrease'), increase: $('increase')
};

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const roundFrequency = v => Math.round(v * 10) / 10;

// 3) RULE: Gizli yayın ile seçilen frekans arasındaki mesafeden güç hesaplanır.
// Aynı frekans her zaman aynı sonucu üretir; karşılaştırma koşulları kuralı değiştirmez.
function calculateStrength(frequency) {
  const distance = Math.abs(frequency - DESIGN.hiddenFrequency);
  return Math.round(clamp(1 - distance / DESIGN.receptionRadius, 0, 1) * 100);
}
function updateSignalState() {
  state.strength = calculateStrength(state.frequency);
  state.locked = state.strength >= DESIGN.lockThreshold;
}
function signalWord() {
  if (state.strength >= 80) return 'STRONG';
  if (state.strength >= 40) return 'MODERATE';
  return 'WEAK';
}

// Web Audio: her iki koşulda AYNI parazit + gerçek kayıtlı yayın çalar.
// broadcast.wav: bu proje için üretilmiş İngilizce anons ve özgün retro melodi.
// Yayın bir kez yüklenir; sinyal gücü, yayının parazitten ne kadar duyulduğunu belirler.
function createAudio() {
  if (state.audio) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) {
    ui.feedbackMessage.textContent = 'Audio is not supported in this browser. Visual feedback remains available.';
    return;
  }
  try {
    const ctx = new AudioContext();
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 3200;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0;
    const broadcastGain = ctx.createGain();
    broadcastGain.gain.value = 0;
    const master = ctx.createGain();
    master.gain.value = 0.78;
    noise.connect(filter).connect(noiseGain).connect(master);
    broadcastGain.connect(master);
    master.connect(ctx.destination);
    noise.start();
    state.audio = { ctx, noise, noiseGain, broadcastGain, master, broadcastSource: null };
    loadBroadcast();
  } catch (error) {
    console.warn('Audio unavailable; visual feedback remains functional.', error);
  }
}
async function loadBroadcast() {
  if (!state.audio || state.broadcastLoading) return;
  state.broadcastLoading = true;
  const audio = state.audio;
  try {
    const response = await fetch(DESIGN.broadcastFile);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const bytes = await response.arrayBuffer();
    const decoded = await audio.ctx.decodeAudioData(bytes);
    // Kaynak baştan itibaren sessizce akar; yayına yaklaşınca duyulur.
    const source = audio.ctx.createBufferSource();
    source.buffer = decoded;
    source.loop = true;
    source.connect(audio.broadcastGain);
    source.start();
    audio.broadcastSource = source;
    updateAudio();
  } catch (error) {
    console.warn('Broadcast file could not load.', error);
    ui.feedbackMessage.textContent = 'Broadcast audio could not load. Open this project using a local server (Live Server in VS Code).';
  } finally {
    state.broadcastLoading = false;
  }
}
function updateAudio() {
  if (!state.audio) return;
  const { ctx, noiseGain, broadcastGain } = state.audio;
  const audible = state.started && !state.paused && !state.muted && !document.hidden;
  const strength = state.strength / 100;
  const t = ctx.currentTime;
  const clarity = Math.pow(clamp((strength - DESIGN.broadcastAudibleFrom) / (1 - DESIGN.broadcastAudibleFrom), 0, 1), 2);
  noiseGain.gain.setTargetAtTime(audible ? (0.15 * (1 - strength) + 0.001) : 0, t, 0.055);
  broadcastGain.gain.setTargetAtTime(audible ? 0.95 * clarity : 0, t, 0.07);
}

// 4) OUTPUT: Görünen durum ve feedback koşulları güncellenir.
function render() {
  updateSignalState();
  const pct = (state.frequency - DESIGN.minFrequency) / (DESIGN.maxFrequency - DESIGN.minFrequency) * 100;
  ui.frequency.textContent = state.frequency.toFixed(1);
  ui.dial.setAttribute('aria-valuenow', state.frequency.toFixed(1));
  ui.dial.setAttribute('aria-valuetext', `${state.frequency.toFixed(1)} megahertz`);
  ui.dial.querySelector('.dial-center').style.transform = `rotate(${-110 + pct * 2.2}deg)`;
  ui.trackFill.style.width = `${pct}%`;
  ui.trackNeedle.style.left = `${pct}%`;
  ui.diagnostics.hidden = state.condition !== 'B';
  ui.meterFill.style.width = `${state.strength}%`;
  ui.meter.setAttribute('aria-valuenow', String(state.strength));
  ui.strengthNumber.textContent = `${state.strength}%`;
  ui.strengthWord.textContent = signalWord();
  for (const [button, key] of [[ui.conditionA, 'A'], [ui.conditionB, 'B']]) {
    const active = state.condition === key;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  }
  let status, message, displayMode, signalText;
  if (!state.started) {
    status = 'STANDBY'; displayMode = 'SEARCH MODE'; signalText = 'NO SIGNAL DETECTED';
    message = 'Receiver standing by. Press START RECEIVER to begin.';
  } else if (state.paused) {
    status = 'PAUSED'; displayMode = 'PAUSED'; signalText = 'RECEIVER PAUSED';
    message = 'Receiver paused. Press RESUME to continue tuning.';
  } else if (state.locked) {
    status = 'SIGNAL LOCKED'; displayMode = 'SIGNAL LOCKED'; signalText = 'BROADCAST FOUND';
    message = 'SIGNAL LOCKED — Broadcast found. You can keep tuning to explore.';
  } else {
    status = 'SEARCHING'; displayMode = 'SEARCH MODE'; signalText = 'SCANNING FM BAND';
    message = state.condition === 'B'
      ? `Receiver active. Signal status: ${signalWord().toLowerCase()}. Adjust the dial to explore.`
      : 'Receiver active. Listen and watch the waveform as you tune.';
  }
  ui.receiverStatus.innerHTML = `<i class="status-dot ${state.started && !state.paused ? 'on' : ''}"></i> ${status}`;
  ui.displayMode.textContent = displayMode;
  ui.signalText.textContent = signalText;
  ui.feedbackMessage.textContent = message;
  ui.powerButton.disabled = state.started;
  ui.powerText.textContent = state.started ? 'RECEIVER ON' : 'START RECEIVER';
  ui.pauseButton.disabled = !state.started;
  ui.pauseButton.textContent = state.paused ? '▶ RESUME' : 'Ⅱ PAUSE';
  ui.muteText.textContent = state.muted ? 'SOUND OFF' : 'SOUND ON';
  ui.muteIcon.textContent = state.muted ? '◖×' : '◖))';
  ui.muteButton.setAttribute('aria-pressed', String(state.muted));
  ui.dial.setAttribute('aria-disabled', String(!state.started || state.paused));
  ui.decrease.disabled = !state.started || state.paused;
  ui.increase.disabled = !state.started || state.paused;
  updateAudio();
}

// 5) INPUT: Fare, dokunma ve klavye aynı tune() fonksiyonuna bağlanır.
function tune(nextFrequency) {
  if (!state.started || state.paused) return;
  const next = roundFrequency(clamp(nextFrequency, DESIGN.minFrequency, DESIGN.maxFrequency));
  const unchanged = next === state.frequency;
  state.frequency = next;
  render();
  if (unchanged && (next === DESIGN.minFrequency || next === DESIGN.maxFrequency)) {
    ui.feedbackMessage.textContent = 'Frequency limit reached. Turn the dial in the opposite direction.';
  }
}
function resetReceiver() {
  state.frequency = DESIGN.startFrequency;
  state.started = false;
  state.paused = false;
  state.dragging = false;
  state.animationTime = 0;
  // Aynı başlangıç durumuna dön; yayın döngüsü iki koşulda da aynıdır.
  if (state.audio && state.audio.broadcastSource) {
    const audio = state.audio;
    try { audio.broadcastSource.stop(); } catch (_) {}
    const source = audio.ctx.createBufferSource();
    source.buffer = audio.broadcastSource.buffer;
    source.loop = true;
    source.connect(audio.broadcastGain);
    source.start();
    audio.broadcastSource = source;
  }
  render();
}
function switchCondition(condition) {
  if (state.condition === condition) return;
  state.condition = condition;
  resetReceiver();
  ui.feedbackMessage.textContent = `Condition ${condition} selected. Receiver reset to the same starting frequency. Press START RECEIVER.`;
}
ui.conditionA.addEventListener('click', () => switchCondition('A'));
ui.conditionB.addEventListener('click', () => switchCondition('B'));
ui.powerButton.addEventListener('click', async () => {
  if (state.started) return;
  state.started = true;
  state.paused = false;
  createAudio();
  if (state.audio) {
    try { await state.audio.ctx.resume(); } catch (error) { console.warn('Audio resume failed', error); }
  }
  render();
});
ui.pauseButton.addEventListener('click', () => {
  if (!state.started) return;
  state.paused = !state.paused;
  render();
});
ui.resetButton.addEventListener('click', resetReceiver);
ui.muteButton.addEventListener('click', () => {
  state.muted = !state.muted;
  render();
});
ui.decrease.addEventListener('click', () => tune(state.frequency - DESIGN.frequencyStep));
ui.increase.addEventListener('click', () => tune(state.frequency + DESIGN.frequencyStep));
ui.dial.addEventListener('pointerdown', e => {
  if (!state.started || state.paused) return;
  state.dragging = true;
  state.dragStartX = e.clientX;
  state.dragStartFrequency = state.frequency;
  ui.dial.setPointerCapture(e.pointerId);
  e.preventDefault();
});
ui.dial.addEventListener('pointermove', e => {
  if (!state.dragging) return;
  const steps = Math.round((e.clientX - state.dragStartX) / DESIGN.dragPixelsPerStep);
  tune(state.dragStartFrequency + steps * DESIGN.frequencyStep);
});
function finishDrag() { state.dragging = false; }
ui.dial.addEventListener('pointerup', finishDrag);
ui.dial.addEventListener('pointercancel', finishDrag);
ui.dial.addEventListener('lostpointercapture', finishDrag);
ui.dial.addEventListener('keydown', e => {
  if (['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'Home', 'End'].includes(e.key)) e.preventDefault();
  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') tune(state.frequency + DESIGN.frequencyStep);
  if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') tune(state.frequency - DESIGN.frequencyStep);
  if (e.key === 'Home') tune(DESIGN.minFrequency);
  if (e.key === 'End') tune(DESIGN.maxFrequency);
});

// Canvas dalga: aynı sinyal kuralı iki koşulda da aynı görseli üretir.
// Düşük güçte parazitli, yüksek güçte daha düzenli sinüs dalgası.
const canvasContext = ui.waveform.getContext('2d');
function drawWaveform(time) {
  if (!canvasContext) return;
  const rect = ui.waveform.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.round(rect.width * dpr));
  const h = Math.max(1, Math.round(rect.height * dpr));
  if (ui.waveform.width !== w || ui.waveform.height !== h) {
    ui.waveform.width = w;
    ui.waveform.height = h;
  }
  const c = canvasContext;
  c.clearRect(0, 0, w, h);
  const s = state.started ? state.strength / 100 : 0;
  const amplitude = h * 0.35;
  c.lineWidth = Math.max(1.4, dpr * 1.25);
  c.strokeStyle = DESIGN.waveformColor;
  c.shadowColor = DESIGN.waveformColor;
  c.shadowBlur = 7 * dpr;
  c.beginPath();
  for (let x = 0; x <= w; x += 2) {
    const nx = x / w;
    // Deterministik parazit: duraklatıldığında çizim de donar.
    const staticWave = Math.sin(nx * 237 + time * 12) * Math.sin(nx * 419 - time * 7) * 0.6
      + Math.sin(nx * 111 + time * 19) * 0.4;
    const cleanWave = Math.sin(nx * Math.PI * 12 - time * 3.5) * 0.45;
    const wave = (1 - s) * staticWave + s * cleanWave;
    const y = h / 2 + wave * amplitude;
    if (x === 0) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.stroke();
  c.shadowBlur = 0;
}
function animate(timestamp) {
  const delta = state.previousFrame ? Math.min((timestamp - state.previousFrame) / 1000, 0.05) : 0;
  state.previousFrame = timestamp;
  if (state.started && !state.paused) state.animationTime += delta;
  drawWaveform(state.animationTime);
  requestAnimationFrame(animate);
}

// Sekme arka plana geçtiğinde ses kapatılır; dönüşte normal durum yeniden uygulanır.
document.addEventListener('visibilitychange', () => {
  if (!state.audio) return;
  if (document.hidden) {
    state.audio.master.gain.setTargetAtTime(0, state.audio.ctx.currentTime, 0.02);
  } else {
    state.audio.master.gain.setTargetAtTime(0.78, state.audio.ctx.currentTime, 0.04);
    updateAudio();
  }
});

render();
requestAnimationFrame(animate);
