/* ==========================================================================
   Marlowby — home page behavior
   1 Hero map + rulers   2 City gallery (horizontal scroll)
   3 Plan picker (accessible tabs)   4 Count-up numbers
   ========================================================================== */
import { CITIES, PLANS } from "./data.js";
import { photoOrMap } from "./art.js";
import { PHOTOS } from "./photos.js";
import { observeReveals } from "./site.js";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* 2 — City gallery ------------------------------------------------------- */
export function cityCard(c) {
  return `<a class="city-card reveal" href="boxes.html#${c.id}" style="--c1:${c.colors[0]};--c2:${c.colors[1]}">
    <div class="city-card__art">
      ${photoOrMap(PHOTOS[c.id], c.id, { credit: false })}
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

/* 5 — Scroll progress ---------------------------------------------------
   Sections marked data-progress get a CSS variable --p that runs from 0
   (section top reaches the top of the screen) to 1 (section bottom reaches
   the bottom). CSS uses it for the zooming words and glows. */
const progressEls = [...document.querySelectorAll("[data-progress]")];
const reel = document.querySelector("[data-reel]");
const reelSection = document.querySelector(".reel");
const rail = document.querySelector(".rail");
const railLinks = rail ? [...rail.querySelectorAll("a")] : [];

function sectionProgress(el) {
  const r = el.getBoundingClientRect();
  const total = Math.max(1, r.height - window.innerHeight);
  return Math.min(1, Math.max(0, -r.top / total));
}

/* 6 — Photo reel (built from our credited photos) ------------------------ */
const REEL = [
  ["taffy", "Pulled fresh on the boardwalk", "Sweet tooth", "Box 01 · Ocean City, MD"],
  ["new-orleans", "Brass band not included", "Second line", "Box 02 · New Orleans, LA", true],
  ["letterpress", "For the pen-pal who still sends cards", "Snail mail", "Makers · Letterpress studio"],
  ["nashville", "Road-trip approved", "Encore", "Box 05 · Nashville, TN", true],
  ["santa-fe", "For the grandparent who’s been everywhere", "High desert", "Box 03 · Santa Fe, NM"],
  ["detroit", "For the uncle who still talks about his first car", "Motor city", "Box 10 · Detroit, MI", true]
];
if (reel) {
  const credit = (p) => `Photo: ${p.author}, ${p.license}, via Wikimedia Commons`;
  reel.innerHTML =
    REEL.filter(([k]) => PHOTOS[k])
      .map(([k, eyebrow, big, sub, wide]) => {
        const p = PHOTOS[k];
        return `<li class="reel__item${wide ? " reel__item--wide" : ""}"><figure>
          <img src="${p.src}" width="${p.w}" height="${p.h}" alt="${p.alt}" loading="lazy" decoding="async">
          <figcaption><span class="reel__eyebrow">${eyebrow}</span><b class="reel__big">${big}</b>
          <span class="reel__sub"><span>${sub}</span><small>${credit(p)}</small></span></figcaption>
        </figure></li>`;
      })
      .join("") +
    (PHOTOS.hero
      ? `<li class="reel__item"><div class="mag" role="img" aria-label="A Marlowby magazine cover for Box No. 01: We put a whole boardwalk in a box">
          <img src="${PHOTOS.hero.src}" width="${PHOTOS.hero.w}" height="${PHOTOS.hero.h}" alt="" loading="lazy">
          <div class="mag__top"><span>The Marlowby Monthly</span><span>June 2027</span></div>
          <p class="mag__name">LOCAL</p>
          <span class="mag__issue">Nº1</span>
          <div><div class="mag__head"><b>We Put a Whole Boardwalk in a Box</b><span>Caramel corn, taffy &amp; the people who make them</span></div>
          <div class="mag__bar"><span>${credit(PHOTOS.hero)}</span><span class="mag__code"></span></div></div>
        </div></li>`
      : "");
}
const reelHorizontal = () => !reduceMotion && window.matchMedia("(min-width: 768px)").matches;

/* 11 — Feature panels (How it works): one step per screen of scrolling --- */
const featPin = document.querySelector(".feat__pin");
const featSteps = featPin ? [...featPin.querySelectorAll("[data-feat-step]")] : [];
const featBgs = featPin ? [...featPin.querySelectorAll("[data-feat-bg]")] : [];
const featN = document.querySelector("[data-feat-n]");
const featCredit = document.querySelector("[data-feat-credit]");
let featActive = -1;
function setFeat(i) {
  if (i === featActive) return;
  featBgs.forEach((bg, j) => {
    bg.classList.toggle("was-active", j === featActive);
    bg.classList.toggle("is-active", j === i);
  });
  featSteps.forEach((st, j) => {
    st.classList.toggle("is-active", j === i);
  });
  featActive = i;
  if (featN) featN.textContent = String(i + 1).padStart(2, "0");
  const img = featBgs[i] && featBgs[i].querySelector("img");
  const key = img && img.getAttribute("src").split("/").pop().replace(".webp", "");
  const ph = PHOTOS[key];
  if (featCredit) featCredit.textContent = ph ? `Photo: ${ph.author}, ${ph.license}, via Wikimedia Commons` : "";
}
function updateFeat() {
  if (!featPin) return;
  const p = sectionProgress(featPin);
  setFeat(Math.min(featSteps.length - 1, Math.round(p * (featSteps.length - 1))));
  const r = featPin.getBoundingClientRect();
  const inView = r.top < window.innerHeight / 2 && r.bottom > window.innerHeight / 2;
  document.documentElement.classList.toggle("thermal", inView && featSteps[featActive].hasAttribute("data-thermal"));
}

/* 12 — Header and scroll cue change colour over dark sections ------------- */
const darkSections = [...document.querySelectorAll("[data-dark]")];
const siteHeader = document.querySelector(".site-header");
const cue = document.querySelector(".scroll-cue");
const siteFooter = document.querySelector(".site-footer");
const isOver = (y) =>
  darkSections.some((el) => {
    const r = el.getBoundingClientRect();
    return r.top <= y && r.bottom > y;
  });
function updateChrome() {
  if (siteHeader) siteHeader.classList.toggle("on-dark", isOver(30));
  if (cue) {
    cue.classList.toggle("on-dark", isOver(window.innerHeight - 30));
    cue.classList.toggle("is-gone", !!siteFooter && siteFooter.getBoundingClientRect().top < window.innerHeight);
  }
}

function onScroll() {
  updateFeat();
  updateChrome();
  progressEls.forEach((el) => el.style.setProperty("--p", sectionProgress(el).toFixed(3)));

  if (reel) {
    if (reelHorizontal()) {
      const p = sectionProgress(reelSection);
      const distance = Math.max(0, reel.scrollWidth - window.innerWidth + 40);
      reel.style.transform = `translate3d(${(-p * distance).toFixed(1)}px,0,0)`;
      // the card nearest the middle of the screen comes forward
      const mid = window.innerWidth * 0.55;
      for (const item of reel.children) {
        const r = item.getBoundingClientRect();
        const f = 1 - Math.min(1, Math.abs(r.left + r.width / 2 - mid) / (window.innerWidth * 0.5));
        item.style.setProperty("--f", f.toFixed(3));
      }
    } else {
      reel.style.transform = "";
    }
  }

  if (rail) {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    rail.style.setProperty("--page", (window.scrollY / Math.max(1, max)).toFixed(3));
    let active = railLinks[0];
    for (const a of railLinks) {
      const target = document.querySelector(a.getAttribute("href"));
      const sec = target && target.closest("section");
      if (sec && sec.getBoundingClientRect().top < window.innerHeight * 0.5) active = a;
    }
    railLinks.forEach((a) => a.classList.toggle("is-active", a === active));
    rail.classList.toggle("is-dark", isOver(window.innerHeight / 2));
  }
}
let scrollQueued = false;
window.addEventListener(
  "scroll",
  () => {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      scrollQueued = false;
      onScroll();
    });
  },
  { passive: true }
);
window.addEventListener("resize", onScroll);
window.addEventListener("load", onScroll);
onScroll();

/* 7 — Warm glow that follows the pointer in "Made by locals" ------------- */
const glowSection = document.querySelector("[data-glow]");
if (glowSection && !reduceMotion) {
  const glow = glowSection.querySelector(".locals__glow");
  glowSection.addEventListener("pointermove", (e) => {
    const r = glow.getBoundingClientRect();
    glow.style.setProperty("--gx", `${e.clientX - r.left}px`);
    glow.style.setProperty("--gy", `${e.clientY - r.top}px`);
    glow.style.setProperty("--gl", "1");
  });
  glowSection.addEventListener("pointerleave", () => glow.style.setProperty("--gl", "0"));
}

/* 8 — Gift tag: type a message, flip the tag ----------------------------- */
const noteForm = document.querySelector("[data-note]");
if (noteForm) {
  const input = noteForm.querySelector("input");
  const count = noteForm.querySelector("[data-note-count]");
  const tag = document.querySelector("[data-tag]");
  const msg = document.querySelector("[data-tag-msg]");
  const fallback = msg.textContent;
  input.addEventListener("input", () => {
    count.textContent = input.value.length;
    msg.textContent = input.value.trim() || fallback;
  });
  noteForm.addEventListener("submit", (e) => {
    e.preventDefault();
    msg.textContent = input.value.trim() || fallback;
    tag.classList.toggle("is-flipped");
  });
  tag.addEventListener("click", () => tag.classList.toggle("is-flipped"));
}

/* 9 — Magnifying glass over the boardwalk photo -------------------------- */
const lens = document.querySelector("[data-lens]");
if (lens) {
  const img = lens.querySelector("img");
  const glass = lens.querySelector(".lens__glass");
  const ZOOM = 2.4;
  glass.style.backgroundImage = `url("${img.currentSrc || img.src}")`;
  const move = (e) => {
    const r = img.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (x < 0 || y < 0 || x > r.width || y > r.height) return lens.classList.remove("is-on");
    lens.classList.add("is-on");
    // the photo is shown with object-fit: cover, so work out the drawn size
    const scale = Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight) * ZOOM;
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    const ox = (r.width * ZOOM - dw) / 2;
    const oy = (r.height * ZOOM - dh) / 2;
    const size = glass.offsetWidth;
    glass.style.setProperty("--lx", `${x}px`);
    glass.style.setProperty("--ly", `${y}px`);
    glass.style.backgroundSize = `${dw}px ${dh}px`;
    glass.style.backgroundPosition = `${size / 2 - x * ZOOM + ox}px ${size / 2 - y * ZOOM + oy}px`;
  };
  lens.addEventListener("pointermove", move);
  lens.addEventListener("pointerdown", move);
  lens.addEventListener("pointerleave", () => lens.classList.remove("is-on"));
}

/* 10 — Preloader: count up, shown once per visit ------------------------- */
const pre = document.querySelector(".preloader");
if (pre) {
  if (sessionStorage.getItem("marlowby-seen")) {
    pre.remove();
  } else {
    sessionStorage.setItem("marlowby-seen", "1");
    const n = pre.querySelector(".preloader__n");
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / 1100);
      n.textContent = String(Math.round(p * 100)).padStart(2, "0");
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    pre.addEventListener("animationend", (e) => e.animationName === "preloader-out" && pre.remove());
  }
}

/* 13 — Review photos (credited) ------------------------------------------ */
document.querySelectorAll(".testi__pic[data-photo]").forEach((fig) => {
  const p = PHOTOS[fig.dataset.photo];
  if (!p) return fig.remove();
  fig.innerHTML = `<img src="${p.src}" width="${p.w}" height="${p.h}" alt="${p.alt}" loading="lazy" decoding="async"><figcaption>Photo: ${p.author}, ${p.license}</figcaption>`;
});

/* 14 — Copy the citation -------------------------------------------------- */
const copyBtn = document.querySelector("[data-copy-cite]");
if (copyBtn) {
  copyBtn.addEventListener("click", async () => {
    const text = document.querySelector("[data-cite]").textContent.replace(/\s+/g, " ").trim();
    try {
      await navigator.clipboard.writeText(text);
      copyBtn.textContent = "Copied!";
    } catch {
      copyBtn.textContent = "Select & copy";
    }
    setTimeout(() => (copyBtn.textContent = "Copy"), 2000);
  });
}
