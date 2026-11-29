/* =====================================================================
   ROOM.JS — the 3D studio (Three.js).
   Reads its rules from window.CONFIG (assets/site.js).
   ===================================================================== */
import * as THREE from "three";

const CONFIG = window.CONFIG;
const canvas = document.getElementById("room");
const hero = document.getElementById("home");
const label = document.getElementById("room-label");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// What each object says when the visitor comes close.
const LABELS = {
  projects: "Explore my projects",
  gallery: "See through my eyes",
  about: "Get to know me",
  contact: "Leave me a message"
};

// Where the camera stands and looks for each corner.
const VIEWS = {
  home:     { pos: [0, 1.7, 7.2],    look: [0, 1.5, -4] },
  projects: { pos: [-1.5, 1.6, 0.2], look: [-2.8, 1.15, -2.7] },
  gallery:  { pos: [-1.4, 1.7, 1.6], look: [-5, 1.9, 1.6] },
  about:    { pos: [1.0, 1.6, 3.9],  look: [3.3, 0.95, 1.4] },
  contact:  { pos: [1.7, 1.6, -0.3], look: [2.9, 0.9, -3.5] }
};

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch (error) {
  renderer = null; // No WebGL: the static hero and the corner buttons stay.
}
if (renderer) start();

function start() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 300);

  // ---------- small helpers to build furniture from simple forms ----------
  const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
  function put(parent, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const box = (p, w, h, d, color, x, y, z, extra) => put(p, new THREE.BoxGeometry(w, h, d), mat(color, extra), x, y, z);
  const cyl = (p, rTop, rBottom, h, color, x, y, z, extra) => put(p, new THREE.CylinderGeometry(rTop, rBottom, h, 32), mat(color, extra), x, y, z);
  const ball = (p, r, color, x, y, z, extra) => put(p, new THREE.SphereGeometry(r, 32, 16), mat(color, extra), x, y, z);
  function plant(parent, x, z, size) {
    cyl(parent, 0.2 * size, 0.15 * size, 0.35 * size, "#e8c7a9", x, 0.175 * size, z);
    ball(parent, 0.32 * size, "#8fbf8a", x, 0.6 * size, z);
    ball(parent, 0.24 * size, "#a5cf9b", x + 0.18 * size, 0.85 * size, z + 0.05);
    ball(parent, 0.2 * size, "#7fb07c", x - 0.16 * size, 0.9 * size, z - 0.08);
  }

  // ---------- the room ----------
  const WALL = "#f6f2ea";
  box(scene, 10.2, 0.1, 12.2, "#e7d8c3", 0, -0.05, 2);          // floor, natural wood tone
  box(scene, 10.2, 0.1, 12.2, WALL, 0, 4.65, 2);                // high ceiling
  box(scene, 0.1, 4.7, 12.2, WALL, -5.05, 2.3, 2);              // left wall
  box(scene, 0.1, 4.7, 12.2, WALL, 5.05, 2.3, 2);               // right wall
  box(scene, 10.2, 4.7, 0.1, WALL, 0, 2.3, 8.1);                // wall behind the visitor
  // window wall: a low sill, a top beam and slim frames, open to the sea
  box(scene, 10.2, 0.45, 0.2, WALL, 0, 0.225, -4);
  box(scene, 10.2, 0.35, 0.2, WALL, 0, 4.45, -4);
  [-5, -2.5, 0, 2.5, 5].forEach(x => box(scene, 0.1, 3.9, 0.1, "#fffdf8", x, 2.4, -4));
  box(scene, 10.2, 0.06, 0.08, "#fffdf8", 0, 3.3, -4);
  // rug
  cyl(scene, 1.9, 1.9, 0.02, "#f3c9d8", 0.4, 0.011, 2.2);
  cyl(scene, 1.25, 1.25, 0.02, "#f8dde6", 0.4, 0.022, 2.2);

  // ---------- outside: sea, sky and sun ----------
  const seaMaterial = new THREE.MeshStandardMaterial({ color: "#9ccfe8", roughness: 0.35, metalness: 0.15 });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), seaMaterial);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, -2, -150);
  scene.add(sea);
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(4, 32, 16), new THREE.MeshBasicMaterial({ color: "#fff3e0" }));
  scene.add(sunDisc);
  scene.background = new THREE.Color("#cfe8f7");

  // ---------- lights ----------
  const ambient = new THREE.HemisphereLight("#fff1f6", "#e7d8c3", 1.1);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight("#ffe1ec", 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -12; sun.shadow.camera.right = 12;
  sun.shadow.camera.top = 12; sun.shadow.camera.bottom = -12;
  sun.shadow.camera.far = 60;
  sun.shadow.bias = -0.0005;
  scene.add(sun);
  scene.add(sun.target);
  sun.target.position.set(0, 0, 2);

  // ---------- the four corners ----------
  const hotspots = [];
  function corner(id, x, z, rotationY, hitSize, hitY) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = rotationY || 0;
    group.userData.id = id;
    scene.add(group);
    // an invisible box that makes the corner easy to point at
    const hit = new THREE.Mesh(new THREE.BoxGeometry(...hitSize), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    hit.position.y = hitY;
    group.add(hit);
    hotspots.push({ id, group, anchorY: hitY + hitSize[1] / 2 + 0.25 });
    return group;
  }

  // PROJECTS — desk and computer
  const desk = corner("projects", -2.8, -2.6, 0.25, [2.6, 1.8, 2.4], 0.9);
  box(desk, 2.3, 0.08, 1.05, "#dcbd9f", 0, 0.78, 0);
  [[-1.05, -0.42], [1.05, -0.42], [-1.05, 0.42], [1.05, 0.42]].forEach(([x, z]) => cyl(desk, 0.04, 0.03, 0.76, "#fffdf8", x, 0.38, z));
  cyl(desk, 0.16, 0.2, 0.03, "#fffdf8", 0, 0.835, -0.2);
  cyl(desk, 0.03, 0.03, 0.3, "#fffdf8", 0, 0.98, -0.2);
  box(desk, 1.1, 0.66, 0.05, "#fffdf8", 0, 1.38, -0.2);
  const screen = box(desk, 1.0, 0.56, 0.02, "#b7c6ff", 0, 1.38, -0.17, { emissive: "#9db2ff", emissiveIntensity: 0.9, roughness: 0.3 });
  screen.castShadow = false;
  box(desk, 0.7, 0.025, 0.22, "#f1e9f7", 0, 0.835, 0.22);
  cyl(desk, 0.06, 0.05, 0.11, "#f6c343", 0.75, 0.875, 0.15);
  cyl(desk, 0.1, 0.08, 0.14, "#e8c7a9", -0.85, 0.89, -0.25);
  ball(desk, 0.16, "#8fbf8a", -0.85, 1.07, -0.25);
  cyl(desk, 0.36, 0.36, 0.09, "#b9a3e3", 0.1, 0.5, 1.0);
  cyl(desk, 0.04, 0.04, 0.46, "#fffdf8", 0.1, 0.23, 1.0);
  cyl(desk, 0.3, 0.3, 0.03, "#fffdf8", 0.1, 0.015, 1.0);
  box(desk, 0.62, 0.5, 0.07, "#b9a3e3", 0.1, 0.92, 1.33);

  // GALLERY — photo wall on the left
  const wall = corner("gallery", -4.97, 1.6, 0, [0.5, 2.7, 3.6], 1.9);
  [
    [2.55, -1.15, 0.7, 0.9, "#f4a9c4"], [2.6, -0.2, 0.9, 0.65, "#9fcbee"], [2.45, 0.85, 0.6, 0.8, "#f6c343"],
    [1.55, -1.0, 0.95, 0.7, "#f0a868"], [1.6, 0.1, 0.65, 0.85, "#b9a3e3"], [1.5, 1.05, 0.8, 0.6, "#f4a9c4"],
    [0.95, -0.25, 0.5, 0.4, "#9fcbee"]
  ].forEach(([y, z, w, h, color]) => {
    box(wall, 0.05, h + 0.1, w + 0.1, "#fffdf8", 0.03, y, z);
    box(wall, 0.02, h, w, color, 0.065, y, z);
  });
  const leaning = box(wall, 0.05, 1.1, 0.8, "#fffdf8", 0.25, 0.55, -1.75);
  leaning.rotation.z = -0.18;
  const leaningArt = box(wall, 0.02, 0.95, 0.65, "#f0a868", 0.285, 0.55, -1.75);
  leaningArt.rotation.z = -0.18;
  plant(scene, -4.3, 3.9, 1.5);

  // ABOUT — reading nook: armchair, books, coffee and a lamp
  const nook = corner("about", 3.3, 1.4, -0.75, [2.4, 1.9, 2.2], 0.95);
  box(nook, 1.05, 0.42, 1.0, "#f0a868", 0, 0.32, 0);
  box(nook, 1.05, 0.85, 0.26, "#f0a868", 0, 0.85, -0.42);
  box(nook, 0.2, 0.42, 1.0, "#eb9a55", -0.6, 0.6, 0);
  box(nook, 0.2, 0.42, 1.0, "#eb9a55", 0.6, 0.6, 0);
  const cushion = ball(nook, 0.26, "#f4a9c4", 0, 0.72, -0.2);
  cushion.scale.set(1.2, 0.9, 0.6);
  cyl(nook, 0.32, 0.32, 0.04, "#fffdf8", 1.15, 0.52, 0.45);
  cyl(nook, 0.04, 0.2, 0.5, "#fffdf8", 1.15, 0.25, 0.45);
  box(nook, 0.32, 0.05, 0.24, "#b9a3e3", 1.1, 0.565, 0.42);
  box(nook, 0.3, 0.05, 0.22, "#9fcbee", 1.12, 0.615, 0.43);
  box(nook, 0.26, 0.04, 0.2, "#f6c343", 1.1, 0.66, 0.42);
  cyl(nook, 0.055, 0.045, 0.09, "#fffdf8", 1.3, 0.585, 0.62);
  cyl(nook, 0.045, 0.045, 0.01, "#7a4a2b", 1.3, 0.627, 0.62);
  cyl(nook, 0.025, 0.025, 1.75, "#fffdf8", -1.0, 0.875, -0.55);
  cyl(nook, 0.22, 0.22, 0.03, "#fffdf8", -1.0, 0.015, -0.55);
  const lampShade = cyl(nook, 0.13, 0.3, 0.36, "#f6c343", -1.0, 1.85, -0.55, { emissive: "#ffcc66", emissiveIntensity: 0 });
  lampShade.castShadow = false;
  const lampLight = new THREE.PointLight("#ffc56e", 0, 9, 1.6);
  lampLight.position.set(-1.0, 1.7, -0.55);
  nook.add(lampLight);
  // bookshelf on the right wall
  const shelf = new THREE.Group();
  shelf.position.set(4.82, 0, 3.6);
  scene.add(shelf);
  box(shelf, 0.36, 2.3, 1.7, "#fffdf8", 0, 1.15, 0);
  const bookColors = ["#f4a9c4", "#b9a3e3", "#9fcbee", "#f0a868", "#f6c343"];
  [0.45, 1.0, 1.55, 2.05].forEach((y, row) => {
    for (let i = 0; i < 9; i += 1) {
      const height = 0.28 + ((i * 7 + row * 3) % 5) * 0.03;
      box(shelf, 0.22, height, 0.11, bookColors[(i + row) % bookColors.length], -0.14, y + height / 2 - 0.14, -0.66 + i * 0.165);
    }
  });

  // CONTACT — window sill with a message in a bottle
  const sill = corner("contact", 2.9, -3.45, 0, [2.8, 1.5, 1.2], 0.75);
  box(sill, 2.5, 0.45, 0.75, "#e6d9c6", 0, 0.225, 0);
  box(sill, 2.4, 0.1, 0.68, "#9fcbee", 0, 0.5, 0);
  const glass = { transparent: true, opacity: 0.5, roughness: 0.1, metalness: 0.1 };
  const bottle = new THREE.Group();
  bottle.position.set(0.1, 0.55, 0.05);
  sill.add(bottle);
  cyl(bottle, 0.1, 0.1, 0.34, "#bfe9e0", 0, 0.17, 0, glass);
  cyl(bottle, 0.04, 0.1, 0.1, "#bfe9e0", 0, 0.39, 0, glass);
  cyl(bottle, 0.04, 0.04, 0.1, "#bfe9e0", 0, 0.49, 0, glass);
  cyl(bottle, 0.045, 0.04, 0.06, "#c99a6b", 0, 0.56, 0);
  cyl(bottle, 0.045, 0.045, 0.24, "#fffdf8", 0, 0.15, 0);
  const cardA = box(sill, 0.34, 0.01, 0.24, "#f4a9c4", -0.7, 0.556, 0.08);
  cardA.rotation.y = 0.3;
  const cardB = box(sill, 0.34, 0.01, 0.24, "#f6c343", -0.62, 0.566, 0.12);
  cardB.rotation.y = -0.2;
  cyl(sill, 0.1, 0.08, 0.14, "#e8c7a9", 0.9, 0.62, 0);
  ball(sill, 0.17, "#8fbf8a", 0.9, 0.82, 0);
  plant(scene, 4.4, -3.0, 1.3);

  // ---------- TEMPORALITY: the light of each stage of the day ----------
  const live = {
    sky: new THREE.Color(), sea: new THREE.Color(), sun: new THREE.Color(), ambient: new THREE.Color(),
    sunPos: new THREE.Vector3(), sunPower: 0, lamp: 0
  };
  const goal = {
    sky: new THREE.Color(), sea: new THREE.Color(), sun: new THREE.Color(), ambient: new THREE.Color(),
    sunPos: new THREE.Vector3(), sunPower: 0, lamp: 0
  };
  function setGoal(index, instant) {
    const stage = CONFIG.STAGES[index];
    goal.sky.set(stage.sky); goal.sea.set(stage.sea); goal.sun.set(stage.sun); goal.ambient.set(stage.ambient);
    goal.sunPos.fromArray(stage.sunPos); goal.sunPower = stage.sunPower; goal.lamp = stage.lampOn ? 1 : 0;
    if (instant) {
      live.sky.copy(goal.sky); live.sea.copy(goal.sea); live.sun.copy(goal.sun); live.ambient.copy(goal.ambient);
      live.sunPos.copy(goal.sunPos); live.sunPower = goal.sunPower; live.lamp = goal.lamp;
    }
  }
  function applyLight() {
    scene.background.copy(live.sky);
    seaMaterial.color.copy(live.sea);
    sun.color.copy(live.sun);
    sun.intensity = live.sunPower;
    sun.position.copy(live.sunPos).add(sun.target.position);
    sunDisc.material.color.copy(live.sun);
    sunDisc.position.copy(live.sunPos).multiplyScalar(6);
    ambient.color.copy(live.ambient);
    lampLight.intensity = live.lamp * 14;
    lampShade.material.emissiveIntensity = live.lamp * 1.2;
  }
  setGoal(Number(document.documentElement.dataset.stage) || 0, true);
  document.addEventListener("studio:stage", event => setGoal(event.detail.index, reduceMotion));

  // ---------- AGENCY: looking around and choosing a corner ----------
  const camPos = new THREE.Vector3().fromArray(VIEWS.home.pos);
  const camLook = new THREE.Vector3().fromArray(VIEWS.home.look);
  const look = { x: 0, y: 0, goalX: 0, goalY: 0 };
  let glide = null;

  function glideTo(viewName, seconds) {
    const view = VIEWS[viewName] || VIEWS.home;
    glide = {
      fromPos: camPos.clone(), fromLook: camLook.clone().add(new THREE.Vector3(look.x, look.y, 0)),
      toPos: new THREE.Vector3().fromArray(view.pos), toLook: new THREE.Vector3().fromArray(view.look),
      t: 0, seconds: Math.max(seconds, 0.001)
    };
    look.x = look.y = look.goalX = look.goalY = 0;
  }
  document.addEventListener("studio:focus", event => glideTo(event.detail.id, CONFIG.CAMERA_GLIDE_SECONDS));
  document.addEventListener("studio:view", event => { if (event.detail.id === "home") glideTo("home", reduceMotion ? 0 : CONFIG.CAMERA_GLIDE_SECONDS); });

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hovered = null;
  function findCorner(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(hotspots.map(h => h.group), true);
    for (const hitResult of hits) {
      let object = hitResult.object;
      while (object && !object.userData.id) object = object.parent;
      if (object) return hotspots.find(h => h.id === object.userData.id);
    }
    return null;
  }
  function setHovered(hotspot) {
    if (hovered === hotspot) return;
    hovered = hotspot;
    canvas.style.cursor = hotspot ? "pointer" : "grab";
    if (hotspot) {
      label.querySelector("strong").textContent = LABELS[hotspot.id];
      label.hidden = false;
    } else {
      label.hidden = true;
    }
  }

  let press = null;
  canvas.addEventListener("pointermove", event => {
    const rect = canvas.getBoundingClientRect();
    if (event.pointerType === "mouse") {
      look.goalX = (((event.clientX - rect.left) / rect.width) * 2 - 1) * CONFIG.LOOK_RANGE_X;
      look.goalY = -(((event.clientY - rect.top) / rect.height) * 2 - 1) * CONFIG.LOOK_RANGE_Y;
      if (!glide) setHovered(findCorner(event.clientX, event.clientY));
    } else if (press) {
      look.goalX = THREE.MathUtils.clamp(press.lookX - ((event.clientX - press.x) / rect.width) * CONFIG.LOOK_RANGE_X * 3, -CONFIG.LOOK_RANGE_X * 1.6, CONFIG.LOOK_RANGE_X * 1.6);
      look.goalY = THREE.MathUtils.clamp(press.lookY + ((event.clientY - press.y) / rect.height) * CONFIG.LOOK_RANGE_Y * 2, -CONFIG.LOOK_RANGE_Y, CONFIG.LOOK_RANGE_Y);
    }
  });
  canvas.addEventListener("pointerdown", event => { press = { x: event.clientX, y: event.clientY, lookX: look.goalX, lookY: look.goalY }; });
  canvas.addEventListener("pointerup", event => {
    const moved = press ? Math.hypot(event.clientX - press.x, event.clientY - press.y) : 0;
    press = null;
    if (moved > 8 || glide) return;
    const hotspot = findCorner(event.clientX, event.clientY);
    if (hotspot) { setHovered(null); window.STUDIO.open(hotspot.id); }
  });
  canvas.addEventListener("pointerleave", () => { press = null; setHovered(null); });

  // ---------- size and render loop ----------
  function resize() {
    const width = hero.clientWidth;
    const height = hero.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = width < height ? 75 : 55; // wider view on phones held upright
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  document.addEventListener("studio:view", () => window.requestAnimationFrame(resize));
  resize();

  const clock = new THREE.Clock();
  const lookNow = new THREE.Vector3();
  const anchor = new THREE.Vector3();
  function frame() {
    window.requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!hero.offsetParent && !glide) return; // the room is not on screen

    // light eases towards the goal stage
    const k = reduceMotion ? 1 : Math.min(1, dt / (CONFIG.LIGHT_CHANGE_SECONDS / 3));
    live.sky.lerp(goal.sky, k); live.sea.lerp(goal.sea, k); live.sun.lerp(goal.sun, k); live.ambient.lerp(goal.ambient, k);
    live.sunPos.lerp(goal.sunPos, k);
    live.sunPower += (goal.sunPower - live.sunPower) * k;
    live.lamp += (goal.lamp - live.lamp) * k;
    applyLight();

    // camera
    if (glide) {
      glide.t = Math.min(1, glide.t + dt / glide.seconds);
      const e = glide.t < 0.5 ? 2 * glide.t * glide.t : 1 - Math.pow(-2 * glide.t + 2, 2) / 2;
      camPos.lerpVectors(glide.fromPos, glide.toPos, e);
      camLook.lerpVectors(glide.fromLook, glide.toLook, e);
      if (glide.t >= 1) glide = null;
    } else {
      const ease = reduceMotion ? 1 : Math.min(1, dt * 4);
      look.x += (look.goalX - look.x) * ease;
      look.y += (look.goalY - look.y) * ease;
    }
    camera.position.copy(camPos);
    lookNow.copy(camLook);
    lookNow.x += look.x;
    lookNow.y += look.y;
    camera.lookAt(lookNow);

    // gentle response of the hovered corner + label position
    hotspots.forEach(h => {
      const target = h === hovered ? 1.04 : 1;
      const s = h.group.scale.x + (target - h.group.scale.x) * Math.min(1, dt * 8);
      h.group.scale.setScalar(s);
    });
    if (hovered) {
      hovered.group.getWorldPosition(anchor);
      anchor.y = hovered.anchorY;
      anchor.project(camera);
      label.style.left = `${(anchor.x * 0.5 + 0.5) * hero.clientWidth}px`;
      label.style.top = `${(-anchor.y * 0.5 + 0.5) * hero.clientHeight}px`;
    }
    renderer.render(scene, camera);
  }
  canvas.style.cursor = "grab";
  document.documentElement.classList.add("room-on");
  frame();
}
