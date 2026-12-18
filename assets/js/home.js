/* ==========================================================================
   Marlowby: home page
   1. Chapters: pinned scenes whose words arrive as you scroll
   2. The header takes the color of the ground under it (night or paper)
   3. Twelve cities: the cards move sideways and the route draws itself
   4. Monthly / yearly price switch on the plan cards
   5. The 3D popcorn bag (the still pictures stay if 3D can't run)

   Everything here only adds to a page that already works: without this
   script, or with reduced motion, the chapters are ordinary sections with
   all of their words showing and the cities are a row you scroll sideways.
   ========================================================================== */
import { wirePlanPrices } from "./prices.js";
import { linkRoute } from "./route.js";

const root = document.documentElement;
const motionOK = window.matchMedia("(prefers-reduced-motion: no-preference)");
const wide = window.matchMedia("(min-width: 900px)");
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const docTop = (el) => el.getBoundingClientRect().top + window.scrollY;

/* 1. Chapters ------------------------------------------------------------ */
// A chapter's progress p runs from 0, when its stage reaches the top of the
// window and stops there, to 1, when it starts to move on. Anything marked
// data-at="n" gets the class is-in once p passes n.
const chapters = [...document.querySelectorAll(".hero__pin, .chapter__pin")].map((pin) => ({
  pin,
  section: pin.closest("section"),
  marks: [...pin.querySelectorAll("[data-at]")].map((el) => ({ el, at: Number(el.dataset.at) })),
  steps: [...pin.querySelectorAll(".step")],
  meter: [...pin.querySelectorAll(".steps-panel__meter span")],
  top: 0,
  span: 1
}));

// Each word of a [data-split] line comes in on its own, one after another
for (const line of document.querySelectorAll("[data-split]")) {
  const words = line.textContent.trim().split(/\s+/);
  line.textContent = "";
  words.forEach((word, i) => {
    const w = document.createElement("span");
    w.className = "w";
    w.style.setProperty("--i", i);
    w.textContent = word;
    line.append(w, i < words.length - 1 ? " " : "");
  });
}

function updateChapter(c, y) {
  const p = (y - c.top) / c.span;
  if (c.section.classList.contains("hero")) c.section.style.setProperty("--hero-p", clamp(p).toFixed(4));
  else {
    c.section.style.setProperty("--p", clamp(p).toFixed(4));
    // the words step aside as the stage moves on
    c.section.classList.toggle("is-leaving", p > 1);
  }
  for (const m of c.marks) m.el.classList.toggle("is-in", p > m.at);
  if (c.steps.length) {
    const active = p < 0.34 ? 0 : p < 0.67 ? 1 : 2;
    c.steps.forEach((s, i) => s.classList.toggle("is-active", i === active));
    c.meter.forEach((s, i) => s.classList.toggle("is-on", i <= active));
  }
}

/* 2. The header over night and paper ------------------------------------- */
const header = document.querySelector(".site-header");
const grounds = [...document.querySelectorAll("main > [data-ground]"), document.querySelector(".site-footer")]
  .filter(Boolean)
  .map((el) => ({ el, ground: el.dataset.ground || "dark", top: 0, bottom: 0 }));

function updateHeader(y) {
  const line = y + header.offsetHeight / 2;
  const under = grounds.find((g) => g.top <= line && g.bottom > line);
  const ground = under ? under.ground : "dark";
  if (header.dataset.ground !== ground) header.dataset.ground = ground;
}

/* 3. Twelve cities -------------------------------------------------------- */
const cities = document.querySelector(".cities");
const rail = cities?.querySelector(".rail");
const track = cities?.querySelector(".rail__track");
const cityPin = cities?.querySelector(".cities__pin");
const map = cities?.querySelector(".route-map");
const cards = track ? [...track.children] : [];
const route = { pinned: false, top: 0, span: 1, travel: 0, amount: -1 };

// The travelled part of the route is a solid copy of each dotted leg, drawn
// in from its start as the cards go by.
const trails = [];
const pins = [];
if (map && cards.length) {
  const legs = [...map.querySelectorAll(".route-map__leg")];
  const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
  group.setAttribute("class", "route-map__trails");
  for (const leg of legs) {
    const trail = leg.cloneNode();
    trail.setAttribute("class", "route-map__trail");
    const length = leg.getTotalLength();
    trail.style.strokeDasharray = `${length} ${length}`;
    trail.style.strokeDashoffset = String(length);
    group.append(trail);
    trails.push({ el: trail, length });
  }
  map.querySelector(".route-map__pins").before(group);
  for (const card of cards) pins.push(map.querySelector(`.route-map__pin[data-city="${card.dataset.city}"]`));

  linkRoute(map, rail);
  map.addEventListener("click", (e) => {
    const pin = e.target.closest(".route-map__pin");
    if (pin) window.location.href = `boxes.html#${pin.dataset.city}`;
  });
}

// amount: 0 at the first city … 11 at the last
function drawRoute(amount) {
  if (Math.abs(amount - route.amount) < 0.001) return;
  route.amount = amount;
  trails.forEach((t, i) => (t.el.style.strokeDashoffset = String(t.length * (1 - clamp(amount - i)))));
  const here = Math.round(amount);
  pins.forEach((pin, i) => {
    pin?.classList.toggle("is-reached", i <= amount + 0.02);
    pin?.classList.toggle("is-here", i === here);
  });
}

function railProgress(y) {
  if (route.pinned) return clamp((y - route.top) / route.span);
  const room = rail.scrollWidth - rail.clientWidth;
  return room > 0 ? clamp(rail.scrollLeft / room) : 0;
}

function updateCities(y) {
  if (!cards.length || !route.tracing) return;
  const p = railProgress(y);
  if (route.pinned) track.style.transform = `translate3d(${(-p * route.travel).toFixed(1)}px, 0, 0)`;
  drawRoute(p * (cards.length - 1));
}

function measureCities() {
  if (!cards.length) return;
  route.pinned = motionOK.matches && wide.matches;
  route.tracing = motionOK.matches;
  cities.classList.toggle("is-pinned", route.pinned);
  map?.classList.toggle("is-tracing", route.tracing);
  track.style.transform = "";
  if (route.pinned) {
    route.travel = Math.max(0, track.scrollWidth - rail.clientWidth);
    cityPin.style.height = `${Math.round(root.clientHeight + route.travel * 1.1)}px`;
    route.top = docTop(cityPin);
    route.span = Math.max(1, cityPin.offsetHeight - root.clientHeight);
  } else {
    cityPin.style.height = "";
  }
  if (!route.tracing) {
    // reduced motion: the whole route is drawn from the start
    route.amount = -1;
    trails.forEach((t) => (t.el.style.strokeDashoffset = "0"));
    pins.forEach((pin) => pin?.classList.remove("is-reached", "is-here"));
  }
}

// Tabbing through the cards brings the focused card fully into view. While
// the cards are pinned, that means scrolling the page to the place where the
// track has moved it on screen.
rail?.addEventListener("focusin", (e) => {
  const card = e.target.closest(".rail__card");
  if (!card) return;
  if (!route.pinned) {
    card.scrollIntoView({ block: "nearest", inline: "nearest" });
    return;
  }
  requestAnimationFrame(() => {
    const x = card.getBoundingClientRect().left - track.getBoundingClientRect().left;
    const p = clamp((x - card.offsetWidth * 0.5) / route.travel);
    window.scrollTo({ top: Math.round(route.top + p * route.span), behavior: "instant" });
  });
});
rail?.addEventListener("scroll", () => requestUpdate(), { passive: true });

/* Measuring and the frame loop -------------------------------------------- */
function measure() {
  root.classList.toggle("chapters-on", motionOK.matches);
  measureCities();
  const vh = root.clientHeight;
  for (const c of chapters) {
    c.top = docTop(c.pin);
    c.span = Math.max(1, c.pin.offsetHeight - vh);
  }
  for (const g of grounds) {
    g.top = docTop(g.el);
    g.bottom = g.top + g.el.offsetHeight;
  }
  requestUpdate();
}

let queued = false;
function update() {
  queued = false;
  const y = window.scrollY;
  if (header) updateHeader(y);
  if (motionOK.matches) for (const c of chapters) updateChapter(c, y);
  updateCities(y);
}
function requestUpdate() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(update);
}

measure();
update();
window.addEventListener("scroll", requestUpdate, { passive: true });
window.addEventListener("resize", measure);
window.addEventListener("load", measure);
motionOK.addEventListener("change", measure);
wide.addEventListener("change", measure);
if (document.fonts) document.fonts.ready.then(measure);
// images and fonts change heights after the first measure
let resizeTimer = 0;
new ResizeObserver(() => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(measure, 100);
}).observe(document.body);

/* 4. Prices ---------------------------------------------------------------- */
wirePlanPrices(document);

/* 5. The 3D bag is optional: if WebGL or the module fails, the still
      pictures in each chapter stay visible. */
import("./bag3d.js").catch(() => root.classList.add("no-webgl"));
