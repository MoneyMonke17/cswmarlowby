/* ==========================================================================
   Marlowby — City Boxes page
   Live search + region filter over every box, and a detail dialog that
   opens from the card or from a link like boxes.html#seattle.
   ========================================================================== */
import { CITIES } from "./data.js";
import { photoOrMap } from "./art.js";
import { PHOTOS } from "./photos.js";
import { observeReveals } from "./site.js";

const grid = document.querySelector("[data-box-grid]");
const input = document.getElementById("box-search");
const chips = document.querySelector("[data-regions]");
const count = document.querySelector("[data-count]");
const dialog = document.querySelector(".city-dialog");
const dialogBody = document.querySelector("[data-dialog-body]");

const regions = ["All", ...new Set(CITIES.map((c) => c.region))];
let region = "All";

chips.innerHTML = regions
  .map((r) => `<button class="chip" type="button" aria-pressed="${r === region}" data-region="${r}">${r}</button>`)
  .join("");

function card(c) {
  return `<button class="city-card reveal" type="button" data-id="${c.id}" id="${c.id}" style="--c1:${c.colors[0]};--c2:${c.colors[1]}" aria-haspopup="dialog">
    <span class="city-card__art">
      ${photoOrMap(PHOTOS[c.id], c.id, { credit: false })}
      <span class="city-card__no">Box ${c.no} · ${c.month}</span>
      <span class="city-card__big" aria-hidden="true">${c.short}</span>
    </span>
    <span class="city-card__body">
      <span class="city-card__title">${c.city}, ${c.state}</span>
      <span class="city-card__theme">${c.theme}</span>
      <span class="city-card__meta">${c.tags.map((t) => `<span class="tag">${t}</span>`).join("")}</span>
    </span>
  </button>`;
}

function matches(c, q) {
  if (region !== "All" && c.region !== region) return false;
  if (!q) return true;
  const hay = [c.city, c.state, c.region, c.month, c.theme, ...c.tags, ...c.items.flatMap((i) => [i.what, i.who])]
    .join(" ")
    .toLowerCase();
  return q.split(/\s+/).every((t) => hay.includes(t));
}

function render() {
  const q = input.value.trim().toLowerCase();
  const list = CITIES.filter((c) => matches(c, q));
  grid.innerHTML = list.length
    ? list.map(card).join("")
    : `<p class="empty">No boxes match “${input.value.replace(/</g, "&lt;")}”. Try “coffee”, “Texas” or “sweet”.</p>`;
  count.textContent = `${list.length} of ${CITIES.length} boxes`;
  observeReveals(grid);
}

input.addEventListener("input", render);
chips.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-region]");
  if (!btn) return;
  region = btn.dataset.region;
  chips.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", c === btn));
  render();
});

/* detail dialog -------------------------------------------------------- */
let lastFocus = null;
function openCity(id) {
  const c = CITIES.find((x) => x.id === id);
  if (!c) return;
  lastFocus = document.activeElement;
  dialogBody.innerHTML = `
    <div class="city-dialog__art city-card__art" style="--c1:${c.colors[0]};--c2:${c.colors[1]}">
      ${photoOrMap(PHOTOS[c.id], c.id)}
      <span class="city-card__no">Box ${c.no} · ${c.month} 2027</span>
      <span class="city-card__big" aria-hidden="true">${c.short}</span>
    </div>
    <div class="city-dialog__body">
      <p class="eyebrow eyebrow--accent">${c.region} · ${c.theme}</p>
      <h2 id="dialog-title" class="title-serif" style="font-size:var(--step-3)">${c.city}, ${c.state}</h2>
      <p style="color:var(--fg-dim);margin:0">${c.blurb}</p>
      <h3 class="mono caps" style="font-size:.75rem;color:var(--muted)">What’s inside</h3>
      <ol class="items">
        ${c.items
          .map(
            (it, i) =>
              `<li><span class="n">0${i + 1}</span><span class="what">${it.what}</span><span class="who">${it.who}</span></li>`
          )
          .join("")}
      </ol>
      <div style="display:flex;gap:.75rem;flex-wrap:wrap;margin-top:.5rem">
        <a class="btn btn--orange" href="subscribe.html">Get this box</a>
        <a class="btn btn--ghost" href="makers.html#maker-${c.no}">Meet the maker</a>
      </div>
    </div>`;
  dialog.showModal();
  history.replaceState(null, "", `#${c.id}`);
}

grid.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-id]");
  if (btn) openCity(btn.dataset.id);
});
dialog.querySelector(".city-dialog__close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) dialog.close();
});
dialog.addEventListener("close", () => {
  history.replaceState(null, "", location.pathname + location.search);
  lastFocus?.focus();
});

render();
const fromHash = () => {
  const id = decodeURIComponent(location.hash.slice(1));
  if (CITIES.some((c) => c.id === id)) openCity(id);
};
window.addEventListener("hashchange", fromHash);
fromHash();
