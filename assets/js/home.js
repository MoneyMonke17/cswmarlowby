/* ==========================================================================
   Marlowby — home page behavior
   1 Hero map + rulers   2 City gallery (horizontal scroll)
   3 Plan picker (accessible tabs)   4 Count-up numbers
   ========================================================================== */
import { CITIES, PLANS } from "./data.js";
import { cityMapSVG } from "./art.js";
import { observeReveals } from "./site.js";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* 1 — Hero map and ruler numbers ----------------------------------------- */
const heroMap = document.querySelector("[data-map='hero']");
if (heroMap) heroMap.innerHTML = cityMapSVG("ocean-city-hero", { pin: false });

document.querySelectorAll("[data-ruler]").forEach((el) => {
  const count = el.dataset.ruler === "x" ? 24 : 16;
  el.innerHTML = Array.from({ length: count + 1 }, (_, i) => `<span>${i * 10}</span>`).join("");
});

/* 2 — City gallery ------------------------------------------------------- */
export function cityCard(c) {
  return `<a class="city-card reveal" href="boxes.html#${c.id}" style="--c1:${c.colors[0]};--c2:${c.colors[1]}">
    <div class="city-card__art">
      ${cityMapSVG(c.id)}
      <span class="city-card__no">Box ${c.no} · ${c.month}</span>
      <span class="city-card__big" aria-hidden="true">${c.short}</span>
    </div>
    <div class="city-card__body">
      <h3 class="city-card__title">${c.city}, ${c.state}</h3>
      <p class="city-card__theme">${c.theme}</p>
    </div>
  </a>`;
}

const track = document.querySelector("[data-cities]");
const pin = document.querySelector(".cities__pin");
if (track) {
  track.innerHTML = CITIES.map(cityCard).join("");
  observeReveals(track);

  // translate the row of cards sideways as the pinned section scrolls by
  const horizontal = () =>
    !reduceMotion && window.matchMedia("(min-width: 768px)").matches;
  let ticking = false;
  const update = () => {
    ticking = false;
    if (!horizontal()) {
      track.style.transform = "";
      return;
    }
    const rect = pin.getBoundingClientRect();
    const total = pin.offsetHeight - window.innerHeight;
    const p = Math.min(1, Math.max(0, -rect.top / total));
    const distance = track.scrollWidth - window.innerWidth;
    track.style.transform = `translate3d(${-p * distance}px,0,0)`;
  };
  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true }
  );
  window.addEventListener("resize", update);
  update();

  // keyboard users tabbing through cards: scroll the page so the card is visible
  track.addEventListener("focusin", (e) => {
    if (!horizontal()) return;
    const cards = [...track.children];
    const i = cards.indexOf(e.target.closest(".city-card"));
    if (i < 0) return;
    const total = pin.offsetHeight - window.innerHeight;
    const top = pin.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (i / (cards.length - 1)) * total, behavior: "auto" });
  });
}

/* 3 — Plan picker (WAI-ARIA tabs pattern) -------------------------------- */
const picker = document.querySelector("[data-plan-picker]");
if (picker) {
  const tabs = picker.querySelector(".picker__tabs");
  const panels = picker.querySelector(".picker__panels");

  tabs.innerHTML = PLANS.map(
    (p, i) =>
      `<button class="picker__tab" role="tab" id="tab-${p.id}" aria-controls="panel-${p.id}" aria-selected="${i === 1}" tabindex="${i === 1 ? 0 : -1}">${p.name}</button>`
  ).join("");

  panels.innerHTML = PLANS.map(
    (p, i) => `<div class="picker__panel" role="tabpanel" id="panel-${p.id}" aria-labelledby="tab-${p.id}" ${i === 1 ? "" : "hidden"}>
      <div class="picker__visual">
        <span class="label">${p.stack} ${p.stack === 1 ? "box" : "boxes"} of goodness${p.featured ? " · Most popular" : ""}</span>
        <div class="stack" aria-hidden="true">${"<i></i>".repeat(p.stack)}</div>
        <p class="price">$${p.monthly}<small> / month</small></p>
      </div>
      <div class="picker__copy">
        <p>${p.desc}</p>
        <ul class="spec">${p.specs.map(([k, v]) => `<li><span>${k}</span><span>${v}</span></li>`).join("")}
          <li><span>Yearly price</span><span>$${p.yearly}/month, billed yearly</span></li>
        </ul>
        <div class="picker__actions">
          <a class="btn btn--orange" href="subscribe.html?plan=${p.id}">Choose ${p.name}</a>
          <a class="btn btn--ghost" href="plans.html">Compare plans</a>
        </div>
      </div>
    </div>`
  ).join("");

  const all = [...tabs.children];
  const select = (tab) => {
    all.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
  };
  tabs.addEventListener("click", (e) => {
    const tab = e.target.closest("[role=tab]");
    if (tab) select(tab);
  });
  tabs.addEventListener("keydown", (e) => {
    const i = all.indexOf(document.activeElement);
    let next = null;
    if (e.key === "ArrowRight") next = all[(i + 1) % all.length];
    if (e.key === "ArrowLeft") next = all[(i - 1 + all.length) % all.length];
    if (e.key === "Home") next = all[0];
    if (e.key === "End") next = all[all.length - 1];
    if (next) {
      e.preventDefault();
      next.focus();
      select(next);
    }
  });
}

/* 4 — Count-up numbers --------------------------------------------------- */
const counters = document.querySelectorAll("[data-count]");
if (counters.length && !reduceMotion && "IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      io.unobserve(entry.target);
      const el = entry.target;
      const end = Number(el.dataset.count);
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - start) / 1400);
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
      };
      el.textContent = "0";
      requestAnimationFrame(tick);
    });
  });
  counters.forEach((c) => io.observe(c));
}
