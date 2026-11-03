'use strict';

// ============================================================
// DESIGN — Tasarımcı tarafından değiştirilebilir tüm temel ayarlar
// ============================================================
const DESIGN = {
  colors: {
    present: [157, 234, 255], past: [117, 145, 255],
    presentCore: '#e5fcff', pastCore: '#b7c4ff',
    stageGlow: 'rgba(56, 148, 217, 0.06)'
  },
  delaySeconds: 3,             // B koşulundaki gecikme
  poseTransitionSeconds: 0.52, // Pozlar arasındaki geçiş süresi
  keyboardSpeed: 0.37,         // Sahne genişliği / saniye
  movementRangeX: 0.155,      // Her figürün yatay hareket sınırı
  movementRangeY: 0.24,       // Dikey hareket sınırı
  particleCount: 1250,        // Her figürün parçacık sayısı
  trailCount: 9,              // Görünür hareket izi sayısı
  trailDurationSeconds: 0.72, // Hareket izlerinin ömrü
  memoryBufferSeconds: 4.3,   // Gecikmeyi kapsayan geçmiş tamponu
  historySampleSeconds: 1 / 45,
  figureHeightRatio: 0.52,    // Sahne yüksekliğine göre figür boyu
  ambientParticleCount: 115,
  maxPixelRatio: 2,
  reducedMotionParticleFactor: 0.55
};

// ============================================================
// STATE — Deneyim zamanı, poz, konum ve hafıza
// ============================================================
const stage = document.getElementById('stage');
const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d', { alpha: true });
const $ = id => document.getElementById(id);
const poseButtons = [...document.querySelectorAll('[data-pose]')];
const poses = ['neutral', 'raise', 'reach', 'open', 'lean'];
const poseLabels = { neutral: 'NEUTRAL', raise: 'RAISE HAND', reach: 'REACH UP', open: 'OPEN ARMS', lean: 'LEAN' };
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = {
  started: false, paused: false, condition: 'B', time: 0,
  x: 0, y: 0, pose: 'neutral', poseFrom: 'neutral', poseStart: 0,
  poseFromWeights: { neutral: 1 },
  history: [], lastSample: -1, pointerId: null, pointerStart: null,
  keys: new Set(), lastFrame: null, size: { w: 1, h: 1, dpr: 1 }
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
const seededRandom = seed => { let s = seed >>> 0; return () => { s = (1664525 * s + 1013904223) >>> 0; return s / 4294967296; }; };
const random = seededRandom(772304);
const particleBlueprint = Array.from({ length: DESIGN.particleCount }, (_, i) => ({
  seed: random() * 1000, path: random(), scatter: random() * 2 - 1,
  offset: random() * 2 - 1, depth: random(), phase: random() * Math.PI * 2,
  group: i % 14
}));
const ambient = Array.from({ length: DESIGN.ambientParticleCount }, () => ({ x: random(), y: random(), r: random() * 1.2 + .25, phase: random() * 7 }));

// Her pozun gövde, baş, kol ve bacak eklemleri. Koordinatlar boy oranına göredir.
const poseSkeletons = {
  neutral: { head:[0,-.39], neck:[0,-.28], shoulderL:[-.095,-.245], shoulderR:[.095,-.245], elbowL:[-.14,-.09], elbowR:[.14,-.09], handL:[-.14,.07], handR:[.14,.07], hipL:[-.065,.055], hipR:[.065,.055], kneeL:[-.075,.24], kneeR:[.075,.24], footL:[-.09,.44], footR:[.09,.44] },
  raise: { head:[0,-.39], neck:[0,-.28], shoulderL:[-.095,-.245], shoulderR:[.095,-.245], elbowL:[-.14,-.09], elbowR:[.16,-.39], handL:[-.14,.07], handR:[.15,-.55], hipL:[-.065,.055], hipR:[.065,.055], kneeL:[-.075,.24], kneeR:[.075,.24], footL:[-.09,.44], footR:[.09,.44] },
  reach: { head:[0,-.39], neck:[0,-.28], shoulderL:[-.095,-.245], shoulderR:[.095,-.245], elbowL:[-.13,-.40], elbowR:[.13,-.40], handL:[-.12,-.57], handR:[.12,-.57], hipL:[-.065,.055], hipR:[.065,.055], kneeL:[-.075,.24], kneeR:[.075,.24], footL:[-.09,.44], footR:[.09,.44] },
  open: { head:[0,-.39], neck:[0,-.28], shoulderL:[-.095,-.245], shoulderR:[.095,-.245], elbowL:[-.27,-.25], elbowR:[.27,-.25], handL:[-.43,-.24], handR:[.43,-.24], hipL:[-.065,.055], hipR:[.065,.055], kneeL:[-.075,.24], kneeR:[.075,.24], footL:[-.09,.44], footR:[.09,.44] },
  lean: { head:[.15,-.37], neck:[.11,-.27], shoulderL:[.015,-.23], shoulderR:[.21,-.22], elbowL:[-.09,-.11], elbowR:[.28,-.10], handL:[-.16,.02], handR:[.32,.035], hipL:[-.065,.055], hipR:[.065,.055], kneeL:[-.075,.24], kneeR:[.075,.24], footL:[-.09,.44], footR:[.09,.44] }
};

function poseWeightsAt(t) {
  const progress = clamp((t - state.poseStart) / DESIGN.poseTransitionSeconds, 0, 1);
  const e = ease(progress), weights = {};
  for (const [key, value] of Object.entries(state.poseFromWeights)) weights[key] = (weights[key] || 0) + value * (1 - e);
  weights[state.pose] = (weights[state.pose] || 0) + e;
  return weights;
}
function jointsFromWeights(weights) {
  const result = {};
  for (const name of Object.keys(poseSkeletons.neutral)) {
    let x = 0, y = 0;
    for (const [pose, weight] of Object.entries(weights)) {
      const point = poseSkeletons[pose][name];
      x += point[0] * weight; y += point[1] * weight;
    }
    result[name] = [x, y];
  }
  return result;
}
function currentSnapshot(t) { return { t, x: state.x, y: state.y, joints: jointsFromWeights(poseWeightsAt(t)), pose: state.pose }; }
function cloneSnapshot(s) { return { t: s.t, x: s.x, y: s.y, joints: s.joints, pose: s.pose }; }
function recordSnapshot(force = false) {
  if (!state.started || state.paused) return;
  if (!force && state.time - state.lastSample < DESIGN.historySampleSeconds) return;
  const s = currentSnapshot(state.time);
  if (state.history.length && Math.abs(state.history[state.history.length - 1].t - s.t) < .00001) state.history[state.history.length - 1] = s;
  else state.history.push(s);
  state.lastSample = state.time;
  // Gecikmeli yansımayı hesaplayabilmek için eski kaydın bir örneğini sakla.
  const cutoff = state.time - DESIGN.memoryBufferSeconds;
  while (state.history.length > 2 && state.history[1].t < cutoff) state.history.shift();
}
function sampleHistory(t) {
  const h = state.history;
  if (!h.length) return currentSnapshot(state.time);
  if (t <= h[0].t) return h[0];
  if (t >= h[h.length - 1].t) return h[h.length - 1];
  let low = 0, high = h.length - 1;
  while (high - low > 1) { const mid = (low + high) >> 1; if (h[mid].t <= t) low = mid; else high = mid; }
  const a = h[low], b = h[high], f = clamp((t - a.t) / Math.max(.00001, b.t - a.t), 0, 1);
  const joints = {};
  for (const key of Object.keys(a.joints)) joints[key] = [lerp(a.joints[key][0], b.joints[key][0], f), lerp(a.joints[key][1], b.joints[key][1], f)];
  return { t, x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f), joints, pose: f < .5 ? a.pose : b.pose };
}
function echoSnapshot() { return state.condition === 'A' ? currentSnapshot(state.time) : sampleHistory(Math.max(0, state.time - DESIGN.delaySeconds)); }

// ============================================================
// INPUT — Fare, dokunma, klavye ve butonlar
// ============================================================
function selectPose(pose) {
  if (!state.started || state.paused || !poses.includes(pose) || pose === state.pose) return;
  state.poseFromWeights = poseWeightsAt(state.time);
  state.poseStart = state.time;
  state.pose = pose;
  recordSnapshot(true);
  updateUI();
}
function start() {
  if (state.started) return;
  state.started = true; state.paused = false; state.lastFrame = null;
  state.history = []; state.lastSample = -1; recordSnapshot(true);
  $('stageMessage').hidden = true; $('pauseBtn').disabled = false;
  updateUI(); stage.focus({ preventScroll: true });
}
function pause() {
  if (!state.started) return;
  state.paused = !state.paused;
  state.lastFrame = null;
  state.keys.clear(); state.pointerId = null; state.pointerStart = null;
  $('pauseOverlay').hidden = !state.paused;
  updateUI();
}
function reset() {
  state.started = false; state.paused = false; state.time = 0; state.x = 0; state.y = 0;
  state.pose = 'neutral'; state.poseFrom = 'neutral'; state.poseStart = 0;
  state.poseFromWeights = { neutral: 1 }; state.history = []; state.lastSample = -1;
  state.keys.clear(); state.pointerId = null; state.pointerStart = null; state.lastFrame = null;
  $('pauseOverlay').hidden = true; $('stageMessage').hidden = false; $('pauseBtn').disabled = true;
  updateUI();
}
function changeCondition(condition) { if (!['A','B'].includes(condition)) return; state.condition = condition; reset(); }
function movePointer(event) {
  if (!state.started || state.paused || state.pointerId !== event.pointerId || !state.pointerStart) return;
  const rect = stage.getBoundingClientRect();
  const dx = (event.clientX - state.pointerStart.clientX) / rect.width;
  const dy = (event.clientY - state.pointerStart.clientY) / rect.height;
  state.x = clamp(state.pointerStart.x + dx, -DESIGN.movementRangeX, DESIGN.movementRangeX);
  state.y = clamp(state.pointerStart.y + dy, -DESIGN.movementRangeY, DESIGN.movementRangeY);
  recordSnapshot(true);
}
stage.addEventListener('pointerdown', event => {
  if (!state.started || state.paused || event.target.closest('button')) return;
  state.pointerId = event.pointerId;
  state.pointerStart = { clientX: event.clientX, clientY: event.clientY, x: state.x, y: state.y };
  stage.setPointerCapture(event.pointerId);
  stage.focus({ preventScroll: true });
});
stage.addEventListener('pointermove', movePointer);
function endPointer(event) { if (event.pointerId !== state.pointerId) return; state.pointerId = null; state.pointerStart = null; }
stage.addEventListener('pointerup', endPointer);
stage.addEventListener('pointercancel', endPointer);
stage.addEventListener('lostpointercapture', endPointer);
window.addEventListener('keydown', event => {
  const target = event.target;
  if (target && (target.matches('input, textarea, select') || target.isContentEditable)) return;
  if (event.key.startsWith('Arrow') && state.started && !state.paused) {
    event.preventDefault(); state.keys.add(event.key);
  }
  if (/^[0-4]$/.test(event.key) && !event.repeat && state.started && !state.paused) {
    if (target && target.matches('button')) return;
    selectPose(poses[Number(event.key)]);
  }
});
window.addEventListener('keyup', event => state.keys.delete(event.key));
window.addEventListener('blur', () => { state.keys.clear(); if (state.started && !state.paused) pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state.started && !state.paused) pause(); });
$('beginBtn').addEventListener('click', start);
$('pauseBtn').addEventListener('click', pause);
$('resetBtn').addEventListener('click', reset);
$('conditionA').addEventListener('click', () => changeCondition('A'));
$('conditionB').addEventListener('click', () => changeCondition('B'));
poseButtons.forEach(button => button.addEventListener('click', () => selectPose(button.dataset.pose)));

// ============================================================
// RULE → OUTPUT — Zaman tabanlı yansıma ve Canvas çizimi
// ============================================================
function resizeCanvas() {
  const rect = stage.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, DESIGN.maxPixelRatio);
  state.size = { w: rect.width, h: rect.height, dpr };
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  canvas.style.width = `${rect.width}px`; canvas.style.height = `${rect.height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeCanvas);
const limbSegments = [
  ['shoulderL','elbowL',.028], ['elbowL','handL',.021],
  ['shoulderR','elbowR',.028], ['elbowR','handR',.021],
  ['hipL','kneeL',.045], ['kneeL','footL',.029],
  ['hipR','kneeR',.045], ['kneeR','footR',.029]
];
function pointOnSegment(a, b, t, spread, p) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const length = Math.hypot(dx, dy) || 1;
  return [lerp(a[0], b[0], t) + (-dy / length) * spread * p.scatter,
          lerp(a[1], b[1], t) + (dx / length) * spread * p.scatter];
}
function particlePosition(p, joints) {
  const group = p.group;
  if (group <= 2) {
    // Baş: oval partikül kümesi.
    const angle = p.path * Math.PI * 2;
    const radius = Math.sqrt(p.depth);
    return [joints.head[0] + Math.cos(angle) * .072 * radius,
            joints.head[1] + Math.sin(angle) * .083 * radius];
  }
  if (group <= 5) {
    // Gövde: omuz ve kalça arasında hacimli, yumuşak form.
    const t = p.path;
    const shoulder = [lerp(joints.shoulderL[0], joints.shoulderR[0], .5), lerp(joints.shoulderL[1], joints.shoulderR[1], .5)];
    const hip = [lerp(joints.hipL[0], joints.hipR[0], .5), lerp(joints.hipL[1], joints.hipR[1], .5)];
    const width = lerp(.108, .073, t) * Math.sqrt(Math.max(.03, 1 - p.scatter * p.scatter * .3));
    return [lerp(shoulder[0], hip[0], t) + p.scatter * width,
            lerp(shoulder[1], hip[1], t)];
  }
  const seg = limbSegments[(group - 6) % limbSegments.length];
  return pointOnSegment(joints[seg[0]], joints[seg[1]], p.path, seg[2] * (0.4 + p.depth * .8), p);
}
function drawBackground(time) {
  const { w, h } = state.size;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  const radial = ctx.createRadialGradient(w * .5, h * .51, 20, w * .5, h * .51, w * .42);
  radial.addColorStop(0, '#13304944'); radial.addColorStop(.45, '#0b1a2b18'); radial.addColorStop(1, '#02060c00');
  ctx.fillStyle = radial; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#9deaff14'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(w*.5, h*.1); ctx.lineTo(w*.5, h*.88); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(w*.5,h*.76,w*.35,h*.13,0,0,Math.PI*2); ctx.stroke();
  for (const p of ambient) {
    const flicker = .15 + .3 * (1 + Math.sin(time * .7 + p.phase)) / 2;
    ctx.fillStyle = `rgba(159,218,255,${flicker})`;
    ctx.fillRect(p.x * w, p.y * h, p.r, p.r);
  }
  ctx.restore();
}
function drawGround(x, y, scale, past) {
  const { h } = state.size;
  const groundY = y + .47 * scale;
  ctx.save();
  const g = ctx.createRadialGradient(x, groundY, 0, x, groundY, scale*.32);
  g.addColorStop(0, past ? '#7a90ff27' : '#83e6ff32'); g.addColorStop(1, '#00000000');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, groundY, scale*.38, scale*.08, 0, 0, Math.PI*2); ctx.fill();
  ctx.strokeStyle = past ? '#8a9cff45' : '#8feaff4c'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(x, groundY, scale*.18, scale*.028, 0, 0, Math.PI*2); ctx.stroke();
  ctx.restore();
}
function drawFigure(snapshot, past, time, opacity = 1, trail = false) {
  const { w, h } = state.size;
  const scale = h * DESIGN.figureHeightRatio;
  const baseX = w * (past ? .65 : .35);
  const x = baseX + snapshot.x * w;
  const y = h * .51 + snapshot.y * h;
  const color = past ? DESIGN.colors.past : DESIGN.colors.present;
  const count = Math.max(300, Math.round(DESIGN.particleCount * (reducedMotion ? DESIGN.reducedMotionParticleFactor : 1) * (trail ? .3 : 1)));
  ctx.save();
  if (!trail) drawGround(x, y, scale, past);
  // Silüet omurgası: parçacıkların arkasındaki hafif ışık formu.
  if (!trail) {
    ctx.globalAlpha = opacity * (past ? .12 : .17);
    ctx.shadowColor = past ? '#8196ff' : '#91edff'; ctx.shadowBlur = 26;
    ctx.strokeStyle = past ? '#a3b4ff' : '#c1f8ff'; ctx.lineWidth = scale * .045; ctx.lineCap = 'round';
    for (const [a,b] of limbSegments) {
      const pa = snapshot.joints[a], pb = snapshot.joints[b];
      ctx.beginPath(); ctx.moveTo(x+pa[0]*scale,y+pa[1]*scale); ctx.lineTo(x+pb[0]*scale,y+pb[1]*scale); ctx.stroke();
    }
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  }
  const motion = reducedMotion ? 0 : 1;
  for (let i = 0; i < count; i++) {
    const p = particleBlueprint[trail ? (i * 3) % particleBlueprint.length : i];
    const pos = particlePosition(p, snapshot.joints);
    const shimmer = Math.sin(time * 2.5 + p.phase + p.seed * .01);
    const jitter = motion * (trail ? .9 : 1.8) * (0.25 + p.depth) * shimmer;
    const px = x + pos[0] * scale + jitter * Math.cos(p.phase);
    const py = y + pos[1] * scale + jitter * Math.sin(p.phase);
    const alpha = opacity * (trail ? .2 : past ? .35 : .49) * (.5 + p.depth * .5);
    const radius = (trail ? .6 : .55 + p.depth * 1.1) * Math.min(1.3, w / 950 + .45);
    ctx.fillStyle = `rgba(${color[0]},${color[1]},${color[2]},${alpha})`;
    ctx.beginPath(); ctx.arc(px, py, radius, 0, Math.PI*2); ctx.fill();
    if (!trail && p.depth > .94 && i % 3 === 0) {
      ctx.fillStyle = `rgba(234,250,255,${alpha * .7})`;
      ctx.fillRect(px - .4, py - .4, 1.2, 1.2);
    }
  }
  if (!trail) {
    const label = past ? (state.condition === 'A' ? 'ECHO / NOW' : 'ECHO / T−3.0s') : 'YOU / NOW';
    ctx.font = '700 10px Arial'; ctx.textAlign = 'center';
    ctx.fillStyle = past ? '#a3b3ffb8' : '#b5efffcb';
    ctx.fillText(label, x, y + scale * .57);
    ctx.strokeStyle = past ? '#849cff48' : '#86eaff4a'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x-19, y+scale*.51); ctx.lineTo(x+19,y+scale*.51); ctx.stroke();
  }
  ctx.restore();
}
function render() {
  const now = state.time;
  drawBackground(now);
  const present = currentSnapshot(now);
  const echo = echoSnapshot();
  if (state.started) {
    // Görünür izler de deneyim zamanına bağlıdır; Pause sırasında sabit kalırlar.
    if (!reducedMotion) {
      for (let i = DESIGN.trailCount; i >= 1; i--) {
        const age = i / DESIGN.trailCount * DESIGN.trailDurationSeconds;
        const alpha = (1 - age / DESIGN.trailDurationSeconds) * .28;
        drawFigure(sampleHistory(Math.max(0, now - age)), false, now, alpha, true);
        const echoTime = state.condition === 'A' ? now - age : now - DESIGN.delaySeconds - age;
        drawFigure(sampleHistory(Math.max(0, echoTime)), true, now, alpha, true);
      }
    }
    drawFigure(echo, true, now, 1);
    drawFigure(present, false, now, 1);
  } else {
    // Başlangıç ekranının arkasında iki sakin figür görünür.
    drawFigure({ x:0,y:0,joints:poseSkeletons.neutral }, true, 0, .55);
    drawFigure({ x:0,y:0,joints:poseSkeletons.neutral }, false, 0, .65);
  }
}
function timeText(t) {
  const min = Math.floor(t / 60).toString().padStart(2, '0');
  const sec = Math.floor(t % 60).toString().padStart(2, '0');
  const dec = Math.floor((t * 10) % 10);
  return `${min}:${sec}.${dec}`;
}
function updateUI() {
  $('conditionA').classList.toggle('active', state.condition === 'A');
  $('conditionB').classList.toggle('active', state.condition === 'B');
  $('conditionA').setAttribute('aria-pressed', String(state.condition === 'A'));
  $('conditionB').setAttribute('aria-pressed', String(state.condition === 'B'));
  $('echoLabel').textContent = state.condition === 'A' ? 'THE ECHO · LIVE' : 'THE PAST · −3.0s';
  poseButtons.forEach(b => { const active = b.dataset.pose === state.pose; b.classList.toggle('active', active); b.setAttribute('aria-pressed', String(active)); b.disabled = !state.started || state.paused; });
  $('pauseBtn').innerHTML = state.paused ? '▶ <span>RESUME</span>' : 'Ⅱ <span>PAUSE</span>';
  $('stageState').textContent = !state.started ? 'AWAITING INPUT' : state.paused ? 'TIME FROZEN' : state.condition === 'A' ? 'LIVE / SYNCHRONIZED' : 'LIVE / 3.0s DELAY';
  $('inputStatus').textContent = !state.started ? 'STANDBY' : state.paused ? 'PAUSED' : state.pointerId !== null ? 'DRAGGING' : state.keys.size ? 'KEYBOARD' : 'ACTIVE';
  $('poseStatus').textContent = poseLabels[state.pose];
  $('memoryStatus').textContent = !state.started ? 'EMPTY' : state.condition === 'A' ? 'LIVE' : `${Math.min(DESIGN.delaySeconds, state.time).toFixed(1)}s / 3.0s`;
  $('clock').textContent = timeText(state.time); $('meterTime').textContent = timeText(state.time);
  $('meterFill').style.width = `${state.started ? (state.time % 12) / 12 * 100 : 0}%`;
}
function frame(timestamp) {
  if (state.lastFrame === null) state.lastFrame = timestamp;
  const dt = clamp((timestamp - state.lastFrame) / 1000, 0, .05);
  state.lastFrame = timestamp;
  if (state.started && !state.paused) {
    state.time += dt;
    let vx = (state.keys.has('ArrowRight') ? 1 : 0) - (state.keys.has('ArrowLeft') ? 1 : 0);
    let vy = (state.keys.has('ArrowDown') ? 1 : 0) - (state.keys.has('ArrowUp') ? 1 : 0);
    const length = Math.hypot(vx, vy);
    if (length > 0) {
      vx /= length; vy /= length;
      state.x = clamp(state.x + vx * DESIGN.keyboardSpeed * dt, -DESIGN.movementRangeX, DESIGN.movementRangeX);
      state.y = clamp(state.y + vy * DESIGN.keyboardSpeed * dt, -DESIGN.movementRangeY, DESIGN.movementRangeY);
    }
    recordSnapshot();
  }
  render();
  updateUI();
  requestAnimationFrame(frame);
}
resizeCanvas(); reset(); requestAnimationFrame(frame);
