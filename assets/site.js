"use strict";
/* =====================================================================
   SITE.JS — the studio, the menu and the "day" that moves as you explore.
   Library: GSAP (animation). If GSAP cannot load, the site still works,
   only without the animated transitions.
   ===================================================================== */

// CONFIG: every rule and number of the site lives here.
const CONFIG = {
  // TEMPORALITY — the stages of the day.
  // minVisits  = how many corners must be explored before this stage starts.
  // sunsetMix  = how much of the sunset picture is shown (0 = morning, 1 = sunset).
  STAGES: [
    { name: "Morning",     minVisits: 0, sunsetMix: 0,    accent: "#b84d78" },
    { name: "Afternoon",   minVisits: 1, sunsetMix: 0.35, accent: "#2c6c9c" },
    { name: "Golden hour", minVisits: 2, sunsetMix: 0.7,  accent: "#b3541a" },
    { name: "Sunset",      minVisits: 3, sunsetMix: 1,    accent: "#6b4bb0" }
  ],
  LIGHT_CHANGE_SECONDS: 2.5,  // how long the light takes to move to a new stage

  // AGENCY — the objects the visitor can choose (position in % of the picture).
  SPOTS: {
    gallery:  { x: 13, y: 21 },
    projects: { x: 13, y: 49 },
    about:    { x: 61, y: 67 },
    contact:  { x: 89, y: 61 }
  },
  ZOOM_SCALE: 2.4,            // how close the view moves towards a chosen object
  ZOOM_SECONDS: 1.1,          // how long that movement takes
  VEIL_SECONDS: 0.45,         // length of the soft pink-purple transition
  PARALLAX_PX: 14,            // how far the room follows the mouse

  COUNT_SCROLLING: true,      // reaching a section by scrolling also counts as exploring it
  SEEN_WHEN_VISIBLE: 0.4,     // part of a section that must be on screen to count
  REMEMBER_VISIT: true        // keep the explored corners when the visitor comes back
};

(function () {
  const CORNERS = ["about", "projects", "gallery", "contact"];
  const STORAGE_KEY = "aybuke-studio-visited";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHover = window.matchMedia("(hover: hover)").matches;
  const gsap = window.gsap || null;
  const animate = Boolean(gsap) && !reduceMotion;

  const root = document.documentElement;
  const hero = document.getElementById("home");
  const scroller = document.getElementById("room-scroll");
  const stageEl = document.getElementById("room-stage");
  const inner = document.getElementById("room-inner");
  const sunset = document.getElementById("room-sunset");
  const veil = document.getElementById("veil");
  const dragHint = document.getElementById("drag-hint");
  const navLinks = Array.from(document.querySelectorAll("[data-nav]"));
  const spots = Array.from(document.querySelectorAll("[data-spot]"));
  const statusEls = Array.from(document.querySelectorAll("[data-day-status]"));

  // STATE
  let visited = [];
  if (CONFIG.REMEMBER_VISIT) {
    try { visited = (JSON.parse(localStorage.getItem(STORAGE_KEY)) || []).filter(id => CORNERS.includes(id)); } catch (e) { visited = []; }
  }
  let busy = false;

  function save() {
    if (!CONFIG.REMEMBER_VISIT) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(visited)); } catch (e) { /* storage unavailable */ }
  }

  // RULE: the stage of the day depends on how many corners were explored.
  function stageIndex() {
    let index = 0;
    CONFIG.STAGES.forEach((stage, i) => { if (visited.length >= stage.minVisits) index = i; });
    return index;
  }

  // OUTPUT: show the stage everywhere (room light, accent colour, header, menu, objects).
  function applyStage(instant) {
    const index = stageIndex();
    const stage = CONFIG.STAGES[index];
    root.dataset.stage = String(index);
    root.style.setProperty("--accent", stage.accent);
    if (animate && !instant) gsap.to(sunset, { opacity: stage.sunsetMix, duration: CONFIG.LIGHT_CHANGE_SECONDS, ease: "sine.inOut" });
    else sunset.style.opacity = String(stage.sunsetMix);
    statusEls.forEach(el => { el.textContent = `${stage.name} · ${visited.length}/${CORNERS.length}`; });
    navLinks.forEach(link => {
      const seen = visited.includes(link.dataset.nav);
      let mark = link.querySelector(".seen-mark");
      if (seen && !mark) {
        mark = document.createElement("span");
        mark.className = "seen-mark";
        mark.innerHTML = ' ✓<span class="sr-only"> (explored)</span>';
        link.append(mark);
      } else if (!seen && mark) {
        mark.remove();
      }
    });
    spots.forEach(spot => spot.classList.toggle("seen", visited.includes(spot.dataset.spot)));
  }

  // RULE: a corner counts once, however it was reached.
  function explore(id) {
    if (!CORNERS.includes(id) || visited.includes(id)) return;
    visited.push(id);
    save();
    applyStage(false);
  }

  function jumpTo(id) {
    const section = document.getElementById(id);
    section.scrollIntoView({ behavior: "instant", block: "start" });
    history.replaceState(null, "", "#" + id);
    const heading = section.querySelector("h2");
    if (heading) heading.focus({ preventScroll: true });
  }

  // INPUT 1 — objects in the room: the view moves towards the object, then the section opens.
  spots.forEach(spot => {
    const id = spot.dataset.spot;
    const place = CONFIG.SPOTS[id];
    spot.style.left = place.x + "%";
    spot.style.top = place.y + "%";
    spot.addEventListener("click", event => {
      event.preventDefault();
      if (busy) return;
      explore(id);
      if (!animate) { jumpTo(id); return; }
      busy = true;
      gsap.timeline({ onComplete: () => { busy = false; } })
        .to(stageEl, { scale: CONFIG.ZOOM_SCALE, transformOrigin: `${place.x}% ${place.y}%`, duration: CONFIG.ZOOM_SECONDS, ease: "power2.inOut" })
        .to(veil, { opacity: 1, duration: CONFIG.VEIL_SECONDS }, `-=${CONFIG.VEIL_SECONDS}`)
        .add(() => { jumpTo(id); gsap.set(stageEl, { scale: 1 }); })
        .to(veil, { opacity: 0, duration: CONFIG.VEIL_SECONDS });
    });
  });

  // INPUT 2 — the menu: goes straight to the section, no camera movement.
  navLinks.forEach(link => link.addEventListener("click", () => explore(link.dataset.nav)));

  // INPUT 3 — scrolling: reaching a section counts too, and the menu shows where you are.
  if ("IntersectionObserver" in window) {
    const here = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        navLinks.forEach(link => {
          if (link.dataset.nav === entry.target.id) link.setAttribute("aria-current", "true");
          else link.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-45% 0px -45% 0px" });
    [hero, ...CORNERS.map(id => document.getElementById(id))].forEach(section => here.observe(section));

    if (CONFIG.COUNT_SCROLLING) {
      const seen = new IntersectionObserver(entries => {
        entries.forEach(entry => { if (entry.isIntersecting && !busy) explore(entry.target.id); });
      }, { threshold: [0, CONFIG.SEEN_WHEN_VISIBLE], rootMargin: "-30% 0px -30% 0px" });
      CORNERS.forEach(id => seen.observe(document.getElementById(id)));
    }
  }

  // LOOKING AROUND
  // Desktop: the room follows the mouse, and pans sideways when it is wider than the window.
  // Touch: the room is dragged sideways with a finger (native scrolling).
  function extraWidth() { return Math.max(0, scroller.scrollWidth - scroller.clientWidth); }
  if (canHover) {
    hero.addEventListener("pointermove", event => {
      if (busy || event.pointerType !== "mouse") return;
      const box = hero.getBoundingClientRect();
      const nx = (event.clientX - box.left) / box.width;   // 0 = left edge, 1 = right edge
      const ny = (event.clientY - box.top) / box.height;
      const pan = nx * extraWidth();
      if (animate) {
        gsap.to(scroller, { scrollLeft: pan, duration: 0.9, ease: "power2.out", overwrite: true });
        gsap.to(inner, { x: -(nx - 0.5) * CONFIG.PARALLAX_PX * 2, y: -(ny - 0.5) * CONFIG.PARALLAX_PX, duration: 0.8, ease: "power2.out", overwrite: true });
      } else {
        scroller.scrollLeft = pan;
      }
    });
  }
  function centreRoom() {
    scroller.scrollLeft = extraWidth() / 2;
    dragHint.hidden = canHover || extraWidth() < 40;
  }
  window.addEventListener("load", centreRoom);
  window.addEventListener("resize", centreRoom);
  centreRoom();

  document.getElementById("reset-day").addEventListener("click", () => {
    visited = [];
    save();
    applyStage(false);
  });

  applyStage(true);
})();
