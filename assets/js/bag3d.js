/* ==========================================================================
   Marlowby — 3D popcorn bag (home page)
   A Three.js scene drawn on a fixed canvas behind the page. The bag's
   position, rotation and size are keyframed to page sections marked with
   data-scene="…"; scrolling blends between them. In the "burst" scene the
   bag pops open and kernels of popcorn fly out.

   Build notes
   - The pouch is two curved planes (front + back) that meet at their edges.
     Both faces use our own label artwork for the fictional Wexley's Kettle
     Corn, printed onto a generated kraft-paper texture.
   - A generated normal map adds paper tooth, creases, the zipper and the
     crimped heat seals. A second map makes only the Marlowby sticker glossy;
     the kraft itself stays matte.
   - Each popcorn kernel is an icosphere pushed outward in a few random
     directions, which gives the lumpy "cauliflower" shape of popped corn.
   - Rendering pauses when the bag is off screen or the tab is hidden.
   ========================================================================== */
import * as THREE from "../../vendor/three/three.min.js";

const { RoomEnvironment } = THREE;

const canvas = document.getElementById("bag-canvas");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* -------------------------------------------------------------------------
   Keyframes: one per data-scene section. Units:
   x, y  → fraction of half the viewport (−1 left/bottom … 1 right/top)
   s     → bag height as a fraction of viewport height
   rx, ry, rz → radians;  burst → 0 closed … 1 fully popped;  o → opacity
   ------------------------------------------------------------------------- */
const TAU = Math.PI * 2;
const PI = Math.PI;
// kx: how far kernels fly to the right (1 = same as to the left)
const SCENES = {
  hero:  { x: 0.6,  y: -0.08, s: 0.6,  rx: 0.05,  ry: -0.5,       rz: 0.05,  burst: 0,   o: 1, kx: 1,   sh: 0.9 },
  how1:  { x: 0.5,  y: -0.02, s: 0.6,  rx: 0.02,  ry: 0.35,       rz: -0.04, burst: 0,   o: 1, kx: 1,   sh: 1 },
  how2:  { x: 0.5,  y: 0.0,   s: 0.58, rx: 0.1,   ry: 1.25,       rz: 0.12,  burst: 0,   o: 1, kx: 1,   sh: 1 },
  how3:  { x: 0.5,  y: -0.02, s: 0.62, rx: 0.0,   ry: PI - 0.22,  rz: 0.03,  burst: 0,   o: 1, kx: 1,   sh: 1 },
  burst: { x: -0.5, y: -0.2,  s: 0.5,  rx: -0.22, ry: TAU,        rz: 0.0,   burst: 1,   o: 1, kx: 0.35, sh: 0 },
  box:   { x: -0.5, y: -0.2,  s: 0.5,  rx: -0.22, ry: TAU,        rz: 0.0,   burst: 1,   o: 1, kx: 0.35, sh: 0 },
  out:   { x: -0.5, y: 0.35,  s: 0.46, rx: 0.1,   ry: TAU + 0.6,  rz: 0.2,   burst: 1.6, o: 0, kx: 0.35, sh: 0 },
  // used once to render assets/img/bag-still.webp, the picture shown when
  // WebGL is unavailable
  still: { x: 0,    y: 0.08,  s: 0.72, rx: 0.04,  ry: -0.42,      rz: 0.04,  burst: 0,   o: 1, kx: 1,   sh: 0.8 }
};
// On phones the text and the bag can't sit side by side. Instead the bag is
// "pinned" to an element and scrolls with it like part of the page: it
// stands on the hero photo, hides while you read the steps, then waits in
// the Box 01 section and pops open there.
//   pin → CSS selector;  py → offset from the element's middle, as a
//   fraction of its height (+ is up);  ps → bag height ÷ element height
const HERO_PIN = { pin: ".hero__photo img", x: 0.42, py: 0.02, ps: 0.78 };
const STAGE_PIN = { pin: ".box__stage", x: 0, py: -0.08, ps: 0.62, kx: 0.9 };
const MOBILE_SCENES = {
  hero:  { ...HERO_PIN },
  how1:  { ...HERO_PIN, o: 0 },
  how2:  { o: 0 },
  how3:  { ...STAGE_PIN, o: 0 },
  burst: { ...STAGE_PIN },
  box:   { ...STAGE_PIN },
  out:   { ...STAGE_PIN, o: 0 }
};

/* -------------------------------------------------------------------------
   Renderer, camera, lights
   ------------------------------------------------------------------------- */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
} catch (err) {
  document.documentElement.classList.add("no-webgl");
  throw err;
}
document.documentElement.classList.add("has-webgl");
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping; // keeps the print colors true
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
// a soft studio room for ambient light and reflections. It is assigned to
// each material (not scene.environment) so envMapIntensity is respected.
const pmrem = new THREE.PMREMGenerator(renderer);
const studio = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
camera.position.set(0, 0, 12);

// soft window light from the upper left, a cool bounce from the right
scene.add(new THREE.HemisphereLight(0xfffaf0, 0x8a7a68, 0.6));
const key = new THREE.DirectionalLight(0xfff4e6, 2.2);
key.position.set(-5, 6, 7);
scene.add(key);
const fill = new THREE.DirectionalLight(0xe6eefa, 0.5);
fill.position.set(6, 1, 4);
scene.add(fill);
const rim = new THREE.DirectionalLight(0xffffff, 1.2);
rim.position.set(3, 4, -6);
scene.add(rim);

/* -------------------------------------------------------------------------
   The bag
   ------------------------------------------------------------------------- */
// The label art is 1024 × 1415 px with a thin transparent border (left,
// right, top, bottom in px). The mesh covers only the printed area, so the
// front and back panels meet exactly at their edges and no gap shows when
// the bag is seen from the side.
const ART = { w: 1024, h: 1415, l: 22, r: 22, t: 21, b: 16 };
const BAG_W = 2.2;
const BAG_H = BAG_W * ((ART.h - ART.t - ART.b) / (ART.w - ART.l - ART.r));
const BULGE = 0.42;

function pouchGeometry() {
  const g = new THREE.PlaneGeometry(BAG_W, BAG_H, 56, 72);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  const shade = [];
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    uv.setXY(
      i,
      (ART.l + u * (ART.w - ART.l - ART.r)) / ART.w,
      (ART.b + v * (ART.h - ART.t - ART.b)) / ART.h
    );
    const across = Math.pow(Math.max(0, 1 - Math.pow(2 * u - 1, 2)), 0.65);
    // flat heat seal across the top 7%, rounded bottom
    const seal = v > 0.93 ? 0 : v > 0.82 ? (0.93 - v) / 0.11 : 1;
    const bottom = 1 - Math.pow(Math.abs(2 * v - 1), 10);
    const z = BULGE * across * smooth(seal) * bottom;
    pos.setZ(i, z);
    // the sides pull in a little where the bag is fullest
    pos.setX(i, pos.getX(i) * (1 - 0.05 * (z / BULGE)));
    // slightly darker where the bag pinches flat, like soft ambient shadow
    const k = 0.8 + 0.2 * Math.sqrt(z / BULGE);
    shade.push(k, k, k);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(shade, 3));
  g.computeVertexNormals();
  return g;
}
const smooth = (t) => t * t * (3 - 2 * t);

const loader = new THREE.TextureLoader();
function tex(url) {
  const t = loader.load(url, () => requestRender());
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}

const crinkles = loader.load("assets/img/bag-normal.webp", () => requestRender());
// R = clearcoat (only the sticker), G = roughness (matte kraft, glossy sticker)
const finish = loader.load("assets/img/bag-front-rc.webp", () => requestRender());
const bagMat = (map, glossMap) =>
  new THREE.MeshPhysicalMaterial({
    map,
    normalMap: crinkles,
    normalScale: new THREE.Vector2(1.5, 1.5),
    vertexColors: true,
    alphaTest: 0.5,
    roughness: glossMap ? 1 : 0.88,
    roughnessMap: glossMap || null,
    metalness: 0,
    clearcoat: glossMap ? 1 : 0,
    clearcoatMap: glossMap || null,
    clearcoatRoughness: 0.28,
    envMap: studio,
    envMapIntensity: 0.35
  });

const bag = new THREE.Group();
const pivot = new THREE.Group(); // pivot lets the bag tilt from its center
const front = new THREE.Mesh(pouchGeometry(), bagMat(tex("assets/img/bag-front.webp"), finish));
const back = new THREE.Mesh(pouchGeometry(), bagMat(tex("assets/img/bag-back.webp")));
back.rotation.y = Math.PI;
pivot.add(front, back);
bag.add(pivot);
scene.add(bag);

// soft contact shadow that sits under the bag
function shadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(60,32,12,0.55)");
  grd.addColorStop(0.5, "rgba(60,32,12,0.2)");
  grd.addColorStop(1, "rgba(60,32,12,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
const shadow = new THREE.Mesh(
  new THREE.PlaneGeometry(1, 1),
  new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false })
);
shadow.rotation.x = -Math.PI / 2.15;
shadow.renderOrder = -1;
scene.add(shadow);

/* -------------------------------------------------------------------------
   Popcorn kernels
   ------------------------------------------------------------------------- */
function kernelGeometry(seed) {
  const g = new THREE.IcosahedronGeometry(1, 4);
  const pos = g.attributes.position;
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const lumps = Array.from({ length: 11 }, () =>
    new THREE.Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1).normalize()
  );
  const v = new THREE.Vector3();
  const colors = [];
  const caramel = new THREE.Color(0xa8551a);
  const light = new THREE.Color(0xe2a153);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    // a small core with many round "puffs" pushing out of it
    let r = 0.55;
    for (const l of lumps) r = Math.max(r, 0.55 + 0.5 * Math.pow(Math.max(0, v.dot(l)), 2.2));
    r += (rand() - 0.5) * 0.03;
    pos.setXYZ(i, v.x * r, v.y * r, v.z * r);
    const c = caramel.clone().lerp(light, Math.min(1, Math.max(0, (r - 0.62) * 2.2)));
    colors.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

const KERNELS_PER_MESH = reduceMotion ? 18 : 34;
const kernelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, envMap: studio, envMapIntensity: 0.45 });
const kernelMeshes = [11, 23, 47].map((seed) => {
  const m = new THREE.InstancedMesh(kernelGeometry(seed), kernelMat, KERNELS_PER_MESH);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.frustumCulled = false;
  scene.add(m);
  return m;
});

// each kernel gets a flight direction, distance, size and spin
const kernels = [];
{
  let s = 99;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  kernelMeshes.forEach((mesh) => {
    for (let i = 0; i < KERNELS_PER_MESH; i++) {
      const a = rand() * TAU;
      const up = 0.3 + rand() * 0.6;
      kernels.push({
        mesh,
        i,
        dir: new THREE.Vector3(Math.cos(a) * (0.9 + rand()), up + rand() * 0.5, Math.sin(a) * 0.7 + 0.35).normalize(),
        dist: 0.7 + Math.pow(rand(), 0.9) * 1.8,
        size: 0.05 + rand() * 0.04,
        rot: new THREE.Euler(rand() * TAU, rand() * TAU, rand() * TAU),
        spin: (rand() - 0.5) * 6,
        delay: rand() * 0.35,
        wobble: rand() * TAU
      });
    }
  });
}

/* -------------------------------------------------------------------------
   Scroll → keyframe blending
   ------------------------------------------------------------------------- */
let anchors = [];
function measure() {
  anchors = [...document.querySelectorAll("[data-scene]")]
    .map((el) => {
      const r = el.getBoundingClientRect();
      const top = r.top + window.scrollY;
      // "enter": the pose is reached when the section's top edge is at the
      // middle of the screen; otherwise when its middle is.
      const center = el.dataset.anchor === "enter" ? top : top + r.height / 2;
      const name = el.dataset.scene;
      const state = SCENES[name] && (isMobile ? { ...SCENES[name], ...MOBILE_SCENES[name] } : SCENES[name]);
      const pinEl = state && state.pin && document.querySelector(state.pin);
      const pr = pinEl && pinEl.getBoundingClientRect();
      const pin = pr ? { top: pr.top + window.scrollY, h: pr.height } : null;
      return { center, state, pin };
    })
    .filter((a) => a.state)
    .sort((a, b) => a.center - b.center);
}

const KEYS = ["x", "y", "s", "rx", "ry", "rz", "burst", "o", "kx", "sh"];
const target = { ...SCENES.hero };
const current = { ...SCENES.hero };
let pinned = false; // true while the bag rides along with an element

// a pinned pose takes its height and size from where its element is now
function pose({ state, pin }) {
  if (!pin) return state;
  const y = pin.top + pin.h * (0.5 - (state.py || 0)) - window.scrollY;
  return { ...state, y: 1 - (2 * y) / window.innerHeight, s: (state.ps * pin.h) / window.innerHeight };
}

function updateTarget() {
  if (!anchors.length) return;
  const mid = window.scrollY + window.innerHeight / 2;
  let a = anchors[0];
  let b = anchors[0];
  for (let i = 0; i < anchors.length - 1; i++) {
    if (mid >= anchors[i].center) {
      a = anchors[i];
      b = anchors[i + 1];
    }
  }
  if (mid >= anchors[anchors.length - 1].center) a = b = anchors[anchors.length - 1];
  const span = b.center - a.center || 1;
  const t = smooth(Math.min(1, Math.max(0, (mid - a.center) / span)));
  const from = pose(a);
  const to = pose(b);
  pinned = Boolean(a.pin && b.pin);
  KEYS.forEach((k) => {
    let tk = t;
    // the bag only pops once it has turned back to the front
    if (k === "burst" && to.burst > from.burst) tk = Math.pow(t, 2.2);
    // when it leaves, it is gone before the next heading reaches it
    if (k === "o" && to.o < from.o) tk = Math.min(1, t * 2);
    target[k] = from[k] + (to[k] - from[k]) * tk;
  });
}

/* -------------------------------------------------------------------------
   Sizing
   ------------------------------------------------------------------------- */
let viewH = 1;
let viewW = 1;
let isMobile = false;
function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  isMobile = w < 900;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  viewH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
  viewW = viewH * camera.aspect;
  measure();
  updateTarget();
  requestRender();
}

/* -------------------------------------------------------------------------
   Pointer parallax
   ------------------------------------------------------------------------- */
const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
window.addEventListener(
  "pointermove",
  (e) => {
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
    requestRender();
  },
  { passive: true }
);

/* -------------------------------------------------------------------------
   Frame
   ------------------------------------------------------------------------- */
const dummy = new THREE.Object3D();
const origin = new THREE.Vector3();
const startTime = performance.now();
let running = false;

function frame() {
  running = false;
  const t = (performance.now() - startTime) / 1000;
  const ease = reduceMotion ? 1 : 0.085;

  let moving = false;
  KEYS.forEach((k) => {
    const d = target[k] - current[k];
    if (Math.abs(d) > 0.0005) moving = true;
    let step = ease;
    // a pinned bag moves with the page, with no lag
    if (pinned && (k === "y" || k === "s")) step = 1;
    // opacity catches up faster than the pose, so a fast scroll past the
    // box doesn't leave a faded bag over the next section
    else if (k === "o") step = Math.max(ease, 0.2);
    current[k] += d * step;
  });
  pointer.x += (pointer.tx - pointer.x) * 0.06;
  pointer.y += (pointer.ty - pointer.y) * 0.06;

  const scale = (current.s * viewH) / BAG_H;
  const idle = reduceMotion ? 0 : 1;

  bag.position.set(
    current.x * (viewW / 2),
    current.y * (viewH / 2) + Math.sin(t * 1.1) * 0.06 * idle,
    0
  );
  bag.scale.setScalar(scale);
  bag.rotation.set(
    current.rx + pointer.y * 0.12 * idle,
    current.ry + pointer.x * 0.22 * idle + Math.sin(t * 0.6) * 0.05 * idle,
    current.rz + Math.sin(t * 0.8) * 0.02 * idle
  );
  canvas.style.opacity = current.o.toFixed(3);

  // shadow follows the bag; it fades as the bag pops open or flies away
  const hover = 0.12 + Math.sin(t * 1.1) * 0.06 * idle;
  shadow.position.set(bag.position.x, bag.position.y - (BAG_H / 2) * scale - hover - 0.15, -0.4);
  shadow.scale.set(BAG_W * scale * 1.5, BAG_W * scale * 0.9, 1);
  shadow.material.opacity = current.sh * (1 - Math.abs(Math.sin(current.rz)) * 0.8);

  // kernels fly from the top of the bag
  bag.updateMatrixWorld();
  origin.set(0, BAG_H * 0.42, 0.1).applyMatrix4(bag.matrixWorld);
  const burst = current.burst;
  for (const k of kernels) {
    const local = Math.max(0, Math.min(1.8, (burst - k.delay) / (1 - k.delay)));
    if (local <= 0) {
      dummy.scale.setScalar(0);
    } else {
      const p = Math.min(1, local);
      const e = 1 - Math.pow(1 - p, 3);
      const drift = Math.max(0, local - 1);
      const d = k.dist * scale * 1.15 * (e + drift * 0.8);
      dummy.position.copy(origin).addScaledVector(k.dir, d);
      if (k.dir.x > 0) dummy.position.x -= k.dir.x * d * (1 - current.kx);
      dummy.position.y += Math.sin(t * 0.9 + k.wobble) * 0.05 * idle - drift * 0.6;
      dummy.rotation.set(k.rot.x + k.spin * p + t * 0.2 * idle, k.rot.y + k.spin * p, k.rot.z);
      dummy.scale.setScalar(k.size * scale * Math.min(1, p * 3) * 1.25);
    }
    dummy.updateMatrix();
    k.mesh.setMatrixAt(k.i, dummy.matrix);
  }
  kernelMeshes.forEach((m) => (m.instanceMatrix.needsUpdate = true));

  renderer.render(scene, camera);

  // keep animating while anything is still settling (or idling on screen)
  const visible = current.o > 0.01;
  if ((moving || (visible && !reduceMotion)) && !document.hidden) requestRender();
}

function requestRender() {
  if (running) return;
  running = true;
  requestAnimationFrame(frame);
}

window.addEventListener(
  "scroll",
  () => {
    updateTarget();
    requestRender();
  },
  { passive: true }
);
window.addEventListener("resize", resize);
document.addEventListener("visibilitychange", () => !document.hidden && requestRender());
// fonts and images change section heights, so re-measure when they load
window.addEventListener("load", () => {
  measure();
  updateTarget();
  requestRender();
});
if (document.fonts) document.fonts.ready.then(measure);
new ResizeObserver(() => measure()).observe(document.body);

resize();
Object.assign(current, target);
requestRender();
