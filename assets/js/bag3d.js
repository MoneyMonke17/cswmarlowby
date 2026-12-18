/* ==========================================================================
   Marlowby: 3D popcorn bag (home page)
   A Three.js scene drawn on one fixed canvas over the page. The bag stands
   on the boardwalk in the hero, comes forward as night falls and turns all
   the way round. It shows its front, its side and its back while the
   steps of How Marlowby works go by. In Box 01 it waits in front of the
   words "Ocean City", then the strip at the top tears off at the
   "TEAR HERE" notches, the bag opens and the caramel corn pops out. The
   popcorn hangs in the air beside the packing list and floats away before
   the cities. At the end of the page the bag comes back, closed, in front
   of the wordmark.

   How the motion stays smooth
   - A timeline lists poses ("keyframes") and the place on the page where
     each one is reached. Every chapter keeps an empty "spot" where the bag
     stands, so its place and size follow the layout at every screen size.
   - Between keyframes every value follows a monotone cubic curve (PCHIP,
     from Fritsch and Carlson, 1980; cited on the Works Cited page).
     The bag keeps moving through a keyframe instead of stopping at it, and
     no value overshoots (opacity always stays between 0 and 1).
   - The scroll position that drives the timeline follows the real one
     through a critically damped spring timed in seconds, not frames (from
     Lowe, Game Programming Gems 4, 2004; also cited). The motion has
     weight, and it looks the same on 60 Hz and 120 Hz screens.
   - Scrolling decides how much of the popcorn has popped. Each kernel then
     flies its own timed arc, so the popping stays lively at any speed.
   - If frames start taking too long, the canvas drops to a lower
     resolution, and it stops drawing when nothing on it is moving.
   - With "reduce motion" turned on there is no turning or flying: in each
     chapter the bag is a still picture that scrolls with the page, and it
     fades from one pose to the next between chapters.

   How the bag is built
   - The pouch is two curved panels (front and back) that meet at their
     edges. Each panel is split into a body and the strip above the
     notches. Both use our own label art for the fictional Wexley's Kettle
     Corn, printed onto a generated kraft-paper texture.
   - A generated normal map adds paper tooth, creases, the zipper and the
     crimped seals; a second map makes only the Marlowby sticker glossy.
   - Each kernel is a sphere pushed out into round puffs in random
     directions, colored darker where caramel pools in the creases and
     given a clear coat so it shines like a glaze.
   ========================================================================== */
import * as THREE from "../../vendor/three/three.min.js";

const canvas = document.getElementById("bag-canvas");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

const TAU = Math.PI * 2;
const PI = Math.PI;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
// seeded random numbers, so the popcorn looks the same on every visit
function seeded(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/* -------------------------------------------------------------------------
   1. Timelines
   One for wide screens and one for phones (they differ only around the
   packing list), and a list of still poses for reduced motion. A keyframe
   lists only what changes; the rest carries over from the one before it.

   at      → a scroll position in px, or [selector, a, b]: reached when the
             point a of the element (0 top … 1 bottom) is at b of the
             window's height (0 top … 1 bottom). For a pinned chapter,
             [pin, q, q] is the moment it is q of the way through.
   fit     → an empty "spot" in the layout: the bag stands in its middle,
             fs of its height tall. A spot on a pinned stage is measured
             where it stands while the stage is pinned.
   x, y, s → or the place and size directly: x and y as a fraction of half
             the window (−1 … 1, + is up), s = bag height ÷ window height.
             Any of them given beside fit wins over it.
   rx, ry, rz → turn, in radians
   tear    → 0 sealed … 1 the top strip is torn off and gone
   open    → 0 flat … 1 the mouth of the bag is open
   pop     → share of the popcorn that has popped out (0 … 1)
   drift   → 0 popcorn hanging in place … 1 floated away
   fence   → 0 … 1: how strictly the popcorn keeps clear of the packing list
   o       → opacity;  sh → the shadow under the bag
   pin     → (still poses) the spot the bag stands in; it scrolls with it
   ------------------------------------------------------------------------- */
const HERO = ".hero__pin";
const TURN = ".chapter--turn .chapter__pin";
const STEPS = ".chapter--steps .chapter__pin";
const BOX = ".chapter--box .chapter__pin";
const through = (pin, q) => [pin, q, q];

const START = { rx: 0.04, ry: -0.42, rz: 0.04, tear: 0, open: 0, pop: 0, drift: 0, fence: 0, o: 1, sh: 0.8 };

function motionTimeline(phone) {
  return [
    // 1. On the boardwalk at dusk, in front of the wordmark
    { at: 0, fit: ".hero__spot", fs: 0.92, ...START },
    // night falls and it comes forward to the middle of the screen …
    { at: through(HERO, 1), fit: ".turn__spot", fs: 0.84, rx: 0.02, ry: 0, rz: -0.02, sh: 0 },
    // … and turns all the way round while the next chapter comes up
    { at: through(TURN, 0), fit: ".turn__spot", fs: 0.92, rx: 0.05, ry: TAU, rz: 0.01 },
    // 2. "It isn't just popcorn": front on, nearly still, for the words
    { at: through(TURN, 1), ry: TAU + 0.28, rz: -0.02 },
    // 3. How it works: the front, the side, then the back ("turn the bag over")
    { at: through(STEPS, 0.17), fit: ".steps__spot", fs: 0.9, rx: 0.02, ry: TAU + 0.36, rz: 0.03 },
    { at: through(STEPS, 0.5), rx: 0.08, ry: TAU + 1.35, rz: 0.1 },
    { at: through(STEPS, 0.83), rx: 0, ry: TAU + PI - 0.2, rz: 0.02 },
    // 4. Box 01: it comes round to the front in the middle and waits …
    { at: through(BOX, 0), fit: ".box__spot", fs: 0.84, rx: 0.05, ry: 2 * TAU - 0.06, rz: -0.01 },
    { at: through(BOX, 0.12), ry: 2 * TAU - 0.03 },
    // … then the strip tears off, the bag opens and the popcorn pops out
    { at: through(BOX, 0.3), ry: 2 * TAU, tear: 1 },
    { at: through(BOX, 0.42), rx: 0.18, open: 1 },
    { at: through(BOX, 0.68), ry: 2 * TAU + 0.07, pop: 1 },
    { at: through(BOX, 0.95), ry: 2 * TAU + 0.15, rz: 0.02 },
    // The popcorn hangs in the air beside the packing list (wide screens),
    // then it all rises and floats away before the cities.
    ...(phone
      ? [{ at: [".box-list", 0, 0.4], y: 0.8, rx: 0.1, ry: 2 * TAU + 0.45, drift: 1, o: 0 }]
      : [
          { at: [".box-list__body", 0.25, 0.5], fit: ".box-list__spot", y: -0.08, s: 0.46, ry: 2 * TAU + 0.3, rz: -0.02, fence: 1 },
          { at: [".box-list__body", 0.85, 0.5], ry: 2 * TAU + 0.45, rz: 0.01 },
          { at: ["#cities", 0, 0.62], y: 0.62, rx: 0.1, ry: 2 * TAU + 0.7, rz: 0.06, drift: 1, o: 0 }
        ]),
    // 6. The close: out of sight, the bag is put back together …
    { at: [".closing", 0, 1.05], x: 0, y: -1.3, s: 0.5, rx: 0.04, ry: -1.5, rz: 0.04, tear: 0, open: 0, pop: 0, drift: 0, fence: 0, o: 0 },
    // … and it rises into place in front of the wordmark
    { at: [".closing", 0, 0.1], fit: ".closing__spot", fs: 0.9, ry: -0.42, o: 1 },
    { at: [".site-footer", 1, 1], fit: ".closing__spot", fs: 0.9, ry: -0.2 }
  ];
}

// Reduced motion: one still pose per chapter
const STILLS = [
  { at: [".hero__spot", 0.5, 0.5], pin: ".hero__spot", fs: 0.92, ...START },
  { at: [".turn__spot", 0.5, 0.5], pin: ".turn__spot", fs: 0.92, rx: 0.05, ry: 0.08, rz: -0.02, sh: 0 },
  { at: [".steps__spot", 0.5, 0.5], pin: ".steps__spot", fs: 0.9, rx: 0, ry: PI - 0.2, rz: 0.02 },
  { at: [".box__spot", 0.5, 0.5], pin: ".box__spot", fs: 0.84, rx: 0.18, ry: 0.05, rz: 0, tear: 1, open: 1, pop: 1 },
  { at: [".box-list__body", 0.5, 0.5], pin: ".box-list__spot", fs: 0.8, ry: 0.3, fence: 1 },
  { at: [".closing__spot", 0.5, 0.5], pin: ".closing__spot", fs: 0.9, ...START, sh: 0 }
];

const KEYS = ["rx", "ry", "rz", "tear", "open", "pop", "drift", "fence", "o", "sh"];

/* -------------------------------------------------------------------------
   2. Renderer, camera and lights
   ------------------------------------------------------------------------- */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
} catch (err) {
  document.documentElement.classList.add("no-webgl");
  throw err;
}
document.documentElement.classList.add("has-webgl");
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping; // keeps the print colors true
canvas.style.opacity = "0"; // until the textures are in

const scene = new THREE.Scene();
// a soft studio room for ambient light and reflections. It is given to each
// material (not scene.environment) so envMapIntensity is respected.
const pmrem = new THREE.PMREMGenerator(renderer);
const studio = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
camera.position.set(0, 0, 12);

// soft window light from the upper left, a cool bounce from the right
scene.add(new THREE.HemisphereLight(0xfffaf0, 0x8a7a68, 0.6));
const key = new THREE.DirectionalLight(0xfff4e6, 2.2);
key.position.set(-5, 6, 7);
const fill = new THREE.DirectionalLight(0xe6eefa, 0.5);
fill.position.set(6, 1, 4);
const rim = new THREE.DirectionalLight(0xffffff, 1.2);
rim.position.set(3, 4, -6);
scene.add(key, fill, rim);

/* -------------------------------------------------------------------------
   3. The bag
   ------------------------------------------------------------------------- */
// The label art is 1024 × 1415 px with a thin transparent border (left,
// right, top, bottom in px). The panels cover only the printed area, so the
// front and back meet exactly at their edges.
const ART = { w: 1024, h: 1415, l: 22, r: 22, t: 21, b: 16 };
const TEAR_AT = 98; // the "TEAR HERE" notches, in px from the top of the art
const BAG_W = 2.2;
const BAG_H = BAG_W * ((ART.h - ART.t - ART.b) / (ART.w - ART.l - ART.r));
// heights on the bag run from v = 0 (bottom) to v = 1 (top)
const V_TEAR = (ART.h - ART.b - TEAR_AT) / (ART.h - ART.t - ART.b);
const RIM_Y = (V_TEAR - 0.5) * BAG_H; // height of the torn edge, in bag units
const BULGE = 0.42; // how far each panel bows out when the bag is full
const MOUTH = 0.36; // how far each panel stands off the middle at an open top
const COLS = 64;

// The torn edge is a little ragged, and meets the notch at each side.
const tearEdge = (() => {
  const rand = seeded(5);
  const raw = Array.from({ length: COLS + 1 }, () => rand() * 2 - 1);
  return raw.map((r, i) =>
    i === 0 || i === COLS ? V_TEAR : V_TEAR + 0.005 * (0.5 * r + 0.25 * (raw[i - 1] + raw[i + 1]))
  );
})();

// A grid for one panel, between the heights from(i) and to(i) of column i.
// Each vertex remembers its place on the label (u across, v up) so the
// panel can be bent into shape later.
function panelGeometry(rows, from, to) {
  const n = (COLS + 1) * (rows + 1);
  const grid = new Float32Array(n * 2);
  const uv = new Float32Array(n * 2);
  let k = 0;
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= COLS; i++, k++) {
      const u = i / COLS;
      const v = lerp(from(i), to(i), j / rows);
      grid[2 * k] = u;
      grid[2 * k + 1] = v;
      uv[2 * k] = (ART.l + u * (ART.w - ART.l - ART.r)) / ART.w;
      uv[2 * k + 1] = (ART.b + v * (ART.h - ART.t - ART.b)) / ART.h;
    }
  }
  const index = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < COLS; i++) {
      const a = j * (COLS + 1) + i;
      const c = a + COLS + 1;
      index.push(a, a + 1, c, a + 1, c + 1, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(index);
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.8), 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.userData.grid = grid;
  return g;
}

// Bends a body panel into a pillow that flattens into the heat seal at the
// top. As `open` goes to 1 the seal lets go and the top rounds into a mouth.
function shapeBody(g, open) {
  const { grid } = g.userData;
  const pos = g.attributes.position;
  const col = g.attributes.color;
  for (let k = 0; k < pos.count; k++) {
    const u = grid[2 * k];
    const v = grid[2 * k + 1];
    const middle = 1 - (2 * u - 1) ** 2; // 0 at the side seams, 1 in the middle
    const full = BULGE * Math.pow(middle, 0.65) * (v < 0.5 ? 1 - Math.pow(1 - 2 * v, 10) : 1);
    const sealed = full * smooth(clamp((0.93 - v) / 0.11));
    const mouth = lerp(full, MOUTH * Math.sqrt(middle), smooth(clamp((v - 0.7) / (V_TEAR - 0.7))));
    const z = lerp(sealed, mouth, open);
    // the sides pull in a little where the bag is fullest
    pos.setXYZ(k, (u - 0.5) * BAG_W * (1 - 0.05 * (z / BULGE)), (v - 0.5) * BAG_H, z);
    // slightly darker where the paper pinches flat, like soft ambient shadow
    const shade = 0.8 + 0.2 * Math.sqrt(clamp(z / BULGE));
    col.setXYZ(k, shade, shade, shade);
  }
  pos.needsUpdate = true;
  col.needsUpdate = true;
  g.computeVertexNormals();
}

// the strip above the notches is part of the flat heat seal
function shapeStrip(g) {
  const { grid } = g.userData;
  const pos = g.attributes.position;
  for (let k = 0; k < pos.count; k++) {
    pos.setXYZ(k, (grid[2 * k] - 0.5) * BAG_W, (grid[2 * k + 1] - 0.5) * BAG_H, 0);
  }
  g.computeVertexNormals();
}

// Textures. The bag is shown once all of them have loaded.
const manager = new THREE.LoadingManager();
const loader = new THREE.TextureLoader(manager);
const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
function texture(url, isColor = true) {
  const t = loader.load(url);
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = anisotropy;
  return t;
}
const frontArt = texture("assets/img/bag-front.webp");
const backArt = texture("assets/img/bag-back.webp");
const crinkles = texture("assets/img/bag-normal.webp", false);
// R = clearcoat (only the sticker), G = roughness (matte kraft, glossy sticker)
const finish = texture("assets/img/bag-front-rc.webp", false);

const paper = (map, glossMap) =>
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
const frontMat = paper(frontArt, finish);
const backMat = paper(backArt);

// The inside of the bag: a pale paper liner that falls into shadow below
// the opening. Only seen through the open mouth.
function linerTexture() {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 256;
  const g = c.getContext("2d");
  const grd = g.createLinearGradient(0, 0, 0, 256); // top of the bag → bottom
  grd.addColorStop(0, "#e8d9bb");
  grd.addColorStop(0.07, "#dccaa6");
  grd.addColorStop(0.15, "#8c765a");
  grd.addColorStop(0.28, "#3f3328");
  grd.addColorStop(1, "#2b231b");
  g.fillStyle = grd;
  g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const linerMat = new THREE.MeshStandardMaterial({
  map: linerTexture(),
  side: THREE.BackSide,
  roughness: 0.85,
  envMap: studio,
  envMapIntensity: 0.25
});

const frontBody = panelGeometry(80, () => 0, (i) => tearEdge[i]);
// the back panel is turned around, so its columns run the other way
const backBody = panelGeometry(80, () => 0, (i) => tearEdge[COLS - i]);
const frontStrip = panelGeometry(3, (i) => tearEdge[i], () => 1);
const backStrip = panelGeometry(3, (i) => tearEdge[COLS - i], () => 1);
shapeBody(frontBody, 0);
shapeBody(backBody, 0);
shapeStrip(frontStrip);
shapeStrip(backStrip);

function panel(geometry, material, turned) {
  const m = new THREE.Mesh(geometry, material);
  if (turned) m.rotation.y = PI;
  return m;
}
const bag = new THREE.Group();
bag.add(
  panel(frontBody, frontMat),
  panel(frontBody, linerMat),
  panel(backBody, backMat, true),
  panel(backBody, linerMat, true)
);
// The strip hinges at the right-hand notch while it tears from the left.
const HINGE = new THREE.Vector3(BAG_W / 2, RIM_Y, 0);
const strip = new THREE.Group();
const stripPanels = new THREE.Group();
stripPanels.position.copy(HINGE).negate();
stripPanels.add(panel(frontStrip, frontMat), panel(backStrip, backMat, true));
strip.add(stripPanels);
bag.add(strip);
scene.add(bag);

function placeStrip(tear) {
  const peel = smooth(clamp(tear / 0.5)); // the tear runs from left to right
  const fly = smooth(clamp((tear - 0.35) / 0.65)); // then the strip lifts away
  strip.visible = fly < 0.999;
  // up and away off the top right, clear of the text
  strip.position.set(HINGE.x + fly * BAG_W * 1.2, HINGE.y + fly * BAG_H * 0.9, fly * 0.3);
  strip.rotation.set(-0.5 * fly, 1.1 * fly, -0.42 * peel - 0.9 * fly);
}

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
   4. Popcorn
   ------------------------------------------------------------------------- */
// IcosahedronGeometry repeats each corner once per triangle. Joining the
// repeats lets computeVertexNormals() shade the kernel smoothly.
function joinVertices(source) {
  const src = source.attributes.position;
  const ids = new Map();
  const pos = [];
  const index = [];
  for (let i = 0; i < src.count; i++) {
    const keyStr = `${src.getX(i).toFixed(4)},${src.getY(i).toFixed(4)},${src.getZ(i).toFixed(4)}`;
    let id = ids.get(keyStr);
    if (id === undefined) {
      id = pos.length / 3;
      ids.set(keyStr, id);
      pos.push(src.getX(i), src.getY(i), src.getZ(i));
    }
    index.push(id);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  return g;
}

// A popped kernel of caramel corn: a small core with round "puffs" pushing
// out of it in random directions.
function kernelGeometry(seed) {
  const rand = seeded(seed);
  const g = joinVertices(new THREE.IcosahedronGeometry(1, 10));
  const pos = g.attributes.position;
  const puffs = Array.from({ length: 9 + Math.floor(rand() * 5) }, () => ({
    dir: new THREE.Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1).normalize(),
    size: 0.3 + rand() * 0.3,
    sharp: 1.8 + rand() * 2.4
  }));
  const hull = new THREE.Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1).normalize();
  const crease = new THREE.Color(0x6e2e0c);
  const glaze = new THREE.Color(0xa6561a);
  const tip = new THREE.Color(0xdc9a48);
  const puffed = new THREE.Color(0xf0d6a8);
  const husk = new THREE.Color(0x3a2210);
  const v = new THREE.Vector3();
  const c = new THREE.Color();
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    let r = 0.58;
    for (const p of puffs) r = Math.max(r, 0.58 + p.size * Math.pow(Math.max(0, v.dot(p.dir)), p.sharp));
    // fine ripples where the caramel set
    r += 0.014 * Math.sin(13 * v.x + seed) * Math.sin(17 * v.y + 2 * seed) * Math.sin(15 * v.z);
    pos.setXYZ(i, v.x * r, v.y * r * 0.9, v.z * r);
    // caramel pools dark in the creases and runs thin over the puffs
    const t = clamp((r - 0.6) / 0.4);
    c.copy(crease).lerp(glaze, smooth(clamp(t * 2))).lerp(tip, smooth(clamp(t * 2 - 1)));
    // here and there the white popcorn shows through
    if (t > 0.75 && Math.sin(31 * v.x + 7 * seed) * Math.sin(29 * v.z + 3) > 0.55) c.lerp(puffed, 0.35);
    // a flake of brown hull where the kernel split open
    if (v.dot(hull) > 0.94) c.lerp(husk, 0.85);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

const kernelMat = new THREE.MeshPhysicalMaterial({
  vertexColors: true,
  roughness: 0.42,
  metalness: 0,
  clearcoat: 0.85,
  clearcoatRoughness: 0.22,
  envMap: studio,
  envMapIntensity: 0.6
});
const SHAPES = [11, 23, 47, 71, 89].map(kernelGeometry);
const FLYING = reduceMotion ? 10 : 13; // kernels of each shape that pop out
const IN_BAG = 3; // kernels of each shape heaped in the open mouth

function instanced(geometry, count, parent) {
  const m = new THREE.InstancedMesh(geometry, kernelMat, count);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.frustumCulled = false;
  parent.add(m);
  return m;
}
// flying kernels live in the scene; the heap moves with the bag
const flyMeshes = SHAPES.map((g) => instanced(g, FLYING, scene));
const heapMeshes = SHAPES.map((g) => instanced(g, IN_BAG, bag));

const FAN_X = 0.72; // how far the popcorn reaches to each side, in bag heights
const kernels = [];
const heap = [];
{
  const rand = seeded(99);
  const euler = () => new THREE.Euler(rand() * TAU, rand() * TAU, rand() * TAU);
  // Where each kernel hangs in the air, measured from the bag's center in
  // bag heights and not turned with the bag. Most make a fountain that
  // widens as it rises out of the mouth; a few drop down beside the bag.
  // A spot too close to one already taken is tried again, so no two
  // kernels run into each other.
  const rim = RIM_Y / BAG_H;
  const spots = [];
  const spot = () => {
    if (rand() < 0.2) {
      const side = rand() < 0.5 ? -1 : 1;
      return new THREE.Vector3(side * (0.46 + rand() * 0.24), rim - 0.05 - rand() * 0.3, (rand() - 0.5) * 0.4 + 0.1);
    }
    const h = 0.05 + 0.42 * Math.pow(rand(), 0.85);
    const r = rand() * 2 - 1;
    return new THREE.Vector3(Math.sign(r) * Math.pow(Math.abs(r), 1.25) * (0.22 + 1.05 * h), rim + h, (rand() - 0.5) * 0.6 + 0.12);
  };
  flyMeshes.forEach((mesh) => {
    for (let i = 0; i < FLYING; i++) {
      let end = spot();
      for (let tries = 0; tries < 16 && spots.some((o) => o.distanceTo(end) < 0.1); tries++) end = spot();
      spots.push(end);
      kernels.push({
        mesh,
        i,
        start: new THREE.Vector3((rand() - 0.5) * 1.2, RIM_Y - 0.28, (rand() - 0.5) * 0.3),
        end,
        lift: 0.08 + rand() * 0.18, // how high it shoots before settling
        size: 0.068 + rand() * 0.05,
        rot: euler(),
        spin: new THREE.Vector3((rand() - 0.5) * 9, (rand() - 0.5) * 9, (rand() - 0.5) * 5),
        time: 0.85 + rand() * 0.5, // seconds in the air
        phase: rand() * TAU,
        at: 0, // the share of `pop` at which it launches (set below)
        f: 0 // 0 in the bag … 1 in its place in the air
      });
    }
  });
  // launch in a shuffled order, spread evenly over the pop
  const order = kernels.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  order.forEach((ki, n) => (kernels[ki].at = 0.02 + (0.96 * (n + rand() * 0.8)) / kernels.length));

  heapMeshes.forEach((mesh) => {
    for (let i = 0; i < IN_BAG; i++) {
      heap.push({
        mesh,
        i,
        pos: new THREE.Vector3((rand() - 0.5) * 1.25, RIM_Y - 0.12 + rand() * 0.1, (rand() - 0.5) * 0.36),
        rot: euler(),
        size: 0.08 + rand() * 0.035
      });
    }
  });
}

// the bag gives a little wobble each time a kernel pops out of it
const wobble = { a: 0, v: 0 };
function kick(rand) {
  if (reduceMotion) return;
  wobble.v = clamp(wobble.v + (rand > 0.5 ? 0.14 : -0.14), -0.45, 0.45);
}
function stepWobble(dt) {
  // an underdamped spring: about 1.5 swings a second, dying out
  wobble.v += (-90 * wobble.a - 7 * wobble.v) * dt;
  wobble.a += wobble.v * dt;
}

const dummy = new THREE.Object3D();
const from = new THREE.Vector3();
const to = new THREE.Vector3();
const peak = new THREE.Vector3();

// Past the bag's edges the fan is squeezed so the popcorn stays on screen
// and, as `fence` goes to 1, clear of the packing list. Returns the squeeze
// for each side (0 … 1).
function fanSqueeze(unit, fence) {
  const unitPx = (unit / viewW) * canvasW; // one bag height in px
  const bagPx = (bag.position.x / viewW + 0.5) * canvasW;
  const room = (px) => clamp((px / unitPx - 0.06 - 0.4) / (FAN_X - 0.4), 0.1, 1);
  const right = lerp(canvasW - 10, Math.min(canvasW - 10, fenceLeft - 28), clamp(fence));
  return { left: room(bagPx - 10), right: room(right - bagPx) };
}

// Places every kernel for this frame; returns true while any is in the air.
// While the bag is out of sight (`snap`), kernels jump straight to where
// they belong, so none is seen mid-flight when the bag comes back.
function placeKernels(dt, time, pose, scale, idle, snap) {
  let flying = false;
  const unit = BAG_H * scale; // one bag height, in world units
  const squeeze = fanSqueeze(unit, pose.fence);
  bag.updateMatrixWorld();
  for (const k of kernels) {
    const want = pose.pop > k.at ? 1 : 0;
    if (reduceMotion || snap) k.f = want;
    else if (k.f !== want) {
      if (k.f === 0) kick(k.phase / TAU);
      // they go back into the bag a little faster than they come out
      k.f = clamp(k.f + ((want ? 1 : -1.6) * dt) / k.time);
      flying = true;
    }
    if (k.f <= 0) {
      dummy.scale.setScalar(0);
    } else {
      const e = easeOut(k.f);
      // from inside the mouth (carried by the bag) …
      from.copy(k.start).applyMatrix4(bag.matrixWorld);
      // … to its place in the air
      const ax = Math.abs(k.end.x);
      const x = ax > 0.4 ? Math.sign(k.end.x) * (0.4 + (ax - 0.4) * (k.end.x < 0 ? squeeze.left : squeeze.right)) : k.end.x;
      to.set(bag.position.x + x * unit, bag.position.y + k.end.y * unit, k.end.z * unit);
      if (pose.drift > 0) {
        const d = pose.drift * pose.drift;
        to.x += x * unit * 0.25 * d;
        to.y += (0.6 + k.lift) * unit * d;
      }
      // the arc rises steeply out of the bag, then settles
      peak.set(lerp(from.x, to.x, 0.3), Math.max(from.y, to.y) + k.lift * unit, lerp(from.z, to.z, 0.5));
      const u = 1 - e;
      dummy.position.set(
        u * u * from.x + 2 * u * e * peak.x + e * e * to.x,
        u * u * from.y + 2 * u * e * peak.y + e * e * to.y,
        u * u * from.z + 2 * u * e * peak.z + e * e * to.z
      );
      // once in place it bobs and turns slowly
      const hover = smooth(clamp((k.f - 0.75) / 0.25)) * idle;
      dummy.position.y += Math.sin(time * 1.3 + k.phase) * 0.012 * unit * hover;
      dummy.rotation.set(
        k.rot.x + k.spin.x * e + time * 0.3 * hover,
        k.rot.y + k.spin.y * e + pose.drift * 2,
        k.rot.z + k.spin.z * e
      );
      dummy.scale.setScalar(k.size * scale * 1.25);
    }
    dummy.updateMatrix();
    k.mesh.setMatrixAt(k.i, dummy.matrix);
  }
  // the heap in the mouth (in the bag's own units)
  const show = smooth(clamp(pose.open * 1.4 - 0.2));
  for (const h of heap) {
    dummy.position.set(h.pos.x, h.pos.y + 0.04 * show, h.pos.z * pose.open);
    dummy.rotation.copy(h.rot);
    dummy.scale.setScalar(h.size * 1.25 * show);
    dummy.updateMatrix();
    h.mesh.setMatrixAt(h.i, dummy.matrix);
  }
  flyMeshes.forEach((m) => (m.instanceMatrix.needsUpdate = true));
  heapMeshes.forEach((m) => (m.instanceMatrix.needsUpdate = true));
  return flying;
}

/* -------------------------------------------------------------------------
   5. The timeline: measuring and sampling
   ------------------------------------------------------------------------- */
// Scroll position (px) where a keyframe is reached. The window height used
// here (the root's clientHeight) stays put when a phone's toolbar slides
// in and out, so the timeline doesn't shift under the reader.
function anchorAt(at) {
  if (typeof at === "number") return at;
  const [selector, a, b] = at;
  const el = document.querySelector(selector);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return r.top + window.scrollY + a * r.height - b * document.documentElement.clientHeight;
}

// Where an element is in the window: its size, its left edge and top(y),
// its top edge at any scroll position y. An element on a pinned (sticky)
// stage moves with the stage and stays put while the stage is pinned.
function measureBox(selector) {
  const el = document.querySelector(selector);
  if (!el) return null;
  const y0 = window.scrollY;
  const r = el.getBoundingClientRect();
  if (!r.height || !r.width) return null;
  let stage = el;
  while (stage && getComputedStyle(stage).position !== "sticky") stage = stage.parentElement;
  if (!stage) {
    const top = r.top + y0;
    return { w: r.width, h: r.height, left: r.left, top: (y) => top - y, pinnedTop: null };
  }
  const box = stage.getBoundingClientRect();
  const range = stage.parentElement.getBoundingClientRect();
  const offset = r.top - box.top;
  const start = range.top + y0;
  const end = range.bottom + y0 - box.height;
  const stick = parseFloat(getComputedStyle(stage).top) || 0;
  return {
    w: r.width,
    h: r.height,
    left: r.left,
    top: (y) => Math.min(Math.max(start - y, stick), end - y) + offset,
    pinnedTop: stick + offset
  };
}

// The place and size that stand the bag in a spot, fs of its height tall
function fitTo(selector, fs, pos) {
  const box = measureBox(selector);
  if (!box) return null;
  const top = box.pinnedTop ?? box.top(pos);
  return {
    x: ((box.left + box.w / 2) / canvasW) * 2 - 1,
    y: 1 - (2 * (top + box.h / 2)) / canvasH,
    s: (fs * box.h) / canvasH
  };
}

// Slopes for a monotone cubic curve through the points (Fritsch–Carlson).
// Where the curve turns, or at the ends, the slope is 0, so values ease in
// and out instead of overshooting.
function slopes(xs, ys) {
  const n = xs.length;
  const m = new Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    const h0 = xs[i] - xs[i - 1];
    const h1 = xs[i + 1] - xs[i];
    const d0 = (ys[i] - ys[i - 1]) / h0;
    const d1 = (ys[i + 1] - ys[i]) / h1;
    if (d0 * d1 <= 0) continue;
    const w1 = 2 * h1 + h0;
    const w2 = h1 + 2 * h0;
    m[i] = (w1 + w2) / (w1 / d0 + w2 / d1);
  }
  return m;
}

function buildTimeline(frames) {
  // carry each value forward, then measure where each keyframe is reached
  const pinned = frames === STILLS;
  let values = {};
  const list = [];
  const pins = [];
  const pinIds = new Map();
  for (const { at, fit, fs, pin, ...changes } of frames) {
    values = { ...values, ...changes };
    const pos = anchorAt(at);
    if (pos === null) continue;
    // a spot that isn't laid out (hidden at this screen size) leaves the
    // place and size as they were
    const place = fit && fitTo(fit, fs, pos);
    if (place) for (const key of ["x", "y", "s"]) if (!(key in changes)) values[key] = place[key];
    let id = -1;
    if (pin) {
      if (!pinIds.has(pin)) {
        pinIds.set(pin, pins.length);
        pins.push(measureBox(pin));
      }
      id = pinIds.get(pin);
      if (!pins[id]) continue;
      values.fs = fs;
    }
    list.push({ pos, pose: values, pin: id });
  }
  // keep the written order even where the layout squeezes two anchors together
  for (let i = 1; i < list.length; i++) list[i].pos = Math.max(list[i].pos, list[i - 1].pos + 1);
  const props = [...KEYS, ...(pinned ? ["fs"] : ["x", "y", "s"])];
  const xs = list.map((k) => k.pos);
  const ys = {};
  const ms = {};
  for (const p of props) {
    ys[p] = list.map((k) => k.pose[p]);
    ms[p] = slopes(xs, ys[p]);
  }
  // still poses: which neighbouring keyframes look the same apart from opacity
  const same = list.map(
    (k, i) => i < list.length - 1 && k.pin === list[i + 1].pin && props.every((p) => p === "o" || k.pose[p] === list[i + 1].pose[p])
  );
  return { xs, ys, ms, props, same, pins, pinOf: list.map((k) => k.pin), pinned, hold: pinned };
}

// The pose at a scroll position. With reduced motion there are no
// in-between poses: the bag fades out and back in at the halfway point,
// where it also moves to the next chapter's spot.
function sample(tl, pos, out) {
  const { xs, ys, ms, props } = tl;
  const n = xs.length;
  if (pos <= xs[0] || n === 1 || pos >= xs[n - 1]) {
    const i = pos <= xs[0] || n === 1 ? 0 : n - 1;
    for (const p of props) out[p] = ys[p][i];
    out.pin = tl.pinOf[i];
    return out;
  }
  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (xs[mid] <= pos) lo = mid;
    else hi = mid;
  }
  const h = xs[hi] - xs[lo];
  const t = (pos - xs[lo]) / h;
  out.pin = tl.pinOf[t < 0.5 ? lo : hi];
  if (tl.hold) {
    for (const p of props) out[p] = ys[p][t < 0.5 ? lo : hi];
    out.o = lerp(ys.o[lo], ys.o[hi], smooth(t)) * (tl.same[lo] ? 1 : clamp(Math.abs(t - 0.5) / 0.15));
    return out;
  }
  // cubic Hermite curve between the two keyframes
  const t2 = t * t;
  const t3 = t2 * t;
  const a = 2 * t3 - 3 * t2 + 1;
  const b = (t3 - 2 * t2 + t) * h;
  const c = -2 * t3 + 3 * t2;
  const d = (t3 - t2) * h;
  for (const p of props) out[p] = a * ys[p][lo] + b * ms[p][lo] + c * ys[p][hi] + d * ms[p][hi];
  return out;
}

/* -------------------------------------------------------------------------
   6. Springs, sizing and input
   ------------------------------------------------------------------------- */
// A critically damped spring (the "SmoothDamp" used in games): it follows a
// moving target without overshooting, and its speed changes smoothly. The
// smoothing time is in seconds, so frame rate doesn't change the feel.
function spring(value, time) {
  return { value, velocity: 0, time };
}
function follow(sp, target, dt) {
  if (sp.time <= 0) {
    sp.value = target;
    sp.velocity = 0;
    return sp.value;
  }
  const omega = 2 / sp.time;
  const x = omega * dt;
  const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = sp.value - target;
  const temp = (sp.velocity + omega * change) * dt;
  sp.velocity = (sp.velocity - omega * temp) * decay;
  sp.value = target + (change + temp) * decay;
  return sp.value;
}

const scroll = spring(window.scrollY, reduceMotion ? 0 : 0.3);
const pointer = { x: spring(0, 0.6), y: spring(0, 0.6), tx: 0, ty: 0 };
if (finePointer && !reduceMotion) {
  window.addEventListener(
    "pointermove",
    (e) => {
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
      requestRender();
    },
    { passive: true }
  );
}

let timeline = null;
let phone = false;
let viewW = 1; // window size in world units at the bag's depth
let viewH = 1;
let canvasW = 1; // canvas size in px
let canvasH = 1;
let fenceLeft = Infinity; // left edge of the packing list on wide screens, in px
let sizeKey = "";

// Resolution: start sharp, and step down if frames take too long
const MAX_DPR = Math.min(window.devicePixelRatio || 1, 2);
let dpr = MAX_DPR;
let slowFrames = 0;
let quickFrames = 0;
function adaptResolution(dt) {
  if (dt > 0.026) {
    slowFrames++;
    quickFrames = 0;
  } else {
    slowFrames = Math.max(0, slowFrames - 1);
    if (dt < 0.019) quickFrames++;
  }
  if (slowFrames > 40 && dpr > 1) {
    dpr = Math.max(1, dpr - 0.25);
    slowFrames = 0;
    resize();
  } else if (quickFrames > 900 && dpr < MAX_DPR) {
    dpr = Math.min(MAX_DPR, dpr + 0.25);
    quickFrames = 0;
    resize();
  }
}

function measure() {
  phone = window.innerWidth < 900;
  timeline = buildTimeline(reduceMotion ? STILLS : motionTimeline(phone));
  const list = !phone && document.querySelector(".box-list__body");
  fenceLeft = list ? list.getBoundingClientRect().left : Infinity;
  requestRender();
}

function resize() {
  const w = canvas.clientWidth || window.innerWidth;
  const h = canvas.clientHeight || window.innerHeight;
  // a phone's toolbar sliding away fires "resize" without changing the
  // canvas (it is 100lvh tall), so only reallocate when something changed
  const next = `${w}x${h}@${dpr}`;
  if (next !== sizeKey) {
    sizeKey = next;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    viewH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    viewW = viewH * camera.aspect;
    canvasW = w;
    canvasH = h;
  }
  measure();
}

/* -------------------------------------------------------------------------
   7. Each frame
   ------------------------------------------------------------------------- */
const pose = {};
const live = {}; // the pose at the real scroll position (for opacity)
let ready = false;
let running = false;
let last = 0;
let shownOpacity = -1;
let openShape = 0;
// the bag rises into the hero when the page first loads at the top
let intro = reduceMotion || window.scrollY > window.innerHeight * 0.3 ? 1 : 0;
let introStart = -1;

function frame(now) {
  running = false;
  if (!ready || !timeline || !timeline.xs.length) return;
  const dt = last ? Math.min(0.05, Math.max(0.001, (now - last) / 1000)) : 1 / 60;
  last = now;
  const time = now / 1000;
  const idle = reduceMotion ? 0 : 1;
  if (intro < 1) adaptResolution(1 / 60);
  else adaptResolution(dt);

  // smoothed scroll → pose. The spring never trails by more than most of a
  // window, so a jump (a link, the End key) doesn't replay the whole show.
  const realY = window.scrollY;
  const lag = window.innerHeight * 0.75;
  follow(scroll, realY, dt);
  if (Math.abs(scroll.value - realY) > lag) scroll.value = realY + Math.sign(scroll.value - realY) * lag;
  sample(timeline, scroll.value, pose);
  sample(timeline, realY, live);

  // the load-in: a critically damped rise, 1.7 s long
  if (intro < 1) {
    if (introStart < 0) introStart = now;
    intro = clamp((now - introStart) / 1700);
  }
  const settle = intro >= 1 ? 1 : (1 - (1 + 7 * intro) * Math.exp(-7 * intro)) / (1 - 8 * Math.exp(-7));
  const away = 1 - settle;

  // A still pose (reduced motion) stands in its spot and scrolls with it,
  // so it uses the real scroll position.
  let x = pose.x;
  let y = pose.y;
  let size = pose.s;
  if (timeline.pinned) {
    const box = timeline.pins[pose.pin];
    x = ((box.left + box.w / 2) / canvasW) * 2 - 1;
    y = 1 - (2 * (box.top(realY) + box.h / 2)) / canvasH;
    size = (pose.fs * box.h) / canvasH;
  }
  y -= away * 0.4;
  size *= 1 - 0.12 * away;
  const scale = (size * viewH) / BAG_H;

  // opacity: whichever of the smoothed and real poses is fainter, so the bag
  // is gone on time when someone scrolls quickly out of a chapter
  const opacity = clamp(Math.min(pose.o, live.o)) * smooth(clamp(intro * 2.5));
  const shown = opacity > 0.003 && Math.abs(y) < 2.4;

  follow(pointer.x, pointer.tx, dt);
  follow(pointer.y, pointer.ty, dt);
  stepWobble(dt);

  bag.position.set(x * (viewW / 2), y * (viewH / 2) + Math.sin(time * 1.1) * 0.05 * idle, 0);
  bag.scale.setScalar(scale);
  bag.rotation.set(
    pose.rx + pointer.y.value * 0.1 * idle,
    pose.ry - away * 2.2 + pointer.x.value * 0.18 * idle + Math.sin(time * 0.6) * 0.05 * idle,
    pose.rz + away * 0.15 + Math.sin(time * 0.8) * 0.02 * idle + wobble.a
  );

  // the top: torn strip, and the shape of the opening
  placeStrip(clamp(pose.tear));
  const open = clamp(pose.open);
  if (Math.abs(open - openShape) > 0.001) {
    openShape = open;
    shapeBody(frontBody, open);
    shapeBody(backBody, open);
  }

  // the shadow follows the bag and fades when the bag tips over
  const hover = 0.12 + Math.sin(time * 1.1) * 0.05 * idle;
  shadow.position.set(bag.position.x, bag.position.y - (BAG_H / 2) * scale - hover - 0.15, -0.4);
  shadow.scale.set(BAG_W * scale * 1.5, BAG_W * scale * 0.9, 1);
  shadow.material.opacity = clamp(pose.sh) * (1 - Math.abs(Math.sin(pose.rz)) * 0.8);

  const flying = placeKernels(dt, time, pose, scale, idle, !shown);

  const rounded = shown ? Math.round(opacity * 1000) / 1000 : 0;
  if (rounded !== shownOpacity) {
    shownOpacity = rounded;
    canvas.style.opacity = String(rounded);
  }
  if (shown) renderer.render(scene, camera);

  // keep going while anything is still moving, or idling on screen
  const settled =
    intro >= 1 &&
    !flying &&
    Math.abs(scroll.value - realY) < 0.5 &&
    Math.abs(pointer.x.value - pointer.tx) < 0.001 &&
    Math.abs(pointer.y.value - pointer.ty) < 0.001 &&
    Math.abs(wobble.a) < 0.0005 &&
    Math.abs(wobble.v) < 0.002;
  if (!document.hidden && (!settled || (shown && idle))) requestRender();
  else last = 0; // the next frame after a pause starts fresh
}

function requestRender() {
  if (running) return;
  running = true;
  requestAnimationFrame(frame);
}

window.addEventListener("scroll", requestRender, { passive: true });
window.addEventListener("resize", resize);
document.addEventListener("visibilitychange", () => {
  last = 0;
  if (!document.hidden) requestRender();
});
// fonts and images change section heights, so measure again when they load
window.addEventListener("load", measure);
if (document.fonts) document.fonts.ready.then(measure);
new ResizeObserver(() => measure()).observe(document.body);

// Show the bag once its textures are loaded and its shaders are compiled,
// so the load-in doesn't stutter. If something fails, show it anyway.
async function start() {
  if (ready) return;
  try {
    [frontArt, backArt, crinkles, finish].forEach((t) => renderer.initTexture(t));
    if (renderer.extensions.has("KHR_parallel_shader_compile")) await renderer.compileAsync(scene, camera);
    else renderer.compile(scene, camera);
  } catch (err) {
    // drawing the first frame compiles the shaders instead
  }
  ready = true;
  last = 0;
  requestRender();
}
manager.onLoad = start;
setTimeout(start, 6000);

resize();
