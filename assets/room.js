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
  projects: { pos: [-0.9, 1.55, 3.0], look: [-2.8, 1.2, 0.4] },
  gallery:  { pos: [-1.6, 1.9, -2.6], look: [-5.5, 2.35, -2.6] },
  about:    { pos: [0.8, 1.75, 2.6],  look: [0.9, 0.45, -0.6] },
  contact:  { pos: [1.5, 1.5, 2.7],   look: [3.6, 0.7, 0.2] }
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
        toPos: new THREE.Vector3().fromArray(view.pos), toLook: new THREE.Vector3().fromArray(view.look), t: 0, seconds
      };
    }
    look.x = look.y = look.goalX = look.goalY = 0;
  }
  window.ROOM = {
    focus(id) { glideTo(id, CONFIG.CAMERA_GLIDE_SECONDS); },
    home(instant) { glideTo("home", instant ? 0 : CONFIG.CAMERA_GLIDE_SECONDS); }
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
    if (event.pointerType === "mouse") {
      look.goalX = (((event.clientX - rect.left) / rect.width) * 2 - 1) * CONFIG.LOOK_RANGE_X;
      look.goalY = -(((event.clientY - rect.top) / rect.height) * 2 - 1) * CONFIG.LOOK_RANGE_Y;
      if (!glide) setHot(objectAt(event.clientX, event.clientY));
    } else if (press) {
      look.goalX = THREE.MathUtils.clamp(press.lookX - ((event.clientX - press.x) / rect.width) * CONFIG.LOOK_RANGE_X * 3, -CONFIG.LOOK_RANGE_X * 1.8, CONFIG.LOOK_RANGE_X * 1.8);
    }
  });
  canvas.addEventListener("pointerdown", event => { press = { x: event.clientX, y: event.clientY, lookX: look.goalX }; });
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
      camPos.lerpVectors(glide.fromPos, glide.toPos, e);
      camLook.lerpVectors(glide.fromLook, glide.toLook, e);
      if (glide.t >= 1) glide = null;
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

    renderer.render(scene, camera);
  }
  canvas.style.cursor = "grab";
  document.documentElement.classList.add("room-on");
  frame();
}
