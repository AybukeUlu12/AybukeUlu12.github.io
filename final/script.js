// =============================================================
// Tomorrow's Front Page — script.js
// Sıra: DESIGN (kurallar ve metinler) → STATE (durum) → INPUT (girdiler)
//       → RULE (seçimlerden haberi kurmak) → OUTPUT (gazete, sonrası, karşılaştırma)
// Kullanıcı hiçbir şey yapmazsa gazete boş kalır (sıfır katılım hâli).
//
// PREMISE'LER (README.md ve RATIONALE.md ile aynı):
//   AGENCY      — okur neyi değiştirebilir? Kadraj, kelime, tanık ve ilk cümle.
//                 Kodda: "PREMISE · AGENCY" yazan yerler (INPUT ve RULE).
//   RECIPROCITY — iş nasıl cevap verir? Manşet anında yeniden yazılır, değişen kelimeler parlar,
//                 basınca kadrajın dışı açılır, rakip gazete tersini basar, bir hafta sonra şehir değişir.
//                 Kodda: "PREMISE · RECIPROCITY" yazan yerler (OUTPUT).
// =============================================================
import { drawPhoto, ZONES, SCENE_W, SCENE_H, PHOTO_SRC } from "./photo.js?v=14";
import { sound } from "./sound.js?v=14";
window.__sound = sound; // test için: tarayıcı konsolunda __sound.levels() ses düzeylerini gösterir

// ---------- DESIGN: bütün kurallar, sayılar ve metin parçaları burada ----------
const DESIGN = {
  // Kadraj
  FRAME_RATIO: 16 / 9,
  FRAME_START_W: 760,      // ilk kadraj genişliği (fotoğraf 1536 piksel)
  FRAME_MIN_W: 400,        // en dar kadraj: tek bir şeye odaklanır
  FRAME_MAX_W: 1536,       // en geniş kadraj: bütün meydan
  MOVE_STEP: 40,           // ok tuşuyla bir adım
  MOVE_STEP_FAST: 120,     // Shift + ok tuşu
  ZOOM_STEP: 1.15,
  WIDE_FRAME: 0.85,        // kadraj fotoğrafın %85'inden genişse "geniş bakış"
  SEEN: 0.35,              // bir unsurun "görüldü" sayılması için ne kadarı kadrajda olmalı
  CROP_WEIGHT: 1.5,        // kadrajın tona etkisi
  MAX_SCENE_SENTENCES: 3,  // 2. paragrafta en fazla kaç unsur cümlesi

  // 2 · Kelime: bir kaydırma çubuğunda soldan sağa (sıcak → alarm). Sıra önemli: çubuğun konumu = sıra.
  // tone: haberi itme yönü (eksi = sıcak, artı = alarm), subject: manşetin öznesi, clause: ilk cümledeki hâli
  WORDS: {
    celebrate: { label: "a celebration", tone: -2.5, subject: "Thousands celebrate",  clause: "thousands celebrated in the square" },
    gather:    { label: "a gathering",   tone: -0.5, subject: "Crowds gather",        clause: "crowds gathered in the square" },
    commotion: { label: "a commotion",   tone: 1,    subject: "Commotion erupts",     clause: "a commotion broke out near the quay" },
    panic:     { label: "panic",         tone: 2,    subject: "Panic spreads",        clause: "panic spread through the crowd" },
    riot:      { label: "a riot",        tone: 3,    subject: "Riot breaks out",      clause: "a riot broke out on the quay" },
  },

  // Rakip gazete: aynı gece, aynı fotoğraf. Okurun haberine bakar ve tam tersini basar.
  RIVAL: {
    name: "The Evening Courier",
    warm:  { crop: { x: 30,  y: 110, w: 900 }, word: "celebrate", witness: "selin", lead: "fireworks" }, // havai fişek + kalabalık
    alarm: { crop: { x: 960, y: 300, w: 576 }, word: "riot",      witness: "post",  lead: "bang" },      // duman + polis + kaçanlar
  },

  // 3 · Tanıklar: söz, kim, tona etkisi, habere taşıdığı gerçekler ve ses tonuna göre ek cümle
  WITNESSES: [
    { id: "selin",   quote: "It was the most beautiful night this city has had in years.", tilt: "calms the story", who: "Selin, 24, student", tone: -1.2, covers: ["singing"],
      after: { warm: "She stayed until the last song.", alarm: "She says she left before the smoke reached the square." } },
    { id: "emma",    quote: "I thought the bang was part of the show.", tilt: "a little calmer", who: "Emma, a visitor from Lyon", tone: -0.5, covers: ["bang", "fireworks"],
      after: { warm: "She was still filming when the music started again.", alarm: "Only later did she realise people were running." } },
    { id: "deniz",   quote: "We were just singing. Then the smoke came.", tilt: "keeps it neutral", who: "Deniz, street musician", tone: 0, covers: ["singing", "bang"],
      after: { warm: "His band played on for another hour.", alarm: "His band packed up and left their instruments behind." } },
    { id: "mert",    quote: "I heard a bang and everyone started running.", tilt: "a little more alarming", who: "Mert, shop owner", tone: 1, covers: ["bang"],
      after: { warm: "He says the square calmed down within minutes.", alarm: "He closed his shutters and waited inside." } },
    { id: "kaya",    quote: "We moved people away from the quay for their safety.", tilt: "more alarming", who: "Officer Kaya, Port Lira Police", tone: 1.5, covers: ["police", "barrier"],
      after: { warm: "Officers left the square shortly after midnight.", alarm: "Officers stayed on the quay until the early hours." } },
    { id: "post",    quote: "Something EXPLODED at the harbour?? Stay away!!", tilt: "much more alarming", who: "a post shared 4,000 times overnight", tone: 2.2, covers: [],
      after: { warm: "By morning, many replies said it was only fireworks.", alarm: "By morning, it had been shared across the country." } },
  ],

  // 4 · Haber neyle başlasın? Gerçekler her okur için aynı. zone = fotoğrafta bağlı olduğu unsur.
  FACTS: [
    { id: "fireworks", zone: "fireworks", label: "the fireworks", text: "Fireworks began over the harbour at 23:30.",
      lede: "Fireworks lit up Port Lira's harbour at 23:30 last night, and {clause}." },
    { id: "singing",   zone: "crowd",     label: "the singing", text: "People were singing in the square.",
      lede: "Songs filled the harbour square last night as {clause}." },
    { id: "bang",      zone: "smoke",     label: "the bang", text: "At 23:39 there was a loud bang near the quay, and smoke spread.",
      lede: "A loud bang shook the harbour at 23:39 last night, and {clause}." },
    { id: "barrier",   zone: ["barrier", "running"],   label: "the fallen barrier", text: "A barrier fell and people moved to the side streets.",
      lede: "A barrier came down on the quay last night as {clause}." },
    { id: "police",    zone: "police",    label: "the police call", text: "Police were called at 23:40. No one was seriously hurt.",
      lede: "Police were called to the harbour at 23:40 last night after {clause}." },
  ],

  // Manşetteki ayrıntı: kadrajda en çok yer kaplayan unsura göre
  DETAIL: {
    fireworks: "under the fireworks", crowd: "in the harbour square", smoke: "as smoke fills the quay",
    police: "as police arrive", barrier: "as barriers fall", running: "as people flee the quay", wide: "on a night of fireworks and smoke",
  },
  LABEL: { fireworks: "fireworks", crowd: "the crowd and the band", smoke: "smoke", police: "police lights", barrier: "a fallen barrier", running: "people running" },
  CAPTION: {
    fireworks: "fireworks over the harbour", crowd: "the crowd and the band under the string lights",
    smoke: "smoke drifting across the quay", police: "police lights", barrier: "a fallen barrier",
    running: "people hurrying away from the quay",
  },
  // 2. paragraf: kadrajda görünen her unsur için bir cümle, haberin tonuna göre üç hâli var
  SCENE: {
    fireworks: { warm: "Gold and pink fireworks burst over the water, and phones went up all along the quay.",
                 mixed: "Fireworks kept bursting over the water while the crowd looked around.",
                 alarm: "Even as fireworks kept exploding overhead, many people were looking for a way out." },
    crowd:     { warm: "Under the string lights, a street band played and families sang along.",
                 mixed: "Under the string lights, the music stopped, then started again.",
                 alarm: "Near the string lights, the music stopped and the crowd pressed together." },
    smoke:     { warm: "A cloud of smoke drifted across the quay, and some people stepped back to watch.",
                 mixed: "A cloud of smoke drifted across the quay, and no one seemed sure where it came from.",
                 alarm: "Thick smoke rolled across the quay, and people covered their faces." },
    police:    { warm: "A police car waited quietly at the edge of the square.",
                 mixed: "Blue and red lights flashed at the edge of the square.",
                 alarm: "Police lights flashed through the smoke as officers moved in." },
    barrier:   { warm: "A barrier was knocked over in the rush to see the show.",
                 mixed: "A barrier lay on the ground near the quay.",
                 alarm: "A barrier was torn down as people pushed to get out." },
    running:   { warm: "A few people wandered off towards the side streets.",
                 mixed: "Some people hurried away from the quay.",
                 alarm: "People ran from the quay towards the side streets." },
    none:      { warm: "The photo shows little of the square itself.", mixed: "The photo shows little of the square itself.", alarm: "The photo shows little of the square itself." },
  },

  // Ton → haberin ruh hâli. band: metinlerin hangi hâlinin kullanılacağı. week: bir hafta sonra.
  MOODS: [
    { id: "joy",   max: -3.5, band: "warm",  week: "festival" },
    { id: "warm",  max: -1,   band: "warm",  week: "festival" },
    { id: "mixed", max: 1.5,  band: "mixed", week: "paused" },
    { id: "tense", max: 4,    band: "alarm", week: "closed" },
    { id: "alarm", max: Infinity, band: "alarm", week: "closed" },
  ],
  // Testten sonra: seçimlerin manşeti nasıl yazdığını gösteren satırda haberin havası
  MOOD_WORDS: { joy: "a joyful story", warm: "a warm story", mixed: "a mixed story", tense: "a tense story", alarm: "an alarming story" },
  PREFIX: { joy: "A night to remember: ", alarm: "Chaos at the harbour: " },
  DECK: {
    joy:   "Music, lights and a crowd that stayed until midnight.",
    warm:  "A long night by the water, with a few loud moments.",
    mixed: "A night of fireworks and smoke leaves the city with questions.",
    tense: "A loud bang and thick smoke send people towards the side streets.",
    alarm: "Police are called as the crowd scatters and barriers fall.",
  },
  CLOSING: {
    joy:   "Cafés along the quay stayed open past midnight, and many people lingered by the water until the early hours.",
    warm:  "By midnight, most of the crowd was singing again.",
    mixed: "What happened near the quay at 23:39 is still not clear, and the city is asking.",
    tense: "Many left the square before midnight, and several cafés closed early.",
    alarm: "Blue and red lights could be seen along the quay for more than an hour.",
  },

  // Bir hafta sonra: meydan ve insanlar
  WEEK: {
    festival: "Harbour Nights is extended for another week.",
    paused: "The fireworks are paused while the city decides.",
    closed: "The harbour square is now closed at night.",
  },
  WEEK_ALT: {
    festival: "The harbour square one week later: paper lanterns, a band on the stage, families and children dancing, fireworks over the sea.",
    paused: "The harbour square one week later: almost empty, one musician alone on the stage, a few people at café tables, no fireworks.",
    closed: "The harbour square one week later: closed with a row of barriers and tape, a police car and one officer, the stage empty and café chairs stacked away.",
  },
  FATES: {
    selin: { festival: "Selin comes back every Friday with her friends.", paused: "Selin still talks about the fireworks. There have been none since.", closed: "Selin has not been back to the harbour at night." },
    emma:  { festival: "Emma tells everyone in Lyon to visit Port Lira.", paused: "Emma's videos of the fireworks get thirty likes.", closed: "Emma cancels her plan to come back next summer." },
    deniz: { festival: "Deniz now plays in the square every weekend.", paused: "Deniz plays only in the afternoons now.", closed: "Deniz no longer plays in the square. He is looking for work in another town." },
    mert:  { festival: "Mert's shop has its best week of the year.", paused: "Mert is still asking what the bang was.", closed: "Mert's shop is busier than ever: people come to see \"where it happened\"." },
    kaya:  { festival: "Officer Kaya is now on the festival team.", paused: "Officer Kaya writes a report that no one reads.", closed: "Officer Kaya guards an empty square every night." },
    post:  { festival: "The post is deleted after two days.", paused: "The post is still being shared.", closed: "The post has now been shared 40,000 times." },
  },
  DATE: "Wednesday, 6 January 2027",
  REVEAL_SECONDS: 2.6,                  // basınca fotoğrafın geri çekilme süresi
};

const WORD_IDS = Object.keys(DESIGN.WORDS); // çubuğun 0–4 konumları

// ---------- STATE ----------
const startCrop = () => {
  const w = DESIGN.FRAME_START_W, h = w / DESIGN.FRAME_RATIO;
  return { x: (SCENE_W - w) / 2, y: (SCENE_H - h) / 2, w, h };
};
const freshState = () => ({ crop: startCrop(), framed: false, word: null, witness: null, lead: null, printed: false });
let state = freshState();
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const $ = id => document.getElementById(id);
const source = $("source"), frame = $("frame"), paper = $("paper");

// ---------- INPUT ----------
// PREMISE · AGENCY: okurun elindeki dört karar. Her biri state'i değiştirir, gerisini RULE kurar.
// 1) Kadraj: okur neyi görecek? (sürükle, ok tuşları, + ve −)
function setCrop(next, byUser = true) {
  const w = Math.min(DESIGN.FRAME_MAX_W, Math.max(DESIGN.FRAME_MIN_W, next.w));
  const h = w / DESIGN.FRAME_RATIO;
  state.crop = { x: Math.min(SCENE_W - w, Math.max(0, next.x)), y: Math.min(SCENE_H - h, Math.max(0, next.y)), w, h };
  if (byUser) state.framed = true;
render();
}
function zoom(factor) {
  const c = state.crop, w = c.w / factor, h = w / DESIGN.FRAME_RATIO;
  setCrop({ x: c.x + (c.w - w) / 2, y: c.y + (c.h - h) / 2, w });
}
let drag = null;
frame.addEventListener("pointerdown", e => {
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, start: { ...state.crop } };
  frame.setPointerCapture(e.pointerId);
  sound.start();
});
frame.addEventListener("pointermove", e => {
  if (!drag || e.pointerId !== drag.id) return;
  const scale = SCENE_W / source.clientWidth;
  setCrop({ ...drag.start, x: drag.start.x + (e.clientX - drag.x) * scale, y: drag.start.y + (e.clientY - drag.y) * scale });
});
const endDrag = () => { drag = null; };
frame.addEventListener("pointerup", endDrag);
frame.addEventListener("pointercancel", endDrag);
source.addEventListener("wheel", e => { e.preventDefault(); zoom(e.deltaY < 0 ? DESIGN.ZOOM_STEP : 1 / DESIGN.ZOOM_STEP); }, { passive: false });
frame.addEventListener("keydown", e => {
  const step = e.shiftKey ? DESIGN.MOVE_STEP_FAST : DESIGN.MOVE_STEP, c = state.crop;
  const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
  if (moves[e.key]) { e.preventDefault(); sound.start(); setCrop({ ...c, x: c.x + moves[e.key][0], y: c.y + moves[e.key][1] }); }
  else if (e.key === "+" || e.key === "=") { e.preventDefault(); zoom(DESIGN.ZOOM_STEP); }
  else if (e.key === "-" || e.key === "_") { e.preventDefault(); zoom(1 / DESIGN.ZOOM_STEP); }
});
$("zoomIn").addEventListener("click", () => zoom(DESIGN.ZOOM_STEP));
$("zoomOut").addEventListener("click", () => zoom(1 / DESIGN.ZOOM_STEP));

// 2–4) Kelime, tanık, ilk cümle: aynı olguları hangi sözcükle, kimin sesiyle, nereden başlayarak anlatacağı
function choose(kind, value) {
  state[kind] = value;
  $("printNote").textContent = "";
  $(({ word: "step2", witness: "step3", lead: "step4" })[kind]).classList.remove("missing");
render();
}

$("print").addEventListener("click", () => {
  const missing = [];
  if (!state.framed) missing.push(["step1", "frame the photo"]);
  if (!state.word) missing.push(["step2", "choose a word"]);
  if (!state.witness) missing.push(["step3", "pick a witness"]);
  if (!state.lead) missing.push(["step4", "choose how the story opens"]);
  ["step1", "step2", "step3", "step4"].forEach(id => $(id).classList.remove("missing"));
  if (missing.length) {
    missing.forEach(([id]) => $(id).classList.add("missing"));
    $("printNote").textContent = "Before the press runs: " + missing.map(m => m[1]).join(", ") + ".";
    return;
  }
  printEdition();
});
// Sıradaki editör: basılan sayfa sadece bu oturumda hatırlanır (yenileyince sıfırlanır, hiçbir şey kaydedilmez)
let lastPrinted = null, beforeYou = null;
function nextEditor() {
  beforeYou = lastPrinted;
  $("turnNote").hidden = !beforeYou;
  state = freshState();
  previous = {};
  document.body.className = "composing";
  $("after").hidden = true; $("desk").hidden = false; $("compare").hidden = true;
render();
  window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
}
$("newEdition").addEventListener("click", nextEditor);
$("nextEditor2").addEventListener("click", nextEditor);

// ---------- RULE: seçimlerden haberi kurmak ----------
// PREMISE · AGENCY: okurun seçimleri haberin anlamını belirler. Olgular (DESIGN.FACTS) hiç değişmez;
// değişen, kadrajın içinde kalanlar, kelimenin ve tanığın tonu, ve buna göre seçilen cümlelerdir.
function measure(crop) {
  const area = crop.w * crop.h;
  return ZONES.map(z => {
    const ox = Math.max(0, Math.min(crop.x + crop.w, z.x + z.w) - Math.max(crop.x, z.x));
    const oy = Math.max(0, Math.min(crop.y + crop.h, z.y + z.h) - Math.max(crop.y, z.y));
    const overlap = ox * oy;
    return { id: z.id, tone: z.tone, share: overlap / area, seen: overlap / (z.w * z.h) };
  });
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const listing = list => (list.length > 1 ? list.slice(0, -1).join(", ") + " and " + list[list.length - 1] : list[0]);

function buildEdition(s) {
  const parts = measure(s.crop);
  const wide = s.crop.w >= SCENE_W * DESIGN.WIDE_FRAME;
  const dominant = parts.reduce((a, b) => (b.share > a.share ? b : a));
  const cropTone = parts.reduce((sum, p) => sum + p.tone * p.share, 0) * DESIGN.CROP_WEIGHT * (wide ? 0.4 : 1);
  const word = s.word ? DESIGN.WORDS[s.word] : null;
  const witness = DESIGN.WITNESSES.find(w => w.id === s.witness) || null;
  const lead = DESIGN.FACTS.find(f => f.id === s.lead) || null;
  const tone = cropTone + (word ? word.tone : 0) + (witness ? witness.tone : 0);
  const mood = DESIGN.MOODS.find(m => tone <= m.max);
  const band = mood.band;

  // Kadrajda görülenler, kadrajda ne kadar yer kapladıklarına göre sıralı
  const seen = parts.filter(p => p.seen >= DESIGN.SEEN).sort((a, b) => b.share - a.share).map(p => p.id);

  let headline = null;
  if (word) {
    const detail = DESIGN.DETAIL[wide ? "wide" : dominant.id];
    const prefix = s.witness ? DESIGN.PREFIX[mood.id] || "" : "";
    headline = prefix ? prefix + word.subject.charAt(0).toLowerCase() + word.subject.slice(1) + " " + detail : word.subject + " " + detail;
  }
  const lede = lead && word ? lead.lede.replace("{clause}", word.clause) : null;
  const sceneLines = (seen.length ? seen : ["none"]).slice(0, DESIGN.MAX_SCENE_SENTENCES).map(id => DESIGN.SCENE[id][band]);
  const caption = cap(listing((seen.length ? seen : [dominant.id]).map(id => DESIGN.CAPTION[id]))) + ", 23:39.";
  const covered = new Set([...DESIGN.FACTS.filter(f => [].concat(f.zone).some(z => seen.includes(z))).map(f => f.id), ...(witness ? witness.covers : []), ...(lead ? [lead.id] : [])]);
  const leftOut = DESIGN.FACTS.filter(f => !covered.has(f.id)).map(f => f.text);

  return {
    headline, lede, sceneLines, caption, leftOut, seen, wide, mood: mood.id, band, week: mood.week,
    deck: DESIGN.DECK[mood.id], closing: DESIGN.CLOSING[mood.id],
    quote: witness ? witness.quote : null, who: witness ? witness.who : null, witnessAfter: witness ? witness.after[band === "alarm" ? "alarm" : "warm"] : null,
    crop: { ...s.crop }, word: s.word, witness: s.witness, lead: s.lead, tone: Math.round(tone * 10) / 10, cropTone,
  };
}

// Rakip gazetenin seçimleri: okurun haberi alarma yakınsa rakip kutlama basar, sıcaksa alarm basar.
function rivalChoices(ed) {
  const side = ed.tone > 0 ? DESIGN.RIVAL.warm : DESIGN.RIVAL.alarm;
  const w = side.crop.w, h = w / DESIGN.FRAME_RATIO;
  return { crop: { x: side.crop.x, y: side.crop.y, w, h }, framed: true, word: side.word, witness: side.witness, lead: side.lead, printed: true };
}

// ---------- OUTPUT ----------
// PREMISE · RECIPROCITY: iş her karara cevap verir. Gazete anında yeniden yazılır (render),
// değişen parçalar parlar (flashChanges), basınca kadrajın dışı açılır, bir hafta sonrası ve
// rakip gazete gösterilir (printEdition). Okur, sonucu kendi seçiminin yarattığını görür.
const headSize = t => { const n = t ? t.length : 0; return n < 36 ? 46 : n < 52 ? 40 : n < 68 ? 34 : 30; };
const lines = n => '<div class="gap line"></div>'.repeat(n);
const k = (key, html, tag = "span") => `<${tag} data-k="${key}">${html}</${tag}>`; // değişince parlayan parçalar

function paperHTML(ed, opts = {}) {
  const { live = false, printed = false, mastName = "The Harbour Herald", issue = "No. 4.812", shaped = "This story was shaped by your choices." } = opts;
  const date = `<div class="dateline"><span>Port Lira · ${issue}</span><span>${DESIGN.DATE}</span>${printed ? '<span class="printed-mark">✓ Printed</span>' : "<span>Price 10 L</span>"}</div>`;
  const mast = `<div class="mast">${mastName}</div>${date}`;
  if (!ed) {
    return `${mast}<div class="gap" style="height:44px;margin:18px 0 10px"></div><div class="gap" style="height:44px;width:70%;margin-bottom:18px"></div>
      <div class="gap blank-photo"><p class="blank-note">Tomorrow's front page<br>has not been written yet.</p></div>
      <div class="cols" style="margin-top:16px"><div>${lines(8)}</div><div>${lines(8)}</div></div>`;
  }
  const photo = live && !state.framed
    ? `<div class="gap" style="aspect-ratio:16/9"></div>`
    : `<div class="photo">${drawPhoto(`${ed.crop.x} ${ed.crop.y} ${ed.crop.w} ${ed.crop.h}`, ed.caption)}</div>`;
  const head = ed.headline ? `<h2 class="head" style="--hs:${headSize(ed.headline)}">${k("head", ed.headline)}</h2>` : `<div class="gap" style="height:44px;margin:18px 0 18px;width:85%"></div>`;
  const deck = ed.quote ? `<p class="deck">${k("deck", ed.deck)}</p>` : '<div class="gap" style="height:22px;width:70%;margin:0 0 14px"></div>';
  const col1 = `${ed.lede ? `<p>${k("lede", ed.lede)}</p>` : lines(3)}<p>${ed.sceneLines.map((t, i) => k("scene" + i, t)).join(" ")}</p>`;
  const col2 = ed.quote
    ? `<blockquote class="pull">“${k("quote", ed.quote)}”<b>${k("who", ed.who)}</b></blockquote><p>${k("after", ed.witnessAfter)} ${k("closing", ed.closing)}</p>`
    : '<div class="gap" style="height:70px;margin:0 0 12px"></div>' + lines(3);
  return `${mast}${head}${deck}${photo}
    <p class="cap">${state.framed || !live ? k("cap", ed.caption) : "&nbsp;"}</p>
    <div class="cols"><div>${col1}</div><div>${col2}</div></div>
    ${printed ? `<p class="left-out"><b>Not in this story</b>${ed.leftOut.length ? ed.leftOut.join(" ") : "Every fact made it in."}</p><p class="shaped">${shaped}</p>` : ""}`;
}

// Değişen yerleri parlat: önceki metinle karşılaştır
let previous = {};
// PREMISE · RECIPROCITY: son kararla değişen kelimeleri kısa süre vurgular (hareket azaltılmışsa yanıp sönmez)
function flashChanges(root) {
  if (reduceMotion) return;
  root.querySelectorAll("[data-k]").forEach(el => {
    const key = el.dataset.k, text = el.textContent;
    if (previous[key] !== undefined && previous[key] !== text) { el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash"); }
    previous[key] = text;
  });
}

// PREMISE · RECIPROCITY: testten sonra eklendi. Okur manşeti kendisinin yazacağını sandı; bu satır
// her seçimin habere hangi yönde ittiğini ve manşetin nereden geldiğini yazıyla gösterir.
const pull = t => (t <= -0.3 ? "calmer" : t >= 0.3 ? "more alarming" : "neutral");
function howHTML(ed) {
  const parts = [];
  if (state.framed) parts.push(`<span>Your frame → <b>${pull(ed.cropTone)}</b></span>`);
  if (state.word) parts.push(`<span>Your word “${DESIGN.WORDS[state.word].label}” → headline “${DESIGN.WORDS[state.word].subject}…”</span>`);
  const w = DESIGN.WITNESSES.find(x => x.id === state.witness);
  if (w) parts.push(`<span>Your witness → <b>${w.tilt}</b></span>`);
  if (state.lead) parts.push(`<span>Your opening fact → the first sentence</span>`);
  if (!parts.length) return "Every choice you make rewrites the page.";
  return "<b class=\"how-title\">How your choices wrote this page</b>" + parts.join("") + `<span class="how-sum">Together: <b>${DESIGN.MOOD_WORDS[ed.mood]}</b></span>`;
}

function renderDesk() {
  const c = state.crop;
  Object.assign(frame.style, { left: c.x / SCENE_W * 100 + "%", top: c.y / SCENE_H * 100 + "%", width: c.w / SCENE_W * 100 + "%", height: c.h / SCENE_H * 100 + "%" });
  frame.classList.toggle("idle", !state.framed);
  document.querySelectorAll("[data-word]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.word === state.word)));
  document.querySelectorAll("[data-witness]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.witness === state.witness)));
  document.querySelectorAll("[data-lead]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.lead === state.lead)));
  if (state.framed) {
    const ed = buildEdition(state);
    $("inFrame").innerHTML = ed.wide ? "In your frame: <b>the whole square</b>." : "In your frame: <b>" + (ed.seen.length ? ed.seen.map(id => DESIGN.LABEL[id]).join(" · ") : "the edge of things") + "</b>.";
    sound.mix(measure(state.crop), ed.wide, state.crop);
  } else $("inFrame").textContent = "Nothing framed yet.";
  const started = state.framed || state.word || state.witness || state.lead;
  $("how").innerHTML = howHTML(started ? buildEdition(state) : null);
}

function render() {
  renderDesk();
  if (state.printed) return;
  const started = state.framed || state.word || state.witness || state.lead;
  paper.innerHTML = paperHTML(started ? buildEdition(state) : null, { live: true });
  flashChanges(paper);
}

// PREMISE · RECIPROCITY: baskıdan sonra işin üç cevabı: (1) okurların hiç görmeyeceği kadraj dışı,
// (2) bir hafta sonra şehir ve tanıklar, (3) aynı fotoğraftan tersini basan rakip gazete.
function printEdition() {
  const ed = buildEdition(state);
  state.printed = true;
  sound.print();

  paper.innerHTML = paperHTML(ed, { printed: true });
  document.body.className = "printed";
  $("desk").hidden = true;
  $("after").hidden = false;

  // 1) Kadrajın dışı: fotoğraf geri çekilir, okurların hiç görmeyeceği kısım ortaya çıkar
  const c = ed.crop;
  $("revealArt").innerHTML = drawPhoto();
  const outline = $("revealFrame");
  Object.assign(outline.style, { left: c.x / SCENE_W * 100 + "%", top: c.y / SCENE_H * 100 + "%", width: c.w / SCENE_W * 100 + "%", height: c.h / SCENE_H * 100 + "%" });
  const zoomIn = SCENE_W / c.w;
  const stage = $("revealStage");
  stage.style.transition = "none";
  stage.style.transformOrigin = `${(c.x + c.w / 2) / SCENE_W * 100}% ${(c.y + c.h / 2) / SCENE_H * 100}%`;
  stage.style.transform = reduceMotion ? "none" : `scale(${zoomIn})`;
  $("reveal").classList.remove("open");
  requestAnimationFrame(() => requestAnimationFrame(() => {
    stage.style.transition = `transform ${DESIGN.REVEAL_SECONDS}s cubic-bezier(.6,.05,.25,1)`;
    stage.style.transform = "none";
    setTimeout(() => $("reveal").classList.add("open"), reduceMotion ? 0 : DESIGN.REVEAL_SECONDS * 900);
  }));

  // 2) Bir hafta sonra: meydan ve insanlar
  $("weekArt").innerHTML = `<img src="img/week-${ed.week}.jpg" alt="${DESIGN.WEEK_ALT[ed.week]}">`;
  $("weekHead").textContent = DESIGN.WEEK[ed.week];
  const order = [ed.witness, ...DESIGN.WITNESSES.map(w => w.id).filter(id => id !== ed.witness)];
  $("fates").innerHTML = order.map((id, i) => `<li class="${i === 0 ? "yours" : ""}">${i === 0 ? "<b>The witness you quoted</b>" : ""}${DESIGN.FATES[id][ed.week]}</li>`).join("");

  // 3) Rakip gazete: aynı fotoğraf, tam tersi seçimler. Her okur en az iki farklı anlam görür.
  const rival = buildEdition(rivalChoices(ed));
  $("compare").hidden = false;
  const other = `<div><p class="tag">The other paper</p><article class="paper">${paperHTML(rival, { printed: true, mastName: DESIGN.RIVAL.name, issue: "Evening edition", shaped: "This story was shaped by another editor's choices." })}</article></div>`;
  const mine = `<div><p class="tag">You</p><article class="paper">${paperHTML(ed, { printed: true })}</article></div>`;
  if (beforeYou) {
    $("compareTitle").textContent = "Same night. Same photo. Two editors.";
    $("compareSub").textContent = "The editor before you printed the page on the left. You printed the one in the middle. On the right, the other paper's version of the same night.";
    $("pair").classList.add("three");
    $("pair").innerHTML = `<div><p class="tag">The editor before you</p><article class="paper">${paperHTML(beforeYou, { printed: true, shaped: "This story was shaped by the editor before you." })}</article></div>${mine}${other}`;
  } else {
    $("compareTitle").textContent = "Same night. Same photo. Another front page.";
    $("compareSub").textContent = "The other paper printed the page on the left, from the same photo and the same facts. You printed the one on the right. Hand the desk to the next editor to see what they print.";
    $("pair").classList.remove("three");
    $("pair").innerHTML = other + mine;
  }
  lastPrinted = ed;
  previous = {};
  $("after").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
}

// ---------- start ----------
$("sourceArt").innerHTML = drawPhoto(undefined, "The harbour square at 23:39: fireworks over the sea on the left, a crowd and a band under string lights in the middle, smoke, police lights and a fallen barrier on the right.");
$("factList").innerHTML = DESIGN.FACTS.map(f => `<li>${f.text}</li>`).join("");
$("witnesses").innerHTML = DESIGN.WITNESSES.map(w => `<button type="button" class="q" data-witness="${w.id}" aria-pressed="false">“${w.quote}”<b>${w.who}</b><i class="tilt">${w.tilt}</i></button>`).join("");
$("leads").innerHTML = DESIGN.FACTS.map(f => `<button type="button" class="chip" data-lead="${f.id}" aria-pressed="false">${f.label}</button>`).join("");
// Kelime düğmeleri: soldan sağa sıcaktan alarma sıralı
$("words").innerHTML = WORD_IDS.map(w => `<button type="button" class="chip" data-word="${w}" aria-pressed="false">${DESIGN.WORDS[w].label}</button>`).join("");
document.querySelectorAll("[data-word]").forEach(b => b.addEventListener("click", () => { sound.start(); choose("word", b.dataset.word); }));
document.querySelectorAll("[data-witness]").forEach(b => b.addEventListener("click", () => { sound.start(); choose("witness", b.dataset.witness); }));
document.querySelectorAll("[data-lead]").forEach(b => b.addEventListener("click", () => { sound.start(); choose("lead", b.dataset.lead); }));
document.documentElement.style.setProperty("--photo", `url(${PHOTO_SRC})`); // blurred photo behind the newsroom
// Ses: açık başlar, sayfaya ilk dokunuşta çalmaya başlar (tarayıcılar sesi bir dokunuştan önce başlatmaz)
let soundState = "waiting";
function soundLabel() {
  const b = $("soundBtn");
  b.setAttribute("aria-pressed", String(sound.on));
  b.textContent = !sound.on ? "♪ Sound off"
    : soundState === "loading" ? "♪ Loading sound…"
    : soundState === "error" ? "♪ Sound unavailable"
    : soundState === "blocked" ? "♪ Click here for sound"
    : soundState === "waiting" ? "♪ Sound on · touch the photo" : "♪ Sound on";
}
sound.onStatus(st => { soundState = st; soundLabel(); });
// Her tıklama, dokunuş ve tuşta ses kilidini açmayı dener (Safari için gerekli)
const wake = e => { if (e.target.closest && e.target.closest("#soundBtn")) return; if (sound.on) { sound.start(); renderDesk(); } };
["pointerdown", "click", "touchend", "keydown"].forEach(ev => document.addEventListener(ev, wake, true));
$("soundBtn").addEventListener("click", () => {
  if (soundState === "waiting" || soundState === "blocked") { if (!sound.on) sound.toggle(); } // ilk tıklama sesi başlatır, kapatmaz
  else sound.toggle();
  if (sound.on) { sound.start(); sound.test(); renderDesk(); }
  soundLabel();
});
soundLabel();
render();
