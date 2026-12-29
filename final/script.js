// =============================================================
// Tomorrow's Front Page — script.js
// Sıra: DESIGN (kurallar ve sayılar) → STATE (durum) → INPUT (girdiler)
//       → RULE (kural: seçimlerden haberi kurmak) → OUTPUT (gazeteyi çizmek)
// Kullanıcı hiçbir şey yapmazsa gazete boş kalır (sıfır katılım hâli).
// =============================================================
import { drawScene, ZONES, SCENE_W, SCENE_H } from "./scene.js";

// ---------- DESIGN: bütün kurallar ve sayılar burada ----------
const DESIGN = {
  // Kadraj (frame)
  FRAME_RATIO: 16 / 9,     // gazete fotoğrafının oranı
  FRAME_START_W: 400,      // ilk kadraj genişliği (sahne 800 birim genişliğinde)
  FRAME_MIN_W: 220,        // en dar kadraj: tek bir şeye odaklanır
  FRAME_MAX_W: 800,        // en geniş kadraj: bütün meydan
  MOVE_STEP: 20,           // ok tuşuyla bir adım
  MOVE_STEP_FAST: 60,      // Shift + ok tuşu
  ZOOM_STEP: 1.15,         // + / − ile ne kadar büyür ya da küçülür
  WIDE_FRAME: 0.85,        // kadraj sahnenin %85'inden genişse "geniş bakış" sayılır
  SEEN: 0.35,              // bir unsurun kadrajda "görüldü" sayılması için ne kadarı içeride olmalı
  CROP_WEIGHT: 1.5,        // kadrajın tona etkisi (kelime ve tanığa göre)

  // Kelime: manşetin öznesi ve tona etkisi (eksi = sıcak, artı = alarm)
  WORDS: {
    celebrate: { tone: -2,  subject: "Thousands celebrate" },
    gather:    { tone: 0,   subject: "Crowds gather" },
    panic:     { tone: 1.5, subject: "Panic spreads" },
    riot:      { tone: 2.5, subject: "Riot breaks out" },
  },

  // Tanıklar: söz, kim, tona etkisi ve haberde hangi gerçeği taşıdığı
  WITNESSES: [
    { id: "selin", quote: "It was the most beautiful night this city has had in years.", who: "Selin, 24, student", tone: -1, covers: ["singing"],
      close: "For many in the square, the night ended in song." },
    { id: "mert", quote: "I heard a bang and everyone started running.", who: "Mert, shop owner", tone: 1, covers: ["bang"],
      close: "Shop owners near the quay say they want answers." },
    { id: "deniz", quote: "We were just singing. Then the smoke came.", who: "Deniz, street musician", tone: 0, covers: ["singing", "bang"],
      close: "Musicians who played in the square say they hope to return." },
    { id: "city", quote: "Police were called at 23:40.", who: "Port Lira City Hall", tone: 0.5, covers: ["police"],
      close: "City Hall said it would review the night's events." },
  ],

  // Gerçekler: her okur için aynı. zone = fotoğrafta hangi unsura bağlı olduğu.
  FACTS: [
    { id: "fireworks", zone: "fireworks", text: "Fireworks began over the harbour at 23:30." },
    { id: "singing",   zone: "crowd",     text: "People were singing in the square." },
    { id: "bang",      zone: "smoke",     text: "At 23:39 there was a loud bang near the quay, and smoke spread." },
    { id: "barrier",   zone: "barrier",   text: "A barrier fell and people moved to the side streets." },
    { id: "police",    zone: "police",    text: "Police were called at 23:40. No one was seriously hurt." },
  ],

  // Manşetteki ayrıntı: kadrajda en çok yer kaplayan unsura göre
  DETAIL: {
    fireworks: "under the fireworks",
    crowd: "in the harbour square",
    smoke: "as smoke fills the quay",
    police: "as police arrive",
    barrier: "as barriers fall",
    wide: "on a night of fireworks and smoke",
  },
  CAPTION: {
    fireworks: "fireworks over the harbour",
    crowd: "the crowd under the string lights",
    smoke: "smoke drifting across the quay",
    police: "police lights",
    barrier: "a fallen barrier",
  },

  // Ton → haberin ruh hâli. max: o ruh hâline düşmek için tonun üst sınırı.
  MOODS: [
    { id: "joy",   max: -3,  week: "festival" },
    { id: "warm",  max: -1,  week: "festival" },
    { id: "mixed", max: 1.5, week: "paused" },
    { id: "tense", max: 3.5, week: "closed" },
    { id: "alarm", max: Infinity, week: "closed" },
  ],
  PREFIX: { joy: "A night to remember: ", alarm: "Chaos at the harbour: " },
  DECK: {
    joy:   "Music, lights and a crowd that stayed until midnight.",
    warm:  "A long night by the water, with a few loud moments.",
    mixed: "A night of fireworks and smoke leaves the city with questions.",
    tense: "A loud bang and thick smoke send people towards the side streets.",
    alarm: "Police are called as the crowd scatters and barriers fall.",
  },
  BODY: {
    joy:   ["Port Lira's harbour square filled last night as thousands came for the last fireworks of the holidays. Families, students and street musicians stayed long after the final burst.",
            "Cafés along the quay stayed open past midnight, and many people lingered by the water until the early hours."],
    warm:  ["The harbour square was full last night for the holiday fireworks. A loud bang near the quay surprised some, but most stayed on to watch.",
            "By midnight the crowd was singing again under the string lights."],
    mixed: ["Fireworks and smoke filled the harbour square last night. Some people say they heard a bang; others say they heard only music.",
            "What happened near the quay at 23:39 is still not clear, and the city is asking."],
    tense: ["A loud bang and thick smoke sent people towards the side streets late last night. Witnesses said a barrier was knocked over in the rush.",
            "Many left the square before midnight, and several cafés closed early."],
    alarm: ["A bang, smoke and a falling barrier turned the harbour square into chaos last night. People ran towards the side streets as police were called.",
            "Blue and red lights could be seen along the quay for more than an hour."],
  },
  // One week later: haberin şehri nasıl değiştirdiği
  WEEK: {
    festival: "Harbour Nights is extended for another week.",
    paused: "The fireworks are paused while the city decides.",
    closed: "The harbour square is now closed at night.",
  },
  STORAGE_KEY: "frontpage.lastEdition", // önceki okurun gazetesi (sadece bu tarayıcıda)
  DATE: "Wednesday, 6 January 2027",
};

// ---------- STATE: okurun o anki seçimleri ----------
const startCrop = () => {
  const w = DESIGN.FRAME_START_W, h = w / DESIGN.FRAME_RATIO;
  return { x: (SCENE_W - w) / 2, y: (SCENE_H - h) / 2, w, h };
};
let state = { crop: startCrop(), framed: false, word: null, witness: null, printed: false };
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- elements ----------
const $ = id => document.getElementById(id);
const source = $("source"), frame = $("frame"), paper = $("paper");

// ---------- INPUT: kadraj (sürükleme, tekerlek, klavye, düğmeler), kelime, tanık ----------
function setCrop(next, byUser = true) {
  const w = Math.min(DESIGN.FRAME_MAX_W, Math.max(DESIGN.FRAME_MIN_W, next.w));
  const h = w / DESIGN.FRAME_RATIO;
  const x = Math.min(SCENE_W - w, Math.max(0, next.x));
  const y = Math.min(SCENE_H - h, Math.max(0, next.y));
  state.crop = { x, y, w, h };
  if (byUser) state.framed = true;
  render();
}
function zoom(factor) {
  const c = state.crop, w = c.w / factor, h = w / DESIGN.FRAME_RATIO;
  setCrop({ x: c.x + (c.w - w) / 2, y: c.y + (c.h - h) / 2, w }); // zoom around the centre of the frame
}

let drag = null;
frame.addEventListener("pointerdown", e => {
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, start: { ...state.crop } };
  frame.setPointerCapture(e.pointerId);
});
frame.addEventListener("pointermove", e => {
  if (!drag || e.pointerId !== drag.id) return;
  const scale = SCENE_W / source.clientWidth; // screen pixels → scene units
  setCrop({ ...drag.start, x: drag.start.x + (e.clientX - drag.x) * scale, y: drag.start.y + (e.clientY - drag.y) * scale });
});
const endDrag = () => { drag = null; };
frame.addEventListener("pointerup", endDrag);
frame.addEventListener("pointercancel", endDrag);
source.addEventListener("wheel", e => { e.preventDefault(); zoom(e.deltaY < 0 ? DESIGN.ZOOM_STEP : 1 / DESIGN.ZOOM_STEP); }, { passive: false });
frame.addEventListener("keydown", e => {
  const step = e.shiftKey ? DESIGN.MOVE_STEP_FAST : DESIGN.MOVE_STEP, c = state.crop;
  const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
  if (moves[e.key]) { e.preventDefault(); setCrop({ ...c, x: c.x + moves[e.key][0], y: c.y + moves[e.key][1] }); }
  else if (e.key === "+" || e.key === "=") { e.preventDefault(); zoom(DESIGN.ZOOM_STEP); }
  else if (e.key === "-" || e.key === "_") { e.preventDefault(); zoom(1 / DESIGN.ZOOM_STEP); }
});
$("zoomIn").addEventListener("click", () => zoom(DESIGN.ZOOM_STEP));
$("zoomOut").addEventListener("click", () => zoom(1 / DESIGN.ZOOM_STEP));

function choose(kind, value) {
  state[kind] = value;
  $("printNote").textContent = "";
  render();
}

$("print").addEventListener("click", () => {
  const missing = [];
  if (!state.framed) missing.push(["step1", "frame the photo"]);
  if (!state.word) missing.push(["step2", "choose a word"]);
  if (!state.witness) missing.push(["step3", "pick a witness"]);
  ["step1", "step2", "step3"].forEach(id => $(id).classList.remove("missing"));
  if (missing.length) {
    missing.forEach(([id]) => $(id).classList.add("missing"));
    $("printNote").textContent = "Before the press runs: " + missing.map(m => m[1]).join(", ") + ".";
    return;
  }
  printEdition();
});
$("newEdition").addEventListener("click", () => {
  state = { crop: startCrop(), framed: false, word: null, witness: null, printed: false };
  document.body.className = "composing";
  $("after").hidden = true; $("desk").hidden = false; $("compare").hidden = true;
  render();
  window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
});

// ---------- RULE: seçimlerden haberi kurmak ----------
// Kadrajın her unsurla örtüşmesini ölçer.
// share: kadrajın ne kadarını o unsur kaplıyor. seen: unsurun ne kadarı kadrajda.
function measure(crop) {
  const area = crop.w * crop.h;
  return ZONES.map(z => {
    const ox = Math.max(0, Math.min(crop.x + crop.w, z.x + z.w) - Math.max(crop.x, z.x));
    const oy = Math.max(0, Math.min(crop.y + crop.h, z.y + z.h) - Math.max(crop.y, z.y));
    const overlap = ox * oy;
    return { id: z.id, tone: z.tone, share: overlap / area, seen: overlap / (z.w * z.h) };
  });
}

function buildEdition(s) {
  const parts = measure(s.crop);
  const wide = s.crop.w >= SCENE_W * DESIGN.WIDE_FRAME;
  const dominant = parts.reduce((a, b) => (b.share > a.share ? b : a));
  const cropTone = parts.reduce((sum, p) => sum + p.tone * p.share, 0) * DESIGN.CROP_WEIGHT * (wide ? 0.4 : 1);
  const word = s.word ? DESIGN.WORDS[s.word] : null;
  const witness = DESIGN.WITNESSES.find(w => w.id === s.witness) || null;
  const tone = cropTone + (word ? word.tone : 0) + (witness ? witness.tone : 0);
  const mood = DESIGN.MOODS.find(m => tone <= m.max);

  const seen = parts.filter(p => p.seen >= DESIGN.SEEN).map(p => p.id);
  const detail = DESIGN.DETAIL[wide ? "wide" : dominant.id];
  let headline = null;
  if (word) {
    const prefix = s.witness ? DESIGN.PREFIX[mood.id] || "" : "";
    headline = prefix ? prefix + word.subject.charAt(0).toLowerCase() + word.subject.slice(1) + " " + detail : word.subject + " " + detail;
  }
  const capParts = seen.length ? seen.map(id => DESIGN.CAPTION[id]) : [DESIGN.CAPTION[dominant.id]];
  const caption = sentence(capParts) + ", 23:39.";
  const covered = new Set([...DESIGN.FACTS.filter(f => seen.includes(f.zone)).map(f => f.id), ...(witness ? witness.covers : [])]);
  const leftOut = DESIGN.FACTS.filter(f => !covered.has(f.id)).map(f => f.text);
  return {
    headline, mood: mood.id, week: mood.week, tone: Math.round(tone * 10) / 10,
    deck: DESIGN.DECK[mood.id], body: [...DESIGN.BODY[mood.id], witness ? witness.close : ""],
    caption, crop: { ...s.crop }, quote: witness ? witness.quote : null, who: witness ? witness.who : null,
    leftOut, seen, wide, word: s.word, witness: s.witness,
  };
}
const sentence = list => {
  const s = list.length > 1 ? list.slice(0, -1).join(", ") + " and " + list[list.length - 1] : list[0];
  return s.charAt(0).toUpperCase() + s.slice(1);
};

// ---------- OUTPUT: masa, gazete, bir hafta sonrası, karşılaştırma ----------
function headSize(text) {
  const n = text ? text.length : 0;
  return n < 36 ? 46 : n < 52 ? 40 : n < 68 ? 34 : 30;
}
const lines = n => '<div class="gap line"></div>'.repeat(n);

function paperHTML(ed, opts = {}) {
  const { live = false, idPrefix = "p" } = opts;
  const date = `<div class="dateline"><span>Port Lira · No. 4.812</span><span>${DESIGN.DATE}</span>${opts.printed ? '<span class="printed-mark">✓ Printed</span>' : "<span>Price 10 L</span>"}</div>`;
  const mast = `<div class="mast">The Harbour Herald</div>${date}`;
  if (!ed) {
    return `${mast}<div class="gap" style="height:44px;margin:18px 0 10px"></div><div class="gap" style="height:44px;width:70%;margin-bottom:18px"></div>
      <div class="gap" style="aspect-ratio:16/9"></div>
      <p class="blank-note">Tomorrow's front page<br>has not been written yet.</p>
      <div class="cols"><div>${lines(8)}</div><div>${lines(8)}</div></div>`;
  }
  const photo = live && !state.framed
    ? `<div class="gap" style="aspect-ratio:16/9"></div>`
    : `<div class="photo">${drawScene(idPrefix + Math.random().toString(36).slice(2, 7), `${ed.crop.x} ${ed.crop.y} ${ed.crop.w} ${ed.crop.h}`)}</div>`;
  const head = ed.headline ? `<h2 class="head" style="--hs:${headSize(ed.headline)}">${ed.headline}</h2>` : `<div class="gap" style="height:44px;margin:18px 0 18px;width:85%"></div>`;
  const full = Boolean(ed.quote);
  return `${mast}${head}
    ${full ? `<p class="deck">${ed.deck}</p>` : '<div class="gap" style="height:22px;width:70%;margin:0 0 14px"></div>'}
    ${photo}
    <p class="cap">${state.framed || !live ? ed.caption : "&nbsp;"}</p>
    <div class="cols">
      <div>${full ? ed.body.slice(0, 2).map(t => `<p>${t}</p>`).join("") : lines(7)}</div>
      <div>${full ? `<blockquote class="pull">“${ed.quote}”<b>${ed.who}</b></blockquote><p>${ed.body[2]}</p>` : '<div class="gap" style="height:70px;margin:0 0 12px"></div>' + lines(3)}</div>
    </div>
    ${opts.printed ? `<p class="left-out"><b>Not in this story</b>${ed.leftOut.length ? ed.leftOut.join(" ") : "Every fact made it in."}</p>` : ""}`;
}

function renderDesk() {
  const c = state.crop;
  Object.assign(frame.style, { left: c.x / SCENE_W * 100 + "%", top: c.y / SCENE_H * 100 + "%", width: c.w / SCENE_W * 100 + "%", height: c.h / SCENE_H * 100 + "%" });
  frame.classList.toggle("idle", !state.framed);
  document.querySelectorAll("[data-word]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.word === state.word)));
  document.querySelectorAll("[data-witness]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.witness === state.witness)));
  if (state.framed) {
    const ed = buildEdition(state);
    $("inFrame").innerHTML = ed.wide ? "In your frame: <b>the whole square</b>." : "In your frame: <b>" + (ed.seen.length ? ed.seen.join(" · ") : "the edge of things") + "</b>.";
  } else $("inFrame").textContent = "Nothing framed yet.";
}

function render() {
  renderDesk();
  if (state.printed) return;
  const started = state.framed || state.word || state.witness;
  paper.innerHTML = paperHTML(started ? buildEdition(state) : null, { live: true });
}

function printEdition() {
  const ed = buildEdition(state);
  state.printed = true;
  let last = null;
  try { last = JSON.parse(localStorage.getItem(DESIGN.STORAGE_KEY)); } catch (err) { last = null; }
  try { localStorage.setItem(DESIGN.STORAGE_KEY, JSON.stringify(ed)); } catch (err) { /* storage may be blocked: the work still prints */ }

  paper.innerHTML = paperHTML(ed, { printed: true });
  document.body.className = "printed";
  $("desk").hidden = true;
  $("after").hidden = false;
  $("weekArt").innerHTML = drawScene("wk", undefined, ed.week);
  $("weekHead").textContent = DESIGN.WEEK[ed.week];

  $("compare").hidden = false;
  $("compareSub").textContent = last
    ? "The last reader on this computer printed the page on the left. You printed the one on the right."
    : "You are the first reader on this computer. The next reader will see their page next to yours.";
  $("pair").innerHTML = `
    <div><p class="tag">The last reader</p>${last ? `<article class="paper">${paperHTML(last, { printed: true, idPrefix: "l" })}</article>` : '<div class="empty-slot">No one has printed here before you.</div>'}</div>
    <div><p class="tag">You</p><article class="paper">${paperHTML(ed, { printed: true, idPrefix: "y" })}</article></div>`;
  $("after").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
}

// ---------- start ----------
$("sourceArt").innerHTML = drawScene("src");
$("factList").innerHTML = DESIGN.FACTS.map(f => `<li>${f.text}</li>`).join("");
$("words").innerHTML = Object.keys(DESIGN.WORDS).map(w => `<button type="button" class="chip" data-word="${w}" aria-pressed="false">${w}</button>`).join("");
$("witnesses").innerHTML = DESIGN.WITNESSES.map(w => `<button type="button" class="q" data-witness="${w.id}" aria-pressed="false">“${w.quote}”<b>${w.who}</b></button>`).join("");
document.querySelectorAll("[data-word]").forEach(b => b.addEventListener("click", () => choose("word", b.dataset.word)));
document.querySelectorAll("[data-witness]").forEach(b => b.addEventListener("click", () => choose("witness", b.dataset.witness)));
render();
