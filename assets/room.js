/* =====================================================================
   ROOM.JS — the 3D studio by the sea (Three.js).
   Rules and numbers come from CONFIG in assets/site.js.
   ===================================================================== */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const CONFIG = window.CONFIG;
const hero = document.getElementById("home");
const canvas = document.getElementById("room");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const spotEls = {};
document.querySelectorAll("[data-spot]").forEach(el => { spotEls[el.dataset.spot] = el; });

// Where the camera stands and where it looks, for the wide view and for each object.
const VIEWS = {
  home:     { pos: [0.6, 2.15, 7.2],  look: [-0.1, 1.35, -3.5] },
  // "via" = the point in front of the object the camera passes before it dives in
  projects: { via: [-1.85, 1.55, 2.15], pos: [-2.55, 1.44, 0.89], look: [-2.81, 1.44, 0.405] }, // into the screen
  gallery:  { via: [-3.2, 2.15, -2.6],  pos: [-4.4, 2.35, -2.6],  look: [-5.5, 2.35, -2.6] },   // into the photo wall
  about:    { via: [0.9, 1.6, 1.9],     pos: [0.95, 1.15, 0.55],  look: [0.9, 0.45, -0.55] },   // down to the book and coffee
  contact:  { via: [2.0, 1.4, 1.7],     pos: [2.75, 1.05, 0.95],  look: [3.6, 0.6, 0.2] }       // into the armchair
};

let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
} catch (error) {
  renderer = null; // no WebGL: the still hero and the labelled spots remain usable
}
if (renderer) build();

function build() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1500);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  // ---------- helpers: soft, rounded forms ----------
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, envMapIntensity: 0.5, ...extra });
  const fabric = color => new THREE.MeshPhysicalMaterial({
    color, roughness: 0.95, envMapIntensity: 0.35, sheen: 1, sheenRoughness: 0.55,
    sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.55)
  });
  function put(parent, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const box = (p, w, h, d, m, x, y, z) => put(p, new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const soft = (p, w, h, d, r, m, x, y, z) => put(p, new RoundedBoxGeometry(w, h, d, 6, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)), m, x, y, z);
  const cyl = (p, rTop, rBottom, h, m, x, y, z) => put(p, new THREE.CylinderGeometry(rTop, rBottom, h, 48), m, x, y, z);
  const ball = (p, r, m, x, y, z) => put(p, new THREE.SphereGeometry(r, 40, 24), m, x, y, z);
  function group(parent, x, y, z, rotationY = 0, spot = null) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotationY;
    if (spot) g.userData.spot = spot;
    parent.add(g);
    return g;
  }
  function canvasTexture(width, height, paint) {
    const c = document.createElement("canvas");
    c.width = width; c.height = height;
    paint(c.getContext("2d"), width, height);
    const texture = new THREE.CanvasTexture(c);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }

  // ---------- materials ----------
  const PLASTER = mat("#f5eee3", { roughness: 0.95 });
  const FLOOR = mat("#efe5d6", { roughness: 0.5, envMapIntensity: 0.7 });
  const WHITE = mat("#fbf8f2", { roughness: 0.4, envMapIntensity: 0.8 });
  const WOOD = mat("#d9bf9f", { roughness: 0.7 });
  const STONE = mat("#e8dccb", { roughness: 0.75 });
  const GOLD = mat("#d8b46a", { roughness: 0.3, metalness: 1, envMapIntensity: 1.2 });
  const TERRACOTTA = mat("#cf8a66", { roughness: 0.9 });
  const BOUCLE = fabric("#f4ede1");
  const LILAC = fabric("#b9a8de");
  const PEACH = fabric("#f0b08a");
  const YELLOW = fabric("#e8bd52");
  const LEAF = mat("#6f9d5c", { roughness: 0.7 });
  const LEAF_LIGHT = mat("#98bf72", { roughness: 0.7 });

  // ---------- the room: plaster walls, pale floor, three arches open to the sea ----------
  box(scene, 11.6, 0.2, 14.5, FLOOR, 0, -0.1, 1.95);
  box(scene, 11.6, 0.2, 14.4, PLASTER, 0, 5.1, 2);
  box(scene, 0.3, 5.2, 14.4, PLASTER, -5.65, 2.5, 2);
  box(scene, 0.3, 5.2, 14.4, PLASTER, 5.65, 2.5, 2);
  box(scene, 11.6, 5.2, 0.3, PLASTER, 0, 2.5, 9.15);
  const wallShape = new THREE.Shape();
  wallShape.moveTo(-5.8, 0); wallShape.lineTo(5.8, 0); wallShape.lineTo(5.8, 5.2); wallShape.lineTo(-5.8, 5.2); wallShape.lineTo(-5.8, 0);
  [-3.5, 0, 3.5].forEach(cx => {
    const arch = new THREE.Path();
    arch.moveTo(cx - 1.45, 0.03);
    arch.lineTo(cx - 1.45, 2.9);
    arch.absarc(cx, 2.9, 1.45, Math.PI, 0, true);
    arch.lineTo(cx + 1.45, 0.03);
    arch.lineTo(cx - 1.45, 0.03);
    wallShape.holes.push(arch);
  });
  put(scene, new THREE.ExtrudeGeometry(wallShape, { depth: 0.45, bevelEnabled: false, curveSegments: 32 }), PLASTER, 0, 0, -5.25);

  // round rug with soft lilac and peach bands
  const rugTexture = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = "#f7f0e4"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#dccbee"; g.fillRect(0, h * 0.28, w, h * 0.09);
    g.fillStyle = "#f7d3b4"; g.fillRect(0, h * 0.43, w, h * 0.06);
    g.fillStyle = "#dccbee"; g.fillRect(0, h * 0.62, w, h * 0.11);
    g.fillStyle = "#fbe3ea"; g.fillRect(0, h * 0.8, w, h * 0.05);
  });
  const rug = put(scene, new THREE.CircleGeometry(3.25, 72), new THREE.MeshStandardMaterial({ map: rugTexture, roughness: 1, envMapIntensity: 0.2 }), 0.9, 0.012, -0.8);
  rug.rotation.x = -Math.PI / 2;
  rug.castShadow = false;

  // ---------- GALLERY: a wall of framed pictures ----------
  const photoWall = group(scene, -5.5, 0, -2.6, 0, "gallery");
  const palettes = [["#bfe0f5", "#7fb6e0", "#f4e3c9"], ["#f8d5df", "#f0a868", "#fff3e2"], ["#d9c9f2", "#9fcbee", "#fdf6ea"], ["#f6dfa0", "#f0a868", "#b9d9ee"], ["#cfe8d8", "#8fc0b8", "#fbf1dd"]];
  [
    [-1.85, 3.5, 0.72, 0.92], [-0.9, 3.55, 0.95, 0.72], [0.15, 3.5, 0.72, 0.92], [1.15, 3.5, 0.9, 0.8],
    [-1.8, 2.35, 0.85, 1.05], [-0.72, 2.45, 0.95, 0.8], [0.35, 2.3, 0.82, 1.02], [1.35, 2.42, 0.72, 0.82],
    [-1.3, 1.28, 0.75, 0.6], [-0.3, 1.32, 0.95, 0.62], [0.8, 1.25, 0.82, 0.7]
  ].forEach(([z, y, w, h], i) => {
    soft(photoWall, 0.05, h + 0.12, w + 0.12, 0.012, WOOD, 0.03, y, z);
    const board = box(photoWall, 0.012, h + 0.04, w + 0.04, WHITE, 0.058, y, z);
    board.castShadow = false;
    const p = palettes[i % palettes.length];
    const art = canvasTexture(200, 250, (g, cw, ch) => {
      const grd = g.createLinearGradient(0, 0, 0, ch);
      grd.addColorStop(0, p[0]); grd.addColorStop(0.55, p[1]); grd.addColorStop(1, p[2]);
      g.fillStyle = grd; g.fillRect(0, 0, cw, ch);
      g.fillStyle = "rgba(255,255,255,0.6)";
      g.beginPath(); g.arc(50 + (i * 47) % 100, 60 + (i * 31) % 50, 18 + (i * 7) % 14, 0, Math.PI * 2); g.fill();
      g.fillStyle = "rgba(255,255,255,0.38)";
      g.beginPath(); g.moveTo(0, ch * 0.72); g.bezierCurveTo(cw * 0.3, ch * (0.55 + (i % 3) * 0.05), cw * 0.6, ch * 0.85, cw, ch * 0.66); g.lineTo(cw, ch); g.lineTo(0, ch); g.fill();
    });
    const picture = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.14, h - 0.14), new THREE.MeshStandardMaterial({ map: art, roughness: 0.9, envMapIntensity: 0.2 }));
    picture.position.set(0.066, y, z);
    picture.rotation.y = Math.PI / 2;
    photoWall.add(picture);
  });

  // ---------- PROJECTS: desk with a wide screen ----------
  const desk = group(scene, -2.7, 0, 0.6, 0.5, "projects");
  soft(desk, 2.9, 0.09, 1.25, 0.04, WHITE, 0, 0.78, 0);
  soft(desk, 0.95, 0.74, 1.0, 0.24, WHITE, -0.85, 0.37, 0);
  cyl(desk, 0.26, 0.3, 0.74, WHITE, 0.95, 0.37, 0);
  cyl(desk, 0.2, 0.22, 0.02, WHITE, 0, 0.835, -0.25);
  box(desk, 0.07, 0.32, 0.05, WHITE, 0, 1.0, -0.29);
  soft(desk, 1.74, 0.76, 0.05, 0.02, mat("#eceaf0", { roughness: 0.4 }), 0, 1.44, -0.25);
  const screenTexture = canvasTexture(512, 200, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, "#f7c8e2"); grd.addColorStop(0.45, "#c9b6f5"); grd.addColorStop(0.75, "#a9cdf8"); grd.addColorStop(1, "#fbe1d2");
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    const glow = g.createRadialGradient(w * 0.62, h * 0.7, 10, w * 0.62, h * 0.7, w * 0.45);
    glow.addColorStop(0, "rgba(255,255,255,0.75)"); glow.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = glow; g.fillRect(0, 0, w, h);
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.68), new THREE.MeshBasicMaterial({ map: screenTexture }));
  screen.position.set(0, 1.44, -0.222);
  desk.add(screen);
  soft(desk, 0.62, 0.025, 0.2, 0.01, mat("#cfcbd8", { roughness: 0.5 }), 0, 0.84, 0.22);
  const mouse = ball(desk, 0.05, WHITE, 0.5, 0.845, 0.24); mouse.scale.set(0.8, 0.5, 1.2);
  const pageA = box(desk, 0.3, 0.012, 0.42, WHITE, -1.02, 0.835, 0.2); pageA.rotation.z = 0.06;
  const pageB = box(desk, 0.3, 0.012, 0.42, WHITE, -0.71, 0.835, 0.2); pageB.rotation.z = -0.06;
  cyl(desk, 0.06, 0.055, 0.13, mat("#f3ead9"), -1.25, 0.89, -0.3);
  [["#f0a868", -0.02], ["#b9a8de", 0.02], ["#e8bd52", 0]].forEach(([color, dx]) => { const pen = cyl(desk, 0.008, 0.008, 0.2, mat(color), -1.25 + dx, 1.0, -0.3 + dx); pen.rotation.z = dx * 6; });
  cyl(desk, 0.11, 0.12, 0.03, GOLD, 1.05, 0.84, -0.22);
  cyl(desk, 0.014, 0.014, 0.36, GOLD, 1.05, 1.02, -0.22);
  const lampCap = ball(desk, 0.24, GOLD, 1.05, 1.2, -0.22); lampCap.scale.set(1, 0.3, 1);
  const deskLamp = new THREE.PointLight("#ffc98a", 0, 6, 1.8);
  deskLamp.position.set(1.05, 1.1, -0.22);
  desk.add(deskLamp);
  const chair = group(desk, 0.2, 0, 1.3, 0.35);
  cyl(chair, 0.03, 0.03, 0.42, mat("#d9d5cf", { metalness: 0.6, roughness: 0.35 }), 0, 0.25, 0);
  [0, 1, 2, 3].forEach(i => { const leg = box(chair, 0.72, 0.03, 0.05, mat("#d9d5cf", { metalness: 0.6, roughness: 0.35 }), 0, 0.04, 0); leg.rotation.y = i * Math.PI / 4; });
  const seat = ball(chair, 0.44, LILAC, 0, 0.55, 0); seat.scale.set(1, 0.36, 1);
  const chairBack = soft(chair, 0.8, 0.66, 0.16, 0.08, LILAC, 0, 0.98, 0.36); chairBack.rotation.x = 0.16;

  // ---------- ABOUT: curved sofa, coffee table, an open book and a coffee ----------
  const lounge = group(scene, 0.6, 0, -2.7, 0, "about");
  soft(lounge, 4.5, 0.52, 1.35, 0.24, BOUCLE, 0, 0.3, 0);
  soft(lounge, 4.5, 0.8, 0.46, 0.2, BOUCLE, 0, 0.74, -0.5);
  const chaise = soft(lounge, 1.55, 0.52, 1.7, 0.24, BOUCLE, -1.75, 0.3, 1.15); chaise.rotation.y = 0.22;
  soft(lounge, 0.5, 0.7, 1.35, 0.2, BOUCLE, 2.2, 0.5, 0);
  const cushionA = soft(lounge, 0.62, 0.58, 0.2, 0.09, LILAC, -1.15, 0.86, -0.22); cushionA.rotation.set(-0.25, 0.15, 0.05);
  const cushionB = soft(lounge, 0.58, 0.54, 0.2, 0.09, PEACH, -0.4, 0.84, -0.2); cushionB.rotation.set(-0.25, -0.1, -0.06);
  const cushionC = soft(lounge, 0.6, 0.56, 0.2, 0.09, fabric("#fbf3e6"), 0.55, 0.85, -0.22); cushionC.rotation.set(-0.25, 0.05, 0.04);
  const table = group(lounge, 0.3, 0, 2.2);
  cyl(table, 0.86, 0.82, 0.12, STONE, 0, 0.4, 0);
  cyl(table, 0.42, 0.52, 0.34, STONE, 0, 0.17, 0);
  const bookL = box(table, 0.32, 0.022, 0.46, WHITE, -0.33, 0.475, 0.12); bookL.rotation.set(0, 0.25, 0.1);
  const bookR = box(table, 0.32, 0.022, 0.46, WHITE, -0.02, 0.475, 0.2); bookR.rotation.set(0, 0.25, -0.1);
  cyl(table, 0.11, 0.11, 0.012, WHITE, 0.42, 0.468, -0.2);
  cyl(table, 0.065, 0.055, 0.1, WHITE, 0.42, 0.52, -0.2);
  cyl(table, 0.055, 0.055, 0.008, mat("#6b4027", { roughness: 0.3 }), 0.42, 0.566, -0.2);
  const amber = group(lounge, 1.3, 0, 1.75);
  cyl(amber, 0.5, 0.5, 0.045, mat("#d98a4e", { roughness: 0.35, metalness: 0.3 }), 0, 0.56, 0);
  cyl(amber, 0.26, 0.3, 0.54, new THREE.MeshPhysicalMaterial({ color: "#f0a04b", roughness: 0.12, transparent: true, opacity: 0.55, envMapIntensity: 1 }), 0, 0.27, 0);
  soft(amber, 0.34, 0.05, 0.26, 0.012, mat("#b9a8de"), 0.05, 0.61, 0.02);
  soft(amber, 0.3, 0.045, 0.22, 0.012, mat("#f4ede1"), 0.07, 0.657, 0.03);

  // ---------- CONTACT: a round yellow armchair by the window ----------
  const armchair = group(scene, 3.6, 0, 0.2, -0.85, "contact");
  soft(armchair, 1.4, 0.46, 1.3, 0.22, YELLOW, 0, 0.27, 0);
  const hug = put(armchair, new THREE.TorusGeometry(0.62, 0.3, 24, 48, Math.PI), YELLOW, 0, 0.72, 0.08);
  hug.rotation.x = -Math.PI / 2;
  const pillow = soft(armchair, 0.5, 0.42, 0.18, 0.08, fabric("#fbf3e6"), 0, 0.72, -0.2); pillow.rotation.x = -0.3;

  // ---------- HIDDEN DETAILS: small things about me, found by walking close ----------
  const DARK = mat("#2b2a30", { roughness: 0.55, metalness: 0.15 });
  const SILVER = mat("#c9c9cf", { roughness: 0.25, metalness: 0.9, envMapIntensity: 1.1 });
  const GLASS = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.05, transparent: true, opacity: 0.22, clearcoat: 1, envMapIntensity: 1.4, depthWrite: false, side: THREE.DoubleSide });
  const secrets = [];
  function secret(parent, x, y, z, text) {
    const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o);
    const el = document.createElement("div"); el.className = "secret-note"; el.innerHTML = text;
    hero.appendChild(el); secrets.push({ o, el });
  }
  // a fabric strap that follows a curve (lanyards, camera strap)
  function ribbon(parent, pts, width, material, sideHint = new THREE.Vector3(1, 0, 0), segments = 60) {
    const curve = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q)));
    const pos = [], uv = [], idx = [];
    const length = curve.getLength();
    for (let i = 0; i <= segments; i += 1) {
      const t = i / segments, p = curve.getPoint(t), tan = curve.getTangent(t);
      const side = sideHint.clone().sub(tan.clone().multiplyScalar(sideHint.dot(tan))).normalize().multiplyScalar(width / 2);
      pos.push(p.x - side.x, p.y - side.y, p.z - side.z, p.x + side.x, p.y + side.y, p.z + side.z);
      uv.push(0, t * length / width, 1, t * length / width);
      if (i < segments) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, material); m.castShadow = true; parent.add(m); return m;
  }
  function strapMaterial(color, word, ink) {
    const t = canvasTexture(64, 256, (g, w, h) => {
      g.fillStyle = color; g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(255,255,255,0.08)"; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1); // woven look
      g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h);
      if (word) { g.save(); g.translate(w / 2, h / 2); g.rotate(Math.PI / 2); g.fillStyle = ink; g.font = "700 30px sans-serif"; g.textAlign = "center"; g.fillText(word, 0, 11); g.restore(); }
    });
    t.wrapT = THREE.RepeatWrapping;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide });
  }
  // a badge: printed card inside a clear plastic sleeve, metal clip on top
  function badge(parent, x, y, z, rx, ry, w, h, paint) {
    const g = group(parent, x, y, z, 0); g.rotation.order = "YXZ"; g.rotation.set(rx, ry, 0);
    const card = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: canvasTexture(400, Math.round(400 * h / w), paint), roughness: 0.6, side: THREE.DoubleSide }));
    card.castShadow = true; g.add(card);
    const sleeve = new THREE.Mesh(new RoundedBoxGeometry(w + 0.016, h + 0.03, 0.006, 3, 0.004), GLASS); sleeve.position.y = 0.006; g.add(sleeve);
    box(g, 0.035, 0.014, 0.006, SILVER, 0, h / 2 + 0.025, 0);
    const ring = put(g, new THREE.TorusGeometry(0.012, 0.0025, 8, 20), SILVER, 0, h / 2 + 0.042, 0);
    return g;
  }

  // 1. a plain STAFF / GÖREVLİ badge on a blue woven lanyard over the desk chair
  const BLUE_STRAP = strapMaterial("#2457d6");
  ribbon(chair, [[-0.13, 1.16, 0.3], [-0.12, 1.31, 0.36], [-0.1, 1.33, 0.44], [-0.06, 1.2, 0.5], [-0.012, 1.02, 0.515]], 0.035, BLUE_STRAP, new THREE.Vector3(0, 0, 1));
  ribbon(chair, [[0.15, 1.16, 0.3], [0.14, 1.31, 0.36], [0.12, 1.33, 0.44], [0.08, 1.2, 0.5], [0.032, 1.02, 0.515]], 0.035, BLUE_STRAP, new THREE.Vector3(0, 0, 1));
  box(chair, 0.05, 0.022, 0.012, SILVER, 0.01, 1.005, 0.517);
  badge(chair, 0.01, 0.86, 0.52, 0.12, 0, 0.15, 0.2, (g, w, h) => {
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#1f2b55"; g.fillRect(0, 0, w, h * 0.42);
    g.fillStyle = "#ffffff"; g.font = "800 78px sans-serif"; g.textAlign = "center"; g.fillText("STAFF", w / 2, h * 0.27);
    g.fillStyle = "#1f2b55"; g.font = "800 62px sans-serif"; g.fillText("GÖREVLİ", w / 2, h * 0.62);
    g.fillStyle = "#e8bd52"; g.fillRect(w * 0.2, h * 0.7, w * 0.6, 8);
    g.fillStyle = "#6f6876"; g.font = "500 30px sans-serif"; g.fillText("Aybüke Ulu", w / 2, h * 0.86);
  });
  secret(chair, 0.01, 1.08, 0.53, "<b>Staff badge</b>From the events I worked at as part of the team.");

  // 2. ZIPLAB badge lying on the desk, its black lanyard coiled beside it
  const zipCard = badge(desk, -0.4, 0.845, 0.36, -Math.PI / 2, 0.35, 0.14, 0.19, (g, w, h) => {
    g.fillStyle = "#d9f02b"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#1a1a1a"; g.font = "800 96px sans-serif"; g.textAlign = "center"; g.fillText("ziplab", w / 2, h * 0.42);
    g.font = "600 22px sans-serif"; g.fillText("Social Media Agency", w / 2, h * 0.42 + 34);
    g.fillRect(0, h * 0.66, w, h * 0.34); g.fillStyle = "#d9f02b"; g.font = "700 38px sans-serif"; g.fillText("Sosyal Medya", w / 2, h * 0.8); g.fillText("Ekibi", w / 2, h * 0.8 + 42);
  });
  const coil = []; for (let i = 0; i <= 36; i += 1) { const a = i / 36 * Math.PI * 2.2 + 0.4, r = 0.11 + 0.02 * Math.sin(i); coil.push([-0.7 + Math.cos(a) * r * 1.2, 0.837 + i * 0.0002, 0.3 + Math.sin(a) * r]); }
  ribbon(desk, coil, 0.03, strapMaterial("#1b1b1f", "ziplab", "#d9f02b"), new THREE.Vector3(0, 1, 0), 120);
  secret(desk, -0.45, 1.05, 0.33, "<b>Ziplab badge</b>Sosyal medya ekibi. My internship: posts and reels for the agency and its clients.");

  // 3. AI VIDEO FEST badge hanging from the corner of the screen
  ribbon(desk, [[0.74, 1.8, -0.21], [0.83, 1.835, -0.215], [0.9, 1.8, -0.24], [0.905, 1.6, -0.21], [0.88, 1.42, -0.19]], 0.03, strapMaterial("#141414"), new THREE.Vector3(0, 0, 1));
  ribbon(desk, [[0.74, 1.8, -0.29], [0.83, 1.835, -0.285], [0.9, 1.8, -0.26], [0.86, 1.6, -0.2], [0.86, 1.42, -0.19]], 0.03, strapMaterial("#141414"), new THREE.Vector3(0, 0, 1));
  badge(desk, 0.87, 1.3, -0.185, 0.05, 0.08, 0.11, 0.17, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, w, h); grd.addColorStop(0, "#1b1530"); grd.addColorStop(1, "#30235a");
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    const t = g.createLinearGradient(0, 0, w, 0); t.addColorStop(0, "#ff4f6d"); t.addColorStop(0.5, "#ffa24a"); t.addColorStop(1, "#7a7cff");
    g.fillStyle = t; g.font = "900 120px sans-serif"; g.fillText("AI", 30, 150);
    g.fillStyle = "#ffffff"; g.font = "800 46px sans-serif"; g.fillText("VIDEO", 30, 205); g.fillText("FEST", 30, 252);
    g.font = "800 58px sans-serif"; g.fillText("17", 250, 110); g.fillText("04", 250, 170); g.fillText("26", 250, 230);
    g.fillStyle = "#f2f2f2"; g.fillRect(30, h - 150, w - 60, 52); g.fillStyle = "#333"; g.font = "italic 28px sans-serif"; g.fillText("Aybüke Ulu", 50, h - 114);
    g.fillStyle = "#ffffff"; g.font = "700 30px sans-serif"; g.textAlign = "center"; g.fillText("EKİP", w / 2, h - 50);
  });
  secret(desk, 0.87, 1.55, -0.15, "<b>AI Video Fest</b>17.04.26. My badge from the festival team: EKİP.");

  // 4. mirrorless camera with a lens and a strap, on the coffee table
  const cam = group(table, 0.2, 0.468, 0.4, -0.55);
  soft(cam, 0.27, 0.15, 0.075, 0.018, DARK, 0, 0.075, 0);
  soft(cam, 0.06, 0.15, 0.06, 0.02, mat("#1d1c21", { roughness: 0.9 }), 0.11, 0.075, 0.035);
  soft(cam, 0.09, 0.05, 0.08, 0.012, DARK, -0.05, 0.165, -0.005);
  soft(cam, 0.27, 0.012, 0.075, 0.004, SILVER, 0, 0.151, 0);
  cyl(cam, 0.022, 0.022, 0.016, mat("#3a3940", { roughness: 0.4, metalness: 0.5 }), 0.07, 0.165, -0.005);
  cyl(cam, 0.012, 0.012, 0.012, SILVER, 0.105, 0.162, 0.02);
  box(cam, 0.03, 0.006, 0.025, SILVER, -0.05, 0.193, -0.005);
  const grooves = canvasTexture(256, 16, (g, w, h) => { g.fillStyle = "#1c1b20"; g.fillRect(0, 0, w, h); g.fillStyle = "#3a3940"; for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 3, h); });
  grooves.wrapS = THREE.RepeatWrapping; grooves.repeat.set(4, 1);
  const lensParts = [[0.05, 0.05, 0.012, SILVER, 0.044], [0.046, 0.046, 0.05, DARK, 0.075], [0.047, 0.047, 0.035, new THREE.MeshStandardMaterial({ map: grooves, roughness: 0.8 }), 0.117], [0.044, 0.044, 0.02, DARK, 0.144]];
  lensParts.forEach(([rt, rb, hgt, m, zz]) => { const c = cyl(cam, rt, rb, hgt, m, -0.01, 0.07, zz); c.rotation.x = Math.PI / 2; });
  const glass = cyl(cam, 0.034, 0.034, 0.004, mat("#284a7a", { roughness: 0.02, metalness: 0.9, envMapIntensity: 2 }), -0.01, 0.07, 0.155); glass.rotation.x = Math.PI / 2;
  ribbon(cam, [[-0.14, 0.12, 0], [-0.2, 0.02, 0.05], [-0.16, -0.02, 0.22], [0.05, -0.02, 0.28], [0.2, -0.02, 0.16], [0.14, 0.12, 0]], 0.025, strapMaterial("#2b2a30", "α", "#888"), new THREE.Vector3(0, 1, 0));
  secret(cam, 0, 0.36, 0, "<b>My camera</b>Photography is how I notice things: light, colour and small moments.");

  // coffee mug on the desk (no note, just life)
  const mugTex = canvasTexture(256, 96, (g, w, h) => { g.fillStyle = "#fbf8f2"; g.fillRect(0, 0, w, h); g.fillStyle = "#b9a8de"; g.fillRect(0, h * 0.7, w, h * 0.12); });
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.16, 40, 1, true), new THREE.MeshStandardMaterial({ map: mugTex, roughness: 0.35, side: THREE.DoubleSide }));
  mug.position.set(0.82, 0.925, 0.16); mug.castShadow = true; desk.add(mug);
  cyl(desk, 0.068, 0.068, 0.01, WHITE, 0.82, 0.848, 0.16);
  cyl(desk, 0.07, 0.07, 0.004, mat("#4a2a18", { roughness: 0.15 }), 0.82, 0.98, 0.16);
  const handle = put(desk, new THREE.TorusGeometry(0.042, 0.011, 12, 24), WHITE, 0.9, 0.93, 0.16); handle.rotation.y = 0;
  const steamTex = canvasTexture(64, 128, (g, w, h) => { const grd = g.createLinearGradient(0, h, 0, 0); grd.addColorStop(0, "rgba(255,255,255,0.7)"); grd.addColorStop(1, "rgba(255,255,255,0)"); g.strokeStyle = grd; g.lineWidth = 7; g.lineCap = "round"; g.beginPath(); g.moveTo(32, h); g.bezierCurveTo(10, h * 0.7, 54, h * 0.45, 28, 4); g.stroke(); });
  [0, 1.2].forEach((r, i) => { const s1 = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.16), new THREE.MeshBasicMaterial({ map: steamTex, transparent: true, depthWrite: false, opacity: 0.6, side: THREE.DoubleSide })); s1.position.set(0.82 + i * 0.015, 1.07, 0.16); s1.rotation.y = r; desk.add(s1); });

  // 5. spiral notebook with handwriting and a pen, on the chaise
  const noteTex = canvasTexture(400, 280, (g, w, h) => { g.fillStyle = "#fffaf0"; g.fillRect(0, 0, w, h); g.strokeStyle = "#b8c6e2"; g.lineWidth = 2; for (let y = 34; y < h; y += 20) { g.beginPath(); g.moveTo(14, y); g.lineTo(w - 14, y); g.stroke(); } g.strokeStyle = "#5a4f86"; g.lineWidth = 3; for (let y = 32; y < h - 20; y += 20) { const x0 = y < 60 ? 30 : 24; g.beginPath(); g.moveTo(x0, y - 4); for (let x = x0; x < w * (0.42 + ((y * 7) % 30) / 100); x += 6) g.lineTo(x, y - 4 - Math.sin(x * 0.55 + y) * 3.5); g.stroke(); } g.fillStyle = "#e9d9c2"; g.fillRect(w / 2 - 3, 0, 6, h); });
  const book = group(lounge, -1.6, 0.575, 1.35, 0.5);
  soft(book, 0.54, 0.02, 0.37, 0.008, mat("#b9a8de"), 0, 0, 0);
  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.34), [WHITE, WHITE, new THREE.MeshStandardMaterial({ map: noteTex, roughness: 0.9 }), WHITE, WHITE, WHITE]);
  pages.position.y = 0.018; pages.castShadow = true; book.add(pages);
  for (let i = 0; i < 12; i += 1) { const r = put(book, new THREE.TorusGeometry(0.014, 0.0025, 8, 16), SILVER, 0, 0.022, -0.15 + i * 0.027); r.rotation.y = Math.PI / 2; }
  const pen = group(book, 0.12, 0.04, 0.02, 0.6);
  const barrel = cyl(pen, 0.007, 0.007, 0.16, mat("#e8bd52", { roughness: 0.3 }), 0, 0, 0); barrel.rotation.z = Math.PI / 2;
  const tip = put(pen, new THREE.ConeGeometry(0.007, 0.022, 16), SILVER, 0.091, 0, 0); tip.rotation.z = -Math.PI / 2;
  secret(lounge, -1.6, 0.85, 1.35, "<b>My notebook</b>I learn by writing things down by hand. Every project starts here.");

  // ---------- plants and a floor lamp ----------
  const leafGeometry = new THREE.SphereGeometry(1, 14, 10);
  function leaf(parent, x, y, z, size, material) {
    const mesh = new THREE.Mesh(leafGeometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(size, size * 0.16, size * 0.62);
    mesh.rotation.set((rnd() - 0.5) * 1.4, rnd() * Math.PI * 2, (rnd() - 0.5) * 1.4);
    mesh.castShadow = true;
    parent.add(mesh);
  }
  const fig = group(scene, -1.75, 0, -4.2);
  cyl(fig, 0.34, 0.26, 0.62, TERRACOTTA, 0, 0.31, 0);
  cyl(fig, 0.035, 0.045, 2.0, mat("#8a6a4c"), 0, 1.6, 0);
  for (let i = 0; i < 22; i += 1) {
    const height = 1.7 + rnd() * 1.5;
    const reach = 0.25 + rnd() * 0.5;
    const angle = rnd() * Math.PI * 2;
    leaf(fig, Math.cos(angle) * reach, height, Math.sin(angle) * reach, 0.3 + rnd() * 0.14, rnd() > 0.5 ? LEAF : LEAF_LIGHT);
  }
  [[-1.75, 4.55, -4.35], [1.75, 4.6, -4.35], [4.7, 4.5, -3.3]].forEach(([x, y, z]) => {
    const hanging = group(scene, x, y, z);
    cyl(hanging, 0.3, 0.22, 0.34, mat("#f3ead9"), 0, 0.2, 0);
    for (let strand = 0; strand < 7; strand += 1) {
      const angle = rnd() * Math.PI * 2;
      const length = 8 + Math.floor(rnd() * 9);
      let px = Math.cos(angle) * 0.24, pz = Math.sin(angle) * 0.24;
      for (let n = 0; n < length; n += 1) {
        px += (rnd() - 0.5) * 0.09; pz += (rnd() - 0.5) * 0.09;
        leaf(hanging, px, 0.2 - n * 0.14, pz, 0.085 + rnd() * 0.03, rnd() > 0.45 ? LEAF_LIGHT : LEAF);
      }
    }
  });
  const floorLamp = group(scene, 4.75, 0, -2.5);
  cyl(floorLamp, 0.24, 0.26, 0.03, GOLD, 0, 0.015, 0);
  cyl(floorLamp, 0.018, 0.018, 1.7, GOLD, 0, 0.87, 0);
  const shadeMaterial = mat("#fbf0d8", { emissive: "#ffcf8a", emissiveIntensity: 0, roughness: 0.9 });
  const shade = cyl(floorLamp, 0.16, 0.32, 0.4, shadeMaterial, 0, 1.85, 0);
  shade.castShadow = false;
  const floorLight = new THREE.PointLight("#ffc98a", 0, 9, 1.6);
  floorLight.position.set(0, 1.75, 0);
  floorLamp.add(floorLight);

  // ---------- sky and sea ----------
  const skyUniforms = {
    top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() },
    sunColor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }
  };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 top;
      uniform vec3 horizon;
      uniform vec3 sunColor;
      uniform vec3 sunDir;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(horizon, top, pow(h, 0.55));
        float s = max(dot(d, normalize(sunDir)), 0.0);
        col += sunColor * (pow(s, 1200.0) * 5.0 + pow(s, 60.0) * 0.5 + pow(s, 7.0) * 0.2);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  scene.add(sky);

  const seaUniforms = {
    deep: { value: new THREE.Color() }, shallow: { value: new THREE.Color() }, horizon: { value: new THREE.Color() },
    sunColor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, time: { value: 0 }
  };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800), new THREE.ShaderMaterial({
    uniforms: seaUniforms,
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      uniform vec3 deep;
      uniform vec3 shallow;
      uniform vec3 horizon;
      uniform vec3 sunColor;
      uniform vec3 sunDir;
      uniform float time;
      varying vec3 vWorld;
      void main() {
        vec3 view = normalize(cameraPosition - vWorld);
        float dist = length(cameraPosition.xz - vWorld.xz);
        vec2 p = vWorld.xz;
        float w1 = sin(p.x * 0.35 + time * 0.8) * cos(p.y * 0.22 - time * 0.6);
        float w2 = sin(p.x * 1.3 - time * 1.1 + p.y * 0.9);
        float w3 = sin(p.y * 2.1 + time * 1.4 + sin(p.x * 1.7));
        float calm = 1.0 / (1.0 + dist * 0.02);
        vec3 n = normalize(vec3((w1 * 0.5 + w2 * 0.3 + w3 * 0.2) * 0.22 * calm, 1.0, (w1 * 0.3 - w2 * 0.4 + w3 * 0.3) * 0.22 * calm));
        float fres = pow(1.0 - max(dot(n, view), 0.0), 3.0);
        vec3 col = mix(deep, shallow, clamp(fres * 1.3 + 0.12, 0.0, 1.0));
        vec3 r = reflect(-view, n);
        float s = max(dot(r, normalize(sunDir)), 0.0);
        col += sunColor * (pow(s, 220.0) * 2.4 + pow(s, 22.0) * 0.28);
        col = mix(col, horizon, smoothstep(90.0, 800.0, dist));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, -2.4, -905.2);
  scene.add(sea);

  // ---------- lights ----------
  const ambient = new THREE.HemisphereLight("#fff6f2", "#e9dccb", 1.1);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight("#fff1e0", 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -12; sun.shadow.camera.right = 12;
  sun.shadow.camera.top = 12; sun.shadow.camera.bottom = -12;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 90;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 4;
  sun.target.position.set(0, 0, -1);
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight("#fff3ea", 0.55);
  fill.position.set(2, 5, 9);
  scene.add(fill);

  // ---------- TEMPORALITY: the light of each stage of the day ----------
  const colorKeys = ["skyTop", "skyHorizon", "seaDeep", "seaShallow", "sun", "ambient"];
  const numberKeys = ["sunPower", "ambientPower", "exposure"];
  const live = { sunDir: new THREE.Vector3(), lamp: 0 };
  const goal = { sunDir: new THREE.Vector3(), lamp: 0 };
  colorKeys.forEach(key => { live[key] = new THREE.Color(); goal[key] = new THREE.Color(); });
  function setGoal(index, instant) {
    const stage = CONFIG.STAGES[index] || CONFIG.STAGES[0];
    colorKeys.forEach(key => goal[key].set(stage[key]));
    numberKeys.forEach(key => { goal[key] = stage[key]; });
    goal.sunDir.fromArray(stage.sunDir).normalize();
    goal.lamp = stage.lampOn ? 1 : 0;
    if (instant) {
      colorKeys.forEach(key => live[key].copy(goal[key]));
      numberKeys.forEach(key => { live[key] = goal[key]; });
      live.sunDir.copy(goal.sunDir);
      live.lamp = goal.lamp;
    }
  }
  function applyLight() {
    skyUniforms.top.value.copy(live.skyTop);
    skyUniforms.horizon.value.copy(live.skyHorizon);
    skyUniforms.sunColor.value.copy(live.sun);
    skyUniforms.sunDir.value.copy(live.sunDir);
    seaUniforms.deep.value.copy(live.seaDeep);
    seaUniforms.shallow.value.copy(live.seaShallow);
    seaUniforms.horizon.value.copy(live.skyHorizon);
    seaUniforms.sunColor.value.copy(live.sun);
    seaUniforms.sunDir.value.copy(live.sunDir);
    sun.color.copy(live.sun);
    sun.intensity = live.sunPower;
    sun.position.copy(live.sunDir).multiplyScalar(40).add(sun.target.position);
    ambient.color.copy(live.ambient);
    ambient.intensity = live.ambientPower;
    renderer.toneMappingExposure = live.exposure;
    deskLamp.intensity = live.lamp * 5;
    floorLight.intensity = live.lamp * 16;
    shadeMaterial.emissiveIntensity = live.lamp * 1.4;
  }
  setGoal(Number(document.documentElement.dataset.stage) || 0, true);
  document.addEventListener("studio:stage", event => setGoal(event.detail.index, reduceMotion));

  // ---------- AGENCY: looking around, choosing an object, camera glide ----------
  const camPos = new THREE.Vector3().fromArray(VIEWS.home.pos);
  const camLook = new THREE.Vector3().fromArray(VIEWS.home.look);
  const look = { x: 0, y: 0, goalX: 0, goalY: 0 };
  let glide = null;
  function glideTo(name, seconds) {
    const view = VIEWS[name] || VIEWS.home;
    if (seconds <= 0) {
      camPos.fromArray(view.pos); camLook.fromArray(view.look); glide = null;
    } else {
      glide = {
        fromPos: camPos.clone(), fromLook: camLook.clone().add(new THREE.Vector3(look.x, look.y, 0)),
        toPos: new THREE.Vector3().fromArray(view.pos), toLook: new THREE.Vector3().fromArray(view.look), t: 0, seconds,
        via: view.via ? new THREE.Vector3().fromArray(view.via) : null
      };
    }
    look.x = look.y = look.goalX = look.goalY = 0;
  }
  // ---------- WALKING: the visitor moves through the room ----------
  const WALK = { speed: CONFIG.WALK_SPEED, turn: CONFIG.WALK_TURN_SPEED, eye: CONFIG.WALK_EYE_HEIGHT, drag: 0.0045, body: 0.3 };
  const walk = { on: false, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, saved: null, moved: 0 };
  const keys = new Set();
  const joy = { x: 0, y: 0 };
  const BOUNDS = { minX: -5.05, maxX: 5.15, minZ: -4.55, maxZ: 8.65 };
  const blockers = [];
  scene.updateMatrixWorld(true);
  function block(obj, lx, lz, r) { const v = new THREE.Vector3(lx, 0, lz); obj.localToWorld(v); blockers.push([v.x, v.z, r]); }
  for (let lx = -1.25; lx <= 1.26; lx += 0.5) block(desk, lx, 0, 0.62);
  block(chair, 0, 0, 0.45);
  for (let lx = -2.0; lx <= 2.01; lx += 0.5) block(lounge, lx, -0.05, 0.7);
  block(lounge, -1.75, 1.15, 0.85);
  block(table, 0, 0, 0.9);
  block(amber, 0, 0, 0.55);
  block(armchair, 0, 0, 0.85);
  block(fig, 0, 0, 0.45);
  block(floorLamp, 0, 0, 0.35);
  function collide() {
    for (const [bx, bz, r] of blockers) {
      const dx = walk.x - bx, dz = walk.z - bz, d = Math.hypot(dx, dz), min = r + WALK.body;
      if (d < min && d > 1e-4) { walk.x = bx + (dx / d) * min; walk.z = bz + (dz / d) * min; }
    }
    walk.x = THREE.MathUtils.clamp(walk.x, BOUNDS.minX, BOUNDS.maxX);
    walk.z = THREE.MathUtils.clamp(walk.z, BOUNDS.minZ, BOUNDS.maxZ);
  }
  function applyWalk() {
    const c = Math.cos(walk.pitch);
    camPos.set(walk.x, walk.y, walk.z);
    camLook.set(walk.x + Math.sin(walk.yaw) * c, walk.y + Math.sin(walk.pitch), walk.z + Math.cos(walk.yaw) * c);
  }
  function startWalk() {
    if (walk.on || glide) return;
    const dir = camLook.clone().add(new THREE.Vector3(look.x, look.y, 0)).sub(camPos).normalize();
    walk.yaw = Math.atan2(dir.x, dir.z);
    walk.pitch = Math.asin(dir.y);
    walk.x = camPos.x; walk.y = camPos.y; walk.z = camPos.z;
    look.x = look.y = look.goalX = look.goalY = 0;
    walk.on = true; walk.moved = 0;
    hero.classList.add("walking");
  }
  function stopWalk() {
    walk.on = false; walk.saved = null; keys.clear(); joy.x = joy.y = 0;
    hero.classList.remove("walking");
    glideTo("home", CONFIG.CAMERA_GLIDE_SECONDS);
  }
  function stepWalk(dt) {
    let fwd = 0, side = 0, turn = 0;
    if (keys.has("w") || keys.has("arrowup")) fwd += 1;
    if (keys.has("s") || keys.has("arrowdown")) fwd -= 1;
    if (keys.has("a")) side -= 1;
    if (keys.has("d")) side += 1;
    if (keys.has("arrowleft")) turn += 1;
    if (keys.has("arrowright")) turn -= 1;
    fwd -= joy.y; side += joy.x;
    const amount = Math.hypot(fwd, side);
    if (amount > 1) { fwd /= amount; side /= amount; }
    walk.yaw += turn * WALK.turn * dt;
    const fx = Math.sin(walk.yaw), fz = Math.cos(walk.yaw);
    walk.x += (fx * fwd - fz * side) * WALK.speed * dt;
    walk.z += (fz * fwd + fx * side) * WALK.speed * dt;
    collide();
    walk.moved += Math.min(amount, 1) * dt;
    const bob = amount > 0.05 && !reduceMotion ? Math.sin(performance.now() / 140) * 0.012 : 0;
    walk.y += (WALK.eye - walk.y) * Math.min(1, dt * 2.5);
    applyWalk();
    camPos.y += bob;
    if (walk.moved > 2.5) hint.classList.add("gone");
  }

  // walking controls: keys, joystick on touch screens, a way back to the door
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const ui = document.createElement("div");
  ui.className = "walk-ui";
  ui.innerHTML = `<p class="walk-hint">${coarse ? "Walk with the joystick · swipe to look · tap an object to step into it" : "Walk in with W A S D or the arrow keys · drag to look · click an object to step into it"}</p>
    <button type="button" class="walk-exit">↺ Back to the door</button>
    <div class="joy" aria-hidden="true"><span></span></div>`;
  hero.appendChild(ui);
  const hint = ui.querySelector(".walk-hint");
  ui.querySelector(".walk-exit").addEventListener("click", stopWalk);
  const joyEl = ui.querySelector(".joy"), knob = joyEl.querySelector("span");
  let joyId = null;
  function joyMove(event) {
    const r = joyEl.getBoundingClientRect(), max = r.width / 2 - 12;
    let dx = event.clientX - (r.left + r.width / 2), dy = event.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy); if (d > max) { dx = dx / d * max; dy = dy / d * max; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    joy.x = dx / max; joy.y = dy / max;
  }
  joyEl.addEventListener("pointerdown", event => { joyId = event.pointerId; joyEl.setPointerCapture(joyId); startWalk(); joyMove(event); event.preventDefault(); });
  joyEl.addEventListener("pointermove", event => { if (event.pointerId === joyId) joyMove(event); });
  const joyEnd = () => { joyId = null; joy.x = joy.y = 0; knob.style.transform = ""; };
  joyEl.addEventListener("pointerup", joyEnd); joyEl.addEventListener("pointercancel", joyEnd);

  const MOVE_KEYS = ["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"];
  window.addEventListener("keydown", event => {
    const k = event.key.toLowerCase();
    if (!MOVE_KEYS.includes(k) || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.target.closest && event.target.closest("input, textarea, select, [contenteditable]")) return;
    if (hero.getBoundingClientRect().bottom < window.innerHeight * 0.6) return; // the room is scrolled away
    event.preventDefault();
    keys.add(k); startWalk();
  });
  window.addEventListener("keyup", event => keys.delete(event.key.toLowerCase()));
  window.addEventListener("blur", () => keys.clear());

  window.ROOM = {
    focus(id) {
      if (walk.on) walk.saved = { x: walk.x, y: walk.y, z: walk.z, yaw: walk.yaw, pitch: walk.pitch };
      keys.clear(); joyEnd();
      glideTo(id, CONFIG.CAMERA_GLIDE_SECONDS);
    },
    home(instant) {
      if (walk.on && walk.saved) { Object.assign(walk, walk.saved); walk.saved = null; glide = null; applyWalk(); return; }
      glideTo("home", instant ? 0 : CONFIG.CAMERA_GLIDE_SECONDS);
    }
  };

  // points in the room that the labelled spots follow on screen
  const anchors = {
    projects: new THREE.Object3D(), gallery: new THREE.Object3D(), about: new THREE.Object3D(), contact: new THREE.Object3D()
  };
  desk.add(anchors.projects); anchors.projects.position.set(0, 1.44, -0.2);
  photoWall.add(anchors.gallery); anchors.gallery.position.set(0.1, 2.45, 0);
  table.add(anchors.about); anchors.about.position.set(-0.15, 0.6, 0.15);
  armchair.add(anchors.contact); anchors.contact.position.set(0, 0.95, 0);

  const clickable = [desk, photoWall, lounge, armchair];
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hot = null;
  function objectAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(clickable, true)[0];
    let node = hit ? hit.object : null;
    while (node && !node.userData.spot) node = node.parent;
    return node ? node.userData.spot : null;
  }
  function setHot(id) {
    if (hot === id) return;
    if (hot && spotEls[hot]) spotEls[hot].classList.remove("hot");
    hot = id;
    if (hot && spotEls[hot]) spotEls[hot].classList.add("hot");
    canvas.style.cursor = hot ? "pointer" : "grab";
  }
  let press = null;
  canvas.addEventListener("pointermove", event => {
    const rect = canvas.getBoundingClientRect();
    if (walk.on && press) {
      walk.yaw += (event.clientX - press.lastX) * WALK.drag; // drag the room like a photo sphere
      walk.pitch = THREE.MathUtils.clamp(walk.pitch + (event.clientY - press.lastY) * WALK.drag, -0.9, 0.6);
      press.lastX = event.clientX; press.lastY = event.clientY;
      if (!glide) applyWalk();
      return;
    }
    if (walk.on && event.pointerType === "mouse") { if (!glide) setHot(objectAt(event.clientX, event.clientY)); return; }
    if (event.pointerType === "mouse") {
      look.goalX = (((event.clientX - rect.left) / rect.width) * 2 - 1) * CONFIG.LOOK_RANGE_X;
      look.goalY = -(((event.clientY - rect.top) / rect.height) * 2 - 1) * CONFIG.LOOK_RANGE_Y;
      if (!glide) setHot(objectAt(event.clientX, event.clientY));
    } else if (press) {
      look.goalX = THREE.MathUtils.clamp(press.lookX - ((event.clientX - press.x) / rect.width) * CONFIG.LOOK_RANGE_X * 3, -CONFIG.LOOK_RANGE_X * 1.8, CONFIG.LOOK_RANGE_X * 1.8);
    }
  });
  canvas.addEventListener("pointerdown", event => { press = { x: event.clientX, y: event.clientY, lastX: event.clientX, lastY: event.clientY, lookX: look.goalX }; });
  canvas.addEventListener("pointerup", event => {
    const moved = press ? Math.hypot(event.clientX - press.x, event.clientY - press.y) : 0;
    press = null;
    if (moved > 8 || glide) return;
    const id = objectAt(event.clientX, event.clientY);
    if (id && spotEls[id]) spotEls[id].click();
  });
  canvas.addEventListener("pointerleave", () => { press = null; setHot(null); });

  // ---------- size, visibility, render loop ----------
  let sizedW = 0, sizedH = 0;
  function resize() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    sizedW = width; sizedH = height;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = width < height ? 72 : 50; // wider view on upright phones
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  document.documentElement.classList.add("room-on"); // show the canvas first, so it can be measured
  resize();
  let onScreen = true;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(entries => { onScreen = entries[0].isIntersecting; }).observe(hero);
  }

  const clock = new THREE.Clock();
  const lookNow = new THREE.Vector3();
  const point = new THREE.Vector3();
  function frame() {
    window.requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!onScreen) return;
    if (canvas.clientWidth !== sizedW || canvas.clientHeight !== sizedH) resize(); // keep the picture sharp

    // light eases towards the stage of the day
    const k = reduceMotion ? 1 : Math.min(1, (dt * 3) / CONFIG.LIGHT_CHANGE_SECONDS);
    colorKeys.forEach(key => live[key].lerp(goal[key], k));
    numberKeys.forEach(key => { live[key] += (goal[key] - live[key]) * k; });
    live.sunDir.lerp(goal.sunDir, k).normalize();
    live.lamp += (goal.lamp - live.lamp) * k;
    applyLight();
    if (!reduceMotion) seaUniforms.time.value += dt;

    // camera
    if (glide) {
      glide.t = Math.min(1, glide.t + dt / glide.seconds);
      const e = glide.t < 0.5 ? 4 * glide.t * glide.t * glide.t : 1 - Math.pow(-2 * glide.t + 2, 3) / 2;
      if (glide.via) { // a soft curve: start → in front of the object → into it
        const a = (1 - e) * (1 - e), b = 2 * (1 - e) * e, c = e * e;
        camPos.set(0, 0, 0).addScaledVector(glide.fromPos, a).addScaledVector(glide.via, b).addScaledVector(glide.toPos, c);
      } else camPos.lerpVectors(glide.fromPos, glide.toPos, e);
      camLook.lerpVectors(glide.fromLook, glide.toLook, e);
      if (glide.t >= 1) glide = null;
    } else if (walk.on) {
      stepWalk(dt);
    } else {
      const ease = reduceMotion ? 1 : Math.min(1, dt * 3.5);
      look.x += (look.goalX - look.x) * ease;
      look.y += (look.goalY - look.y) * ease;
    }
    camera.position.copy(camPos);
    lookNow.copy(camLook);
    lookNow.x += look.x;
    lookNow.y += look.y;
    camera.lookAt(lookNow);
    camera.updateMatrixWorld();

    // labelled spots follow their objects
    const width = canvas.clientWidth, height = canvas.clientHeight;
    Object.keys(anchors).forEach(id => {
      const el = spotEls[id];
      if (!el) return;
      anchors[id].getWorldPosition(point);
      point.project(camera);
      const visible = point.z < 1 && Math.abs(point.x) < 1.05 && Math.abs(point.y) < 1.05 && !glide;
      el.classList.toggle("away", !visible);
      el.style.left = `${(point.x * 0.5 + 0.5) * width}px`;
      el.style.top = `${(-point.y * 0.5 + 0.5) * height}px`;
    });

    secrets.forEach(({ o, el }) => {
      o.getWorldPosition(point);
      const near = point.distanceTo(camera.position) < CONFIG.NOTE_DISTANCE;
      point.project(camera);
      // low things (a camera on the table) can sit just under the bottom edge: keep their note on screen
      const show = near && point.z < 1 && Math.abs(point.x) < 1 && point.y > -1.25 && point.y < 0.95;
      el.classList.toggle("show", show);
      el.style.left = `${THREE.MathUtils.clamp((point.x * 0.5 + 0.5) * width, 120, width - 120)}px`;
      el.style.top = `${Math.min((-point.y * 0.5 + 0.5) * height, height - 16)}px`;
    });
    renderer.render(scene, camera);
  }
  canvas.style.cursor = "grab";
  document.documentElement.classList.add("room-on");
  frame();
}
