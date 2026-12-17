/* ==========================================================================
   Marlowby — Makers page: maker profiles with a craft filter
   ========================================================================== */
import { CITIES, MAKERS } from "./data.js";
import { photoOrMap } from "./art.js";
import { PHOTOS } from "./photos.js";
import { observeReveals } from "./site.js";

const list = document.querySelector("[data-makers]");
const chips = document.querySelector("[data-crafts]");
const count = document.querySelector("[data-count]");

const groups = {
  All: () => true,
  Food: (m) => /popcorn|coffee|jam|chocolate|seafood|preserve/i.test(m.craft),
  "Art & design": (m) => /ceramic|stationery|papel|screen|weav|knit/i.test(m.craft)
};
let active = "All";

chips.innerHTML = Object.keys(groups)
  .map((g) => `<button class="chip" type="button" aria-pressed="${g === active}" data-group="${g}">${g}</button>`)
  .join("");

function profile(m) {
  const city = CITIES.find((c) => c.no === m.box);
  const photo = PHOTOS[m.photo];
  const art = m.real
    ? `<img class="maker__bag" src="assets/img/bag-front.webp" width="810" height="1119" alt="Bag of caramel popcorn from ${m.name}">`
    : photo
      ? ""
      : `<span class="maker__mono" aria-hidden="true">${m.name[0]}</span>`;
  return `<article class="maker reveal" id="maker-${m.box}">
    <div class="maker__art" style="--c1:${city.colors[0]};--c2:${city.colors[1]}">
      ${photoOrMap(m.real ? PHOTOS[city.id] : photo, city.id, { pin: false })}
      <a class="maker__box" href="boxes.html#${city.id}">Box ${m.box} · ${city.city}</a>
      ${art}
    </div>
    <div class="maker__body">
      <div>
        <h3 class="maker__name">${m.name}</h3>
        <p class="maker__where">${m.craft} · ${m.city}</p>
      </div>
      <p class="maker__story">${m.story}</p>
      <blockquote>“${m.quote}”</blockquote>
    </div>
  </article>`;
}

function render() {
  const shown = MAKERS.filter(groups[active]);
  list.innerHTML = shown.map(profile).join("");
  count.textContent = `${shown.length} makers`;
  observeReveals(list);
}

chips.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-group]");
  if (!btn) return;
  active = btn.dataset.group;
  chips.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", c === btn));
  render();
});

render();
// rendered after load, so jump to #maker-XX ourselves
if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
