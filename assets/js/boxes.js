/* ==========================================================================
   Marlowby: City boxes page
   1. Filter the boxes by region or by a word (city, maker, food)
   2. Open a box's packing list in a dialog. Links such as boxes.html#seattle
      (from the map, the site search or other pages) open it too.
   3. Route map and cards highlight each other
   The cards and packing lists are plain HTML written by tools/build.py, so
   the page still reads well if this script does not run.
   ========================================================================== */
import { linkRoute } from "./route.js";

const finder = document.querySelector("[data-finder]");
const cards = [...document.querySelectorAll(".city-card")];
const count = document.querySelector("[data-count]");
const empty = document.querySelector("[data-empty]");

/* 1. Filter ---------------------------------------------------------------- */
function applyFilter() {
  const region = finder.elements.region.value;
  const words = finder.elements.q.value.toLowerCase().split(/\s+/).filter(Boolean);
  let shown = 0;
  for (const card of cards) {
    const match =
      (!region || card.dataset.region === region) && words.every((w) => card.dataset.words.includes(w));
    card.hidden = !match;
    if (match) shown += 1;
  }
  count.textContent =
    shown === cards.length
      ? `Showing all ${cards.length} boxes.`
      : `Showing ${shown} of ${cards.length} boxes.`;
  empty.hidden = shown > 0;
}

finder.addEventListener("input", applyFilter);
// results update as you type; the Search button is there for people who
// expect one, and pressing it (or Enter) just applies the filter again
finder.addEventListener("submit", (e) => {
  e.preventDefault();
  applyFilter();
});
document.querySelector("[data-reset]").addEventListener("click", () => {
  finder.reset();
  applyFilter();
  finder.elements.q.focus();
});

/* 2. Packing list dialogs -------------------------------------------------- */
let opener = null;

function openSheet(id, from) {
  const sheet = document.getElementById(`sheet-${id}`);
  if (!sheet) return false;
  document.querySelectorAll("dialog.sheet[open]").forEach((d) => d.close());
  opener = from || document.querySelector(`[data-open="${id}"]`);
  sheet.showModal();
  sheet.scrollTop = 0;
  if (location.hash !== `#${id}`) history.replaceState(null, "", `#${id}`);
  return true;
}

document.addEventListener("click", (e) => {
  const link = e.target.closest("[data-open], .route-map__pin");
  if (!link) return;
  const id = link.dataset.open || link.dataset.city;
  if (openSheet(id, link)) e.preventDefault();
});

for (const sheet of document.querySelectorAll("dialog.sheet")) {
  sheet.querySelector("[data-close]").addEventListener("click", () => sheet.close());
  // a click on the dimmed backdrop closes the dialog
  sheet.addEventListener("click", (e) => {
    if (e.target !== sheet) return;
    const r = sheet.getBoundingClientRect();
    const outside = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    if (outside) sheet.close();
  });
  sheet.addEventListener("close", () => {
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    opener?.focus();
    opener = null;
  });
}

function openFromHash() {
  const id = decodeURIComponent(location.hash.slice(1));
  if (id) openSheet(id);
}
window.addEventListener("hashchange", openFromHash);
openFromHash();

/* 3. Map and cards --------------------------------------------------------- */
linkRoute(document.querySelector(".route-map"), document.querySelector("[data-cities]"));
