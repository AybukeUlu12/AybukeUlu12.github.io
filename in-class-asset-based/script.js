// ISLAND PORTRAITS · Asset Based assignment · premise 02 Reciprocity
// Built with the Interactive Media Applications lab. assets and engine (engine.js, shell.js, runner.js, style.css, fonts/, vendor/).
// You are the island photographer. Five islanders from the lab's asset library are on the beach, looking around.
// Point the camera at one and it slowly notices you and turns to pose. Snap too early and you only get the back of a head,
// you waste a frame of film, and the islander feels rushed (😒): it remembers, and turns to you more slowly next time.
// You have 8 frames for 5 portraits. Run out of film and the shoot is over.
// Input: tap an islander / keys 1–5, SNAP · Rule: an islander needs noticeSec to turn to you · State: ready[ ], hurt[ ], film · Output: turning, posing, photos, 😒
window.OYUNLAR = window.OYUNLAR || {};
window.KUTUPHANE = window.KUTUPHANE || {};
window.KUTUPHANE.karakterler = window.KUTUPHANE.karakterler || [];
window.KUTUPHANE.mekanlar = window.KUTUPHANE.mekanlar || [];

const PORTRAIT_KEY = 'Assets';

/* ---------- 1) A NEW CHARACTER, COMBINED FROM FOUR LAB CHARACTERS ---------- */
// body: Traveler · face: Detective's wink · hat: Librarian's beret · scarf: Traveler's · new colours
(function () {
  const lib = (id) => window.KUTUPHANE.karakterler.find((c) => c.id === id);
  const copy = (o) => JSON.parse(JSON.stringify(o));
  const traveler = lib('char.traveler'), detective = lib('char.detective'), librarian = lib('char.librarian');
  const P = copy(traveler.parts);
  P.body.paint = { pattern: 'stripe', colors: ['paper', 'pink'], repeat: [1, 3] };   // recoloured
  P.face = copy(detective.parts.face); P.face.mustache = false; P.face.cheeks = true; P.face.mouth = 'smile';
  P.hat = copy(librarian.parts.hat); P.hat.paint = { color: 'hot' };                 // the beret, now red
  P.arms = { type: 'pegs', pose: 'front' };                                          // arms forward to hold the camera
  P.extras = [{ type: 'scarf', paint: { color: 'cool' } }];
  window.KUTUPHANE.karakterler.push({ id: 'char.photographer', version: 1, kind: 'character', name: 'Photographer', role: 'you · the island photographer', place: PORTRAIT_KEY, parts: P, motion: { personality: 'bouncy' } });
})();

/* ---------- 2) A NEW PLACE, COMBINED FROM THE LIGHTHOUSE AND THE BEACH ---------- */
(function () {
  const place = (id) => window.KUTUPHANE.mekanlar.find((p) => p.id === id);
  const copy = (o) => JSON.parse(JSON.stringify(o));
  const lighthouse = place('place.lighthouse'), beach = place('place.beach');
  const tower = copy(lighthouse.parts.slice(0, 9));          // rock base, tower, lamp room, roof (no house, no keeper)
  const umbrella = copy(beach.parts[2]); umbrella.at = [2.05, 0.1, -0.35];
  const chair = copy(beach.parts[3]); chair.at = [1.7, 0.1, 0.95]; chair.rot = [0, -0.6, 0];
  const post = (x) => ({ type: 'cyl', r: 0.03, h: 1.35, at: [x, 0.1 + 0.675, -1.15], paint: { color: 'ink' } });
  window.KUTUPHANE.mekanlar.push({
    id: 'place.portraits', version: 1, kind: 'place', place: PORTRAIT_KEY, name: 'Portrait Beach', premise: 'Reciprocity',
    promise: 'Design the dialogue, not the message.', game: 'Island Portraits', footprint: 2.7, height: 2.2,
    parts: [
      { type: 'cyl', r: 4.6, h: 0.03, at: [0, 0.015, 0], paint: { pattern: 'waves', colors: ['cool', 'paper'], repeat: [5, 5] }, shadow: false },
      { type: 'cyl', r: 2.75, h: 0.1, at: [0, 0.05, 0], paint: { pattern: 'dots', colors: ['paper', 'warm'], repeat: [6, 6] }, shadow: false },
      { type: 'group', at: [-2.2, 0.08, -1.3], scale: 0.4, parts: tower },
      umbrella, chair,
      // the studio backdrop (new): two posts, a bar and a striped cloth
      post(-1.6), post(1.6),
      { type: 'cyl', r: 0.025, h: 3.3, at: [0, 1.43, -1.15], rot: [0, 0, Math.PI / 2], paint: { color: 'ink' } },
      { type: 'box', size: [3.1, 1.2, 0.03], at: [0, 0.82, -1.16], paint: { pattern: 'stripe', colors: ['paper', 'pink'], repeat: [8, 1] }, anim: { swing: 0.015, speed: 1.3, axis: 'x' } },
      // a flower bucket from the beach colours
      { type: 'group', at: [-1.5, 0.1, 1.05], parts: [
        { type: 'cyl', r: 0.1, rTop: 0.12, h: 0.16, at: [0, 0.08, 0], paint: { color: 'cool' } },
        { type: 'sphere', r: 0.06, at: [-0.04, 0.22, 0], paint: { color: 'pink' } }, { type: 'sphere', r: 0.05, at: [0.05, 0.24, 0.02], paint: { color: 'warm' } } ] }
    ]
  });
})();

window.OYUNLAR[PORTRAIT_KEY] = {
  key: PORTRAIT_KEY, title: 'Island Portraits', premise: 'Reciprocity',
  premiseText: 'The system answers you, and its answer depends on what happened between you before.',
  promise: 'Design the dialogue, not the message.',
  source: 'Interaction Island assets (five islanders, the Lighthouse and the Beach) by Interactive Media Applications lab., Mert Seven, PhD',
  caption: 'Take a portrait of every islander.',
  hint: 'tap an islander or press 1–5 = point the camera · SNAP / space / tap again = take the photo · C = code · shift+N = notes',
  anat: ['tap · 1–5 · SNAP', 'noticing takes N s', 'ready[ ] · hurt[ ] · film', 'turning · pose · photo · 😒'], hot: 1,
  hud: [['PORTRAITS', 'hDone'], ['IN FRAME', 'hWho'], ['NOTICED', 'hReady'], ['FILM', 'hFilm']],

  // 1) DESIGN PARAMETERS
  design: {
    noticeSec: 1.6,     // RECIPROCITY: seconds an islander needs to notice the camera and turn to you
    forgetSec: 2.5,     // seconds until an islander you stopped framing forgets you again
    film: 8,            // frames of film for the whole shoot (new game)
    hurt: 0.7,          // MEMORY: each rushed photo makes that islander's noticing take (1 + hurt × 😒) times longer
    wander: true,       // islanders look around while nobody is framing them
    turnAway: 2.6,      // radians: how far an islander looks away from you when it has not noticed you
    sayThanks: true     // the islander answers a good portrait with a line
  },
  knobs: [
    { key: 'noticeSec', step: 0.2, min: 0, max: 8, note: 'seconds · camera → turned to you' },
    { key: 'forgetSec', step: 0.5, min: 0.5, max: 10, note: 'seconds · not framed → forgotten' },
    { key: 'film', step: 1, min: 5, max: 20, note: 'frames for 5 portraits · new game (RESTART)' },
    { key: 'hurt', step: 0.1, min: 0, max: 3, note: 'memory · 0 = islanders forget being rushed' },
    { key: 'wander', type: 'bool', note: 'look around when not framed' },
    { key: 'turnAway', step: 0.2, min: 0, max: 3.2, note: 'radians · 0 = always facing you' },
    { key: 'sayThanks', type: 'bool', note: 'reply after a good portrait' }
  ],
  code: [
    '<span class="c">// 2) RULES: a portrait is a turn in a dialogue</span>',
    '<span class="k">if</span> (framed) ready += dt / (DESIGN.noticeSec * (1 + DESIGN.hurt * hurt));',
    '<span class="k">else</span> ready -= dt / DESIGN.forgetSec;                     <span class="c">// it forgets you</span>',
    'face = lerp(lookingAway, towardsYou, ready);                <span class="c">// it turns as it notices</span>',
    'film--;                                                     <span class="c">// every snap uses a frame</span>',
    '<span class="k">if</span> (ready >= 1) goodPortrait(); <span class="k">else</span> { backOfHead(); hurt++; }  <span class="c">// rushed: 😒</span>',
    '<span class="k">if</span> (film === 0 && portraits < 5) outOfFilm();'
  ],
  tasks: [
    'Set <b>noticeSec</b> to 0. Every photo is good at once. Is it still a portrait of someone, or only a picture of something?',
    'Set <b>hurt</b> to 0, then to 2. When the islanders remember being rushed, how does your timing change?',
    'Turn <b>wander</b> off and set <b>turnAway</b> to 0. What is left of the dialogue?'
  ],
  question: 'If the subject has to answer before the photo works, who is taking the portrait?',
  overlay: { kick: 'ASSET BASED · PREMISE 02 RECIPROCITY', title: 'Island Portraits', text: 'You are the island photographer. Five islanders are on the beach, looking around. Point your camera at one, wait until it notices you and turns to pose, then snap. Snap too early and you only get the back of a head. You have 8 frames of film for 5 portraits. Rush someone and they remember it: they turn to you more slowly next time. Assets: Interactive Media Applications lab., Mert Seven, PhD.', cta: 'CLICK TO START' },
  view: { at: [0, 0.45, 0.35], zoom: 1.8, pitch: 0.62 },

  make(ctx) {
    const { THREE, D, group } = ctx;
    const GROUND = 0.1;
    const CAST = [
      { id: 'char.baker', name: 'Baker', line: 'Fresh from the oven!' },
      { id: 'char.fox', name: 'Fox', line: 'Get my tail in!' },
      { id: 'char.frog', name: 'Frog', line: 'Ribbit. One more?' },
      { id: 'char.postie', name: 'Postie', line: 'Send me a copy!' },
      { id: 'char.partycone', name: 'Party Cone', line: 'Is it a holiday?' }
    ];
    const SPOTS = [[-1.5, -0.45], [-0.76, -0.02], [0, -0.5], [0.76, -0.02], [1.5, -0.45]];
    const ME = { x: 0, z: 2.0 };                                       // where the photographer stands
    let folk = [], me = null, framed = -1, now = 0, running = false, finished = false, photos = 0, film = 0;
    let flashEl = null, sheetEl = null, snapBtn = null;

    // ---------- the cast ----------
    function build() {
      folk.forEach((f) => group.remove(f.o.root)); folk = [];
      CAST.forEach((c, i) => {
        const o = ctx.char(c.id); group.add(o.root); ctx.patch(o.root);
        const [x, z] = SPOTS[i], toMe = Math.atan2(ME.x - x, ME.z - z);
        folk.push({ ...c, i, o, x, z, toMe, face: toMe + D.turnAway * (i % 2 ? 1 : -1), ready: 0, portraits: 0, hurt: 0, hurtAt: -9, phase: i * 1.7, said: -9, hop: -9, wasReady: false });
      });
      if (!me) {
        const o = ctx.char('char.photographer');
        // the camera in the photographer's hands (new parts)
        const cam = new THREE.Group();
        cam.add(ctx.mesh(new THREE.BoxGeometry(0.17, 0.11, 0.08), ctx.toon('ink')));
        const lens = ctx.mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.06, 20), ctx.toon('gray'), 0, 0, 0.06); lens.rotation.x = Math.PI / 2; cam.add(lens);
        cam.add(ctx.mesh(new THREE.BoxGeometry(0.04, 0.025, 0.02), ctx.toon('hot'), 0.05, 0.065, 0));
        cam.position.set(0, -0.06, 0.08); (o.held || o.wob).add(cam);
        group.add(o.root); ctx.patch(o.root); me = { o, cam, face: Math.PI };
      }
      ring.visible = false;
    }

    // viewfinder: a ring on the sand under the framed islander
    const ring = ctx.mesh(new THREE.RingGeometry(0.24, 0.29, 40), ctx.flat('hot', { transparent: true, depthWrite: false }), 0, GROUND + 0.01, 0, false);
    ring.rotation.x = -Math.PI / 2; ring.userData.noOutline = true; group.add(ring);

    function reset() {
      build(); framed = -1; photos = 0; film = D.film; finished = false; running = false;
      if (sheetEl) sheetEl.replaceChildren();
    }
    const done = () => folk.filter((f) => f.portraits > 0).length;
    const need = (f) => D.noticeSec * (1 + D.hurt * f.hurt);

    // ---------- INPUT ----------
    function frame(i, tapped) {
      if (finished || i < 0 || i >= folk.length) return;
      if (framed === i) { if (tapped) snap(); return; }                    // tapping the framed islander again takes the photo
      framed = i; sound('frame'); ctx.flash(0); ctx.bump('hWho');
    }
    function snap() {
      if (!running || finished) return;
      if (framed < 0) { ctx.flash(0); sound('nope'); return; }
      if (film <= 0) { sound('nope'); return; }
      const f = folk[framed], good = f.ready >= 1;
      photos++; film--; sound('shutter'); ctx.flash(3); ctx.bump('hFilm');
      if (flashEl) { flashEl.classList.remove('go'); void flashEl.offsetWidth; flashEl.classList.add('go'); }
      print(f, good);
      if (good) {
        f.portraits++; f.ready = 0; f.wasReady = false; f.hop = now; ctx.bump('hDone');   // RECIPROCITY: the islander answers you
        if (D.sayThanks) f.said = now;
        sound('thanks');
      } else {
        f.hurt++; f.hurtAt = now; f.ready = 0; f.wasReady = false; sound('hurt');           // rushed: it remembers (😒)
      }
      if (done() === folk.length) { finished = true; ctx.schedule(win, 1400); }
      else if (film <= 0) { finished = true; ctx.schedule(lose, 1200); }
    }

    // ---------- OUTPUT: the photo ----------
    const v = new THREE.Vector3();
    function screenOf(f, h) { v.set(f.x, GROUND + h, f.z); return ctx.world(v).project(ctx.cam); }
    function print(f, good) {
      const cv = ctx.out, W = cv.width, H = cv.height;
      const top = screenOf(f, f.o.height * 1.05), bot = screenOf(f, -0.02);
      const ty = (-top.y * 0.5 + 0.5) * H, by = (-bot.y * 0.5 + 0.5) * H, cx = (top.x * 0.5 + 0.5) * W;
      const sh = Math.max(40, (by - ty) * 1.2), sw = sh * 0.82, sy = ty - (sh - (by - ty)) * 0.45, sx = cx - sw / 2;
      const card = document.createElement('canvas'); card.width = 200; card.height = 250;
      const x = card.getContext('2d');
      x.fillStyle = '#fbf8f1'; x.fillRect(0, 0, 200, 250);
      try { x.drawImage(cv, sx, sy, sw, sh, 12, 12, 176, 176 * sh / sw > 190 ? 190 : 176 * sh / sw); } catch (e) { /* canvas not readable */ }
      x.strokeStyle = '#1d1c1a'; x.lineWidth = 2; x.strokeRect(12, 12, 176, 190);
      x.fillStyle = good ? '#1d1c1a' : '#e8462b'; x.font = '700 15px "DM Sans", system-ui, sans-serif'; x.textAlign = 'center';
      x.fillText(good ? '\u2605 ' + f.name : f.name + ' \u00b7 looking away', 100, 228);
      const fig = document.createElement('figure'); fig.className = 'photo' + (good ? ' good' : ' miss');
      const img = new Image(); img.src = card.toDataURL('image/png'); img.alt = good ? 'Portrait of ' + f.name + ', looking at the camera' : f.name + ', photographed before it noticed the camera';
      img.width = 100; img.height = 125; fig.append(img);
      if (sheetEl) { sheetEl.prepend(fig); while (sheetEl.children.length > 8) sheetEl.lastChild.remove(); }
    }

    function win() {
      finished = true; running = false; sound('win'); framed = -1;
      const rushed = folk.filter((f) => f.hurt > 0).length;
      ctx.overlay({ kick: 'CONTACT SHEET', title: 'Everyone said cheese.', text: 'A portrait of every islander with ' + film + ' frame' + (film === 1 ? '' : 's') + ' of film to spare. ' + (rushed ? rushed + ' islander' + (rushed === 1 ? '' : 's') + ' felt rushed 😒 on the way.' : 'Nobody felt rushed.') + ' Each portrait needed the islander to answer you first. Try noticeSec 3, or hurt 2.', cta: 'PLAY AGAIN' });
    }
    function lose() {
      finished = true; running = false; sound('lose'); framed = -1;
      ctx.overlay({ kick: 'OUT OF FILM', title: 'The film ran out.', text: done() + ' of ' + folk.length + ' portraits. Every photo taken before an islander answered you used a frame and made them feel rushed 😒, so they turned to you more slowly. Wait for \u201cready\u201d before you snap.', cta: 'TRY AGAIN' });
    }

    // ---------- sound ----------
    let noiseBuf = null;
    function sound(kind) {
      const A = ctx.audio(); if (!A) return;
      const t = A.currentTime, out = A.createGain(); out.gain.value = 0.45; out.connect(A.destination);
      const tone = (type, f0, f1, at, dur, vol) => { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(f1, t + at + dur); g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(vol, t + at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + at + dur); o.connect(g).connect(out); o.start(t + at); o.stop(t + at + dur + 0.05); };
      const click = (at, vol) => { if (!noiseBuf) { noiseBuf = A.createBuffer(1, A.sampleRate * 0.2, A.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = 2500; g.gain.setValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(0.0001, t + at + 0.05); s.connect(f).connect(g).connect(out); s.start(t + at); s.stop(t + at + 0.08); };
      if (kind === 'frame') tone('sine', 660, 700, 0, 0.08, 0.08);
      if (kind === 'ready') tone('triangle', 988, 988, 0, 0.15, 0.08);
      if (kind === 'shutter') { click(0, 0.6); click(0.07, 0.45); }
      if (kind === 'thanks') [784, 1046.5].forEach((f, i) => tone('triangle', f, f, 0.12 + i * 0.1, 0.25, 0.1));
      if (kind === 'nope') tone('square', 160, 140, 0, 0.1, 0.05);
      if (kind === 'hurt') tone('sawtooth', 300, 170, 0.1, 0.3, 0.05);
      if (kind === 'lose') [392, 330, 262].forEach((f, i) => tone('triangle', f, f, i * 0.18, 0.5, 0.12));
      if (kind === 'win') [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone('triangle', f, f, i * 0.12, 0.5, 0.13));
    }

    // ---------- RULE + drawing ----------
    function update(t, dt) {
      folk.forEach((f, i) => {
        if (running && i === framed) f.ready = Math.min(1, f.ready + (need(f) > 0 ? dt / need(f) : 1));   // noticing you
        else f.ready = Math.max(0, f.ready - dt / D.forgetSec);                                          // forgetting you
        if (f.ready >= 1 && !f.wasReady) { f.wasReady = true; sound('ready'); ctx.flash(2); }
        if (f.ready < 1) f.wasReady = false;
      });
    }
    function pose(t, dt) {
      let n = 0;
      folk.forEach((f, i) => {
        const side = i % 2 ? 1 : -1;
        const away = f.toMe + side * D.turnAway + (D.wander ? Math.sin(t * 0.7 + f.phase) * 0.8 : 0);
        const k = f.ready * f.ready * (3 - 2 * f.ready);                 // ease
        const target = away + Math.atan2(Math.sin(f.toMe - away), Math.cos(f.toMe - away)) * k;
        f.face += Math.atan2(Math.sin(target - f.face), Math.cos(target - f.face)) * Math.min(1, dt * 6);
        ctx.animChar(f.o, t);
        const h = t - f.hop < 0.6 ? Math.sin((t - f.hop) / 0.6 * Math.PI) * 0.18 : 0;   // happy hop after a good portrait
        const posed = f.ready >= 1 ? Math.abs(Math.sin(t * 5 + f.phase)) * 0.03 : 0;      // a little bounce when ready
        f.o.root.position.set(f.x, GROUND + h + posed, f.z);
        f.o.root.rotation.y = f.face;
        if (i === framed) {
          ring.visible = true; ring.position.set(f.x, GROUND + 0.012, f.z);
          ring.material.color.set(f.ready >= 1 ? ctx.C.green || '#7fae68' : ctx.C.hot);
          const mood = f.hurt ? ' ' + '😒'.repeat(Math.min(3, f.hurt)) : '', star = f.portraits ? ' ★' : '';
          const label = f.ready >= 1 ? f.name + star + mood + ' · ready, snap!' : f.name + star + mood + ' · noticing ' + Math.round(f.ready * 100) + '%';
          ctx.tag(n++, label, new THREE.Vector3(f.x, GROUND + f.o.height + 0.12, f.z), f.ready >= 1, 0);
        } else {
          ctx.tag(n++, String(i + 1) + (f.portraits ? ' ★' : '') + (f.hurt ? ' ' + '😒'.repeat(Math.min(3, f.hurt)) : ''), new THREE.Vector3(f.x, GROUND + f.o.height + 0.08, f.z), false, 0);
        }
        if (t - f.said < 2.2) ctx.tag(n++, '\u201c' + f.line + '\u201d', new THREE.Vector3(f.x, GROUND + f.o.height + 0.45, f.z), true, 0);
        else if (t - f.hurtAt < 2.2) ctx.tag(n++, '😒 \u201cHey, I wasn\u2019t ready!\u201d', new THREE.Vector3(f.x, GROUND + f.o.height + 0.45, f.z), true, 0);
      });
      if (framed < 0) ring.visible = false;
      if (me) {
        const f = folk[framed], want = f ? Math.atan2(f.x - ME.x, f.z - ME.z) : Math.PI;
        me.face += Math.atan2(Math.sin(want - me.face), Math.cos(want - me.face)) * Math.min(1, dt * 5);
        ctx.animChar(me.o, t);
        me.o.root.position.set(ME.x, GROUND, ME.z); me.o.root.rotation.y = me.face;
      }
      ctx.tagsFrom(n);
      ctx.text('gSub', 'asset based · premise 02 reciprocity');
    }

    // ---------- page parts (flash, contact sheet, SNAP button) ----------
    function dom() {
      flashEl = document.getElementById('shutterFlash');
      sheetEl = document.getElementById('sheet');
      snapBtn = document.getElementById('snapBtn');
      if (snapBtn && !snapBtn._wired) { snapBtn._wired = true; snapBtn.addEventListener('click', (e) => { e.stopPropagation(); snap(); }); }
    }

    return {
      start() { dom(); if (!folk.length || finished) reset(); },
      stop() { framed = -1; },
      begin() { dom(); if (finished || !folk.length) reset(); running = true; },
      pointer(type, e) {
        if (type !== 'down' || !folk.length) return;
        const p = ctx.toLocal(e, GROUND + 0.3, 'z', -0.4);                // a vertical plane through the islanders
        const q = ctx.toLocal(e, GROUND);
        let best = -1, bd = 1e9;
        folk.forEach((f, i) => {
          const d = Math.min(p ? Math.abs(p.x - f.x) + Math.max(0, p.y - (GROUND + f.o.height + 0.2)) : 9, q ? Math.hypot(q.x - f.x, q.z - f.z) : 9);
          if (d < bd) { bd = d; best = i; }
        });
        if (best >= 0 && bd < 0.35) frame(best, true);
      },
      key(e, down) {
        const k = e.key.toLowerCase();
        if (/^[1-5]$/.test(k)) { if (down && !e.repeat) frame(Number(k) - 1); return true; }
        if (k === ' ' || k === 'enter') { e.preventDefault(); if (down && !e.repeat) snap(); return true; }
        if (k === 'arrowleft' || k === 'arrowright') { if (down && !e.repeat) { const d = k === 'arrowleft' ? -1 : 1; framed = framed < 0 ? 0 : (framed + d + folk.length) % folk.length; sound('frame'); } return true; }
        return false;
      },
      frame(t, dt) { now = t; if (!folk.length) return; update(t, dt); pose(t, dt); },
      hud: () => {
        const f = folk[framed];
        return {
          hDone: done() + '/' + folk.length,
          hWho: f ? f.name : '–',
          hReady: f ? Math.round(f.ready * 100) + '%' : '–',
          hFilm: '●'.repeat(Math.max(0, film)) + '○'.repeat(Math.max(0, D.film - film))
        };
      },
      rule: () => 'noticing takes ' + D.noticeSec + ' s' + (D.hurt ? ' (+' + Math.round(D.hurt * 100) + '% per 😒)' : ''),
      caption: () => {
        if (finished) return done() === folk.length ? 'Contact sheet complete.' : 'Out of film.';
        if (!running) return 'Click to start. Then tap an islander to point your camera.';
        const f = folk[framed];
        if (!f) return 'Tap an islander (or press 1–5) to point your camera at it.';
        if (f.ready < 1) return f.name + ' has not noticed you yet. Wait! Snapping now wastes a frame and rushes them 😒.';
        return f.name + ' is looking at you. Snap! (SNAP, space, or tap again)';
      },
      status: () => 'portraits: ' + done() + '/' + folk.length + ' · film left: ' + film + ' · photos: ' + photos,
      view() { const a = innerWidth / Math.max(1, innerHeight); return a < 1 ? { zoom: Math.max(0.85, 1.8 * a * 1.3) } : {}; },
      demo() { ctx.playing(true); },
      inspect: () => ({ folk, framed })
    };
  }
};
