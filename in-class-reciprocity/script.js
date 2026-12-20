'use strict';
// NAIL STUDIO — Reciprocity
// Yapı: DESIGN → state → input → rule → output
// Fikir: Bir tırnağı boyarsın, manikürcü bir sonraki tırnak için renk önerir, sen "evet" ya da "hayır" dersin.
// B koşulunda manikürcü "hayır" dediğin renkleri HATIRLAR, bir daha önermez ve yön değiştirir.
// Sistemin hatırladığı: reddedilen renkler. Katılımcının tavır olarak okuduğu: manikürcünün yüzü ve sözleri.

// =====================================================================
// 1) DESIGN — renkler, şekiller, süsler, tırnak konumları ve konuşma kuralları
// =====================================================================
const DESIGN = {
  colours: [
    { id: 'blush', name: 'Blush Pink', hex: '#eeb2c3' }, { id: 'rose', name: 'Dusty Rose', hex: '#ca7793' },
    { id: 'cherry', name: 'Cherry Red', hex: '#c63f5c' }, { id: 'lilac', name: 'Lilac', hex: '#bca8dd' },
    { id: 'cream', name: 'Vanilla', hex: '#f5e7cc' }, { id: 'mint', name: 'Mint', hex: '#a6d4bd' },
    { id: 'peach', name: 'Peach', hex: '#efb08f' }, { id: 'plum', name: 'Plum', hex: '#73536f' },
    { id: 'bubblegum', name: 'Bubblegum', hex: '#f17cb3' }, { id: 'ballet', name: 'Ballet Pink', hex: '#f8d4df' },
    { id: 'burgundy', name: 'Burgundy', hex: '#842e48' }, { id: 'coral', name: 'Coral', hex: '#ff867c' },
    { id: 'lavender', name: 'Lavender', hex: '#d7c5f2' }, { id: 'blue', name: 'Baby Blue', hex: '#b5d7f4' },
    { id: 'sage', name: 'Sage', hex: '#a8b99c' }, { id: 'white', name: 'French White', hex: '#fff8f0' },
    { id: 'mocha', name: 'Mocha', hex: '#ab8175' }, { id: 'black', name: 'Midnight', hex: '#39303e' }
  ],
  shapes: [{ id: 'round', name: 'Round' }, { id: 'square', name: 'Square' }, { id: 'almond', name: 'Almond' }],
  charms: [
    { id: 'heart', name: 'Heart', symbol: '♥' }, { id: 'star', name: 'Star', symbol: '✦' },
    { id: 'bow', name: 'Bow', symbol: '🎀' }, { id: 'flower', name: 'Flower', symbol: '✿' },
    { id: 'pearl', name: 'Pearl', symbol: '●' }, { id: 'butterfly', name: 'Butterfly', symbol: '🦋' },
    { id: 'cherry', name: 'Cherry', symbol: '🍒' }, { id: 'diamond', name: 'Gem', symbol: '◆' },
    { id: 'moon', name: 'Moon', symbol: '☾' }, { id: 'sparkle', name: 'Sparkle', symbol: '✧' },
    { id: 'daisy', name: 'Daisy', symbol: '🌼' }, { id: 'clover', name: 'Clover', symbol: '♣' }
  ],
  charmPositions: ['top', 'middle', 'bottom'],   // süsler sırayla bu konumlara eklenir
  nails: [
    { name: 'Thumb', x: 13.4, y: 63.3, rotation: -38 },
    { name: 'Index', x: 33.7, y: 31.4, rotation: -3 },
    { name: 'Middle', x: 48.5, y: 16.8, rotation: 0 },
    { name: 'Ring', x: 63.2, y: 24.5, rotation: 4 },
    { name: 'Pinky', x: 78.2, y: 38.4, rotation: 10 }
  ],
  defaultColour: 'white',
  defaultShape: 'round',
  nailWidthPx: 33,
  nailHeightPx: 54,

  // Konuşma kuralları
  consultant: {
    defaultCondition: 'adaptive', // açılış: 'generic' (A · unutur) veya 'adaptive' (B · hatırlar)
    suggestedOffset: 1,           // önerilen renk, seçtiğin rengin paletteki kaç adım ötesinden başlar
    rejectionStep: 3,             // B: art arda her "hayır" öneriyi paletin bu kadar daha ötesine kaydırır (yön değiştirir)
    curiousAfter: 1,              // B: kaç art arda "hayır"dan sonra yüzü meraklı olur
    delightedMs: 2600             // "evet"ten sonra sevinçli yüzün ekranda kalma süresi (ms)
  },

  // Ruh hâlleri: etiket metni + yüz ifadesi (yalnızca renge güvenmemek için yazı da var)
  moods: {
    friendly:  { label: '☺ Friendly', eyes: 'dot', mouth: 'smile', blush: true, tilt: 0, extra: '' },
    curious:   { label: '🤔 Curious · trying a new direction', eyes: 'raised', mouth: 'o', blush: false, tilt: -8, extra: '?' },
    delighted: { label: '✨ Delighted', eyes: 'happy', mouth: 'open', blush: true, tilt: 0, extra: '✦' },
    neutral:   { label: '· Neutral', eyes: 'dot', mouth: 'line', blush: false, tilt: 0, extra: '' }
  }
};

// =====================================================================
// 2) STATE — arayüzden bağımsız uygulama durumu
// =====================================================================
const makeNail = () => ({ colour: DESIGN.defaultColour, shape: DESIGN.defaultShape, decorations: [] });
const state = {
  nails: Array.from({ length: DESIGN.nails.length }, makeNail),
  selectedNail: 0,
  message: 'Tap a nail, then pick a colour.',
  consultant: {
    condition: DESIGN.consultant.defaultCondition,
    rejected: [],      // B: "hayır" dediğin renkler (sistemin hafızası)
    streak: 0,         // art arda kaç kere "hayır" dedin
    suggestion: null,  // { colour, nail }
    mood: 'friendly',
    moodUntil: 0,
    turn: 0,
    reply: 'Hi! I’m your nail artist. Paint a nail and I’ll suggest a colour for the next one.'
  }
};

// =====================================================================
// 3) INPUT — fare, dokunma ve klavye aynı düğmeleri kullanır; Y / N kısayolları
// =====================================================================
function bindInput() {
  $('yesBtn').addEventListener('click', () => { sayYes(); render(); });
  $('noBtn').addEventListener('click', () => { sayNo(); render(); });
  document.querySelectorAll('[data-condition]').forEach(b => b.addEventListener('click', () => { setCondition(b.dataset.condition); render(); }));
  $('removeCharm').addEventListener('click', () => { removeLastCharm(); render(); });
  $('resetDesign').addEventListener('click', () => { resetAll(); state.message = 'Nails and conversation reset. The rule (A or B) stays the same.'; render(); });
  window.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === 'y' && state.consultant.suggestion) { sayYes(); render(); }
    if (k === 'n' && state.consultant.suggestion) { sayNo(); render(); }
  });

}

// =====================================================================
// 4) RULE — konuşma ve boyama kuralları (HTML üretmez)
// =====================================================================
const findColour = id => DESIGN.colours.find(c => c.id === id);
const findCharm = id => DESIGN.charms.find(c => c.id === id);
const nailName = i => DESIGN.nails[i].name;
const nextNail = i => (i + 1) % DESIGN.nails.length;
const remembers = () => state.consultant.condition === 'adaptive';
const times = n => n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times';

function makeSuggestion(fromColour) {
  const c = state.consultant, list = DESIGN.colours;
  const start = list.findIndex(x => x.id === fromColour);
  // A: hep aynı adım. B: art arda her "hayır" öneriyi daha uzağa kaydırır.
  const offset = DESIGN.consultant.suggestedOffset + (remembers() ? c.streak * DESIGN.consultant.rejectionStep : 0);
  let chosen = null;
  const targetColour = state.nails[nextNail(state.selectedNail)].colour;
  for (let i = 0; i < list.length; i++) {
    const cand = list[(start + offset + i) % list.length];
    if (cand.id === fromColour || cand.id === targetColour) continue;   // aynı rengi ya da tırnağın zaten olan rengini önermez
    if (remembers() && c.rejected.includes(cand.id)) continue;   // B: hayır dediklerini bir daha önermez
    chosen = cand; break;
  }
  if (!chosen) chosen = list[(start + 1) % list.length];
  c.suggestion = { colour: chosen.id, nail: nextNail(state.selectedNail), from: fromColour };
  c.turn += 1;
  const target = nailName(c.suggestion.nail);
  if (!remembers()) {
    c.reply = `How about ${chosen.name} on your ${target}?`;
    c.mood = 'neutral';
  } else if (c.streak >= DESIGN.consultant.curiousAfter) {
    c.reply = `Hmm, you said no ${times(c.streak)}. Let’s try something different: ${chosen.name} on your ${target}?`;
    c.mood = 'curious';
  } else {
    c.reply = `Lovely, ${findColour(fromColour).name} on your ${nailName(state.selectedNail)}! Shall I paint ${chosen.name} on your ${target}?`;
    c.mood = 'friendly';
  }
}

function paint(colourId) {                       // 1 · Paint a nail
  if (!findColour(colourId)) return;
  state.nails[state.selectedNail].colour = colourId;
  state.consultant.streak = 0;                    // yeni kendi seçimin: art arda "hayır" sayacı sıfırlanır
  makeSuggestion(colourId);                       // 2 · The artist answers
  state.message = `${findColour(colourId).name} on your ${nailName(state.selectedNail)}.`;
  state.scrollToArtist = true;                    // telefonda cevabı görmek için manikürcüye kaydır
}
function sayYes() {                               // 3 · Say yes
  const c = state.consultant, s = c.suggestion;
  if (!s) return;
  state.nails[s.nail].colour = s.colour;
  state.selectedNail = s.nail;
  c.turn += 1;
  c.streak = 0;
  c.suggestion = null;
  if (remembers()) {
    c.reply = `Yay! ${findColour(s.colour).name} on your ${nailName(s.nail)}. Paint another nail and I’ll suggest again.`;
    c.mood = 'delighted'; c.moodUntil = Date.now() + DESIGN.consultant.delightedMs;
  } else {
    c.reply = `Done: ${findColour(s.colour).name} on your ${nailName(s.nail)}.`;
    c.mood = 'neutral';
  }
  state.message = 'Suggestion painted. Pick another nail or colour.';
}
function sayNo() {                                // 3 · Say no
  const c = state.consultant, s = c.suggestion;
  if (!s) return;
  c.turn += 1;
  if (remembers()) {
    if (!c.rejected.includes(s.colour)) c.rejected.push(s.colour);   // hafızaya yazılır
    c.streak += 1;
  }
  makeSuggestion(s.from);
  state.message = remembers() ? 'She noted your no.' : 'She replied.';
}
function setCondition(cond) {
  if (!['generic', 'adaptive'].includes(cond) || state.consultant.condition === cond) return;
  state.consultant.condition = cond;
  resetAll();
  state.message = cond === 'generic' ? 'A · She forgets: every reply starts from zero. Fresh start.' : 'B · She remembers your no’s. Fresh start.';
}
function addCharm(charmId) {                      // süs: sıradaki boş konuma eklenir
  if (!findCharm(charmId)) return;
  const list = state.nails[state.selectedNail].decorations;
  const free = DESIGN.charmPositions.find(p => !list.some(d => d.position === p));
  if (!free) { state.message = 'This nail already has 3 charms. Remove one first.'; return; }
  list.push({ charm: charmId, position: free });
  state.message = `${findCharm(charmId).name} added to your ${nailName(state.selectedNail)}.`;
}
function removeLastCharm() {
  const list = state.nails[state.selectedNail].decorations;
  if (list.length) { list.pop(); state.message = 'Last charm removed.'; }
  else state.message = 'No charms on this nail.';
}
function resetAll() {
  state.nails = Array.from({ length: DESIGN.nails.length }, makeNail);
  state.selectedNail = 0;
  const c = state.consultant;
  Object.assign(c, { rejected: [], streak: 0, suggestion: null, turn: 0, moodUntil: 0,
    mood: remembers() ? 'friendly' : 'neutral',
    reply: remembers() ? 'Hi! I’m your nail artist. Paint a nail and I’ll suggest a colour for the next one.' : 'Hi. Paint a nail and I’ll suggest a colour.' });
}

// =====================================================================
// 5) OUTPUT — arayüzü durumdan çizer
// =====================================================================
const $ = id => document.getElementById(id);
function button(cls, html, label, onClick) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = cls; b.innerHTML = html; b.setAttribute('aria-label', label);
  b.addEventListener('click', onClick);
  return b;
}
function renderNails() {
  const root = $('nailSlots'); root.replaceChildren();
  const s = state.consultant.suggestion;
  state.nails.forEach((nail, i) => {
    const L = DESIGN.nails[i];
    const b = button('nail', '', `${L.name}: ${findColour(nail.colour).name}, ${nail.shape}, ${nail.decorations.length} charms. Select nail.`, () => {
      state.selectedNail = i; state.message = `${L.name} selected. Pick a colour.`; render();
    });
    b.style.left = L.x + '%'; b.style.top = L.y + '%';
    b.style.transform = `translate(-50%, -50%) rotate(${L.rotation}deg)`;
    b.style.setProperty('--nail-colour', findColour(nail.colour).hex);
    b.style.width = DESIGN.nailWidthPx + 'px'; b.style.height = DESIGN.nailHeightPx + 'px';
    b.dataset.shape = nail.shape;
    b.classList.toggle('selected', i === state.selectedNail);
    b.classList.toggle('suggested', !!s && s.nail === i);           // önerinin gideceği tırnak
    if (s && s.nail === i) b.style.setProperty('--suggest-colour', findColour(s.colour).hex);
    b.setAttribute('aria-pressed', String(i === state.selectedNail));
    nail.decorations.forEach(d => { const m = document.createElement('span'); m.className = 'charm'; m.dataset.position = d.position; m.textContent = findCharm(d.charm).symbol; b.append(m); });
    root.append(b);
  });
  $('selectedLabel').textContent = 'PAINTING: ' + nailName(state.selectedNail).toUpperCase();
}
function renderPalette() {
  const root = $('colourOptions'); root.replaceChildren();
  const nail = state.nails[state.selectedNail], c = state.consultant;
  DESIGN.colours.forEach(col => {
    const no = remembers() && c.rejected.includes(col.id);
    const b = button('swatch' + (no ? ' refused' : ''), '', col.name + (no ? ' (you said no to this)' : ''), () => { paint(col.id); render(); });
    b.style.setProperty('--swatch', col.hex);
    b.classList.toggle('active', nail.colour === col.id);
    b.setAttribute('aria-pressed', String(nail.colour === col.id)); b.title = col.name;
    root.append(b);
  });
}
function renderExtras() {
  const nail = state.nails[state.selectedNail];
  const shapes = $('shapeOptions'); shapes.replaceChildren();
  DESIGN.shapes.forEach(sh => {
    const b = button('choice', sh.name, sh.name, () => { nail.shape = sh.id; state.message = `${sh.name} shape on your ${nailName(state.selectedNail)}.`; render(); });
    b.classList.toggle('active', nail.shape === sh.id); b.setAttribute('aria-pressed', String(nail.shape === sh.id)); shapes.append(b);
  });
  const charms = $('charmOptions'); charms.replaceChildren();
  DESIGN.charms.forEach(ch => {
    charms.append(button('choice charm-choice', `<span class="charm-icon">${ch.symbol}</span><span>${ch.name}</span>`, `Add ${ch.name} charm`, () => { addCharm(ch.id); render(); }));
  });
}
function faceSVG(moodKey) {
  const M = DESIGN.moods[moodKey], ink = '#5a3c52', cx = 60, ey = 74;
  const eyes = {
    dot: `<circle cx="${cx - 13}" cy="${ey}" r="5" fill="${ink}"/><circle cx="${cx + 13}" cy="${ey}" r="5" fill="${ink}"/>`,
    raised: `<circle cx="${cx - 13}" cy="${ey}" r="5" fill="${ink}"/><circle cx="${cx + 13}" cy="${ey}" r="6.5" fill="${ink}"/><path d="M${cx + 5} ${ey - 15} q9 -8 18 -1" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    happy: `<path d="M${cx - 20} ${ey + 2} q7 -9 14 0 M${cx + 6} ${ey + 2} q7 -9 14 0" stroke="${ink}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`
  }[M.eyes];
  const my = 94;
  const mouth = {
    smile: `<path d="M${cx - 9} ${my} q9 8 18 0" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    o: `<ellipse cx="${cx + 3}" cy="${my + 2}" rx="4.5" ry="5.5" fill="${ink}"/>`,
    open: `<path d="M${cx - 10} ${my - 2} q10 14 20 0 z" fill="${ink}"/>`,
    line: `<path d="M${cx - 8} ${my + 1} h16" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`
  }[M.mouth];
  const blush = M.blush ? `<ellipse cx="${cx - 22}" cy="${ey + 12}" rx="7" ry="4" fill="#f3a3bd" opacity=".85"/><ellipse cx="${cx + 22}" cy="${ey + 12}" rx="7" ry="4" fill="#f3a3bd" opacity=".85"/>` : '';
  const extra = M.extra === '?' ? `<text x="96" y="30" font-size="28" font-family="Georgia" fill="#7a5bb5">?</text>`
    : M.extra === '✦' ? `<text x="96" y="30" font-size="22" fill="#e2a23a">✦</text><text x="8" y="50" font-size="14" fill="#e2a23a">✦</text>` : '';
  return `<svg viewBox="0 0 124 150" width="124" height="150"><g class="head" transform="rotate(${M.tilt} 60 74)">
    <circle cx="60" cy="24" r="16" fill="${ink}"/>
    <circle cx="60" cy="74" r="40" fill="#f6d2bf" stroke="${ink}" stroke-width="3"/>
    <path d="M20 70 q4 -40 40 -40 q36 0 40 40 q-12 -21 -40 -19 q-28 -2 -40 19z" fill="${ink}"/>
    <path d="M88 34 l13 -8" stroke="#f17cb3" stroke-width="6" stroke-linecap="round"/>
    ${eyes}${mouth}${blush}</g>${extra}
    <path d="M30 130 q30 -13 60 0 v20 h-60z" fill="#f17cb3"/></svg>`;
}
function renderArtist() {
  const c = state.consultant;
  if (c.mood === 'delighted' && Date.now() > c.moodUntil) c.mood = 'friendly';
  $('artistFace').innerHTML = faceSVG(c.mood);
  $('artistFace').dataset.mood = c.mood;
  $('speech').textContent = c.reply;
  $('mood').textContent = DESIGN.moods[c.mood].label;
  $('mood').dataset.mood = c.mood;
  $('answer').hidden = !c.suggestion;
  const memory = $('memory');
  if (!remembers()) {
    memory.innerHTML = '<span class="mem-label">A · She forgets: she does not keep your no’s.</span>';
  } else if (!c.rejected.length) {
    memory.innerHTML = '<span class="mem-label">She remembers you said no to: <i>nothing yet</i></span>';
  } else {
    memory.innerHTML = '<span class="mem-label">She remembers you said no to:</span>' +
      c.rejected.map(id => `<span class="mem-item"><span class="swatch-mini refused" style="--swatch:${findColour(id).hex}"></span>${findColour(id).name}</span>`).join('');
  }
  document.querySelectorAll('[data-condition]').forEach(b => {
    const on = b.dataset.condition === c.condition;
    b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on));
  });
}
function render() {
  renderNails(); renderPalette(); renderExtras(); renderArtist();
  $('feedback').textContent = state.message;
  // Dar ekranda manikürcü paletin altında kalır: boyayınca cevabı göstermek için ona kaydır
  if (state.scrollToArtist && window.innerWidth < 850) {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('artistTitle').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }
  state.scrollToArtist = false;
}
// sevinçli yüz bir süre sonra normale döner
setInterval(() => { const c = state.consultant; if (c.mood === 'delighted' && Date.now() > c.moodUntil) renderArtist(); }, 500);

// ---- başlat ----
bindInput();
render();
