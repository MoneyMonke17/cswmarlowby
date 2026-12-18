/* ==========================================================================
   Marlowby — shared behavior for every page
   1 Header (solid on scroll, hide on scroll down, mobile menu)
   2 Reveal-on-scroll animations
   3 Site-wide search (dialog, keyboard shortcut "/")
   4 Small helpers (footer year)
   ========================================================================== */
import { CITIES, MAKERS, PLANS, PAGES } from "./data.js";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* 1 — Header -------------------------------------------------------------- */
const header = document.querySelector(".site-header");
const menuBtn = document.querySelector(".menu-btn");

if (header) {
  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle("is-solid", y > 40);
    const goingDown = y > lastY && y > 300;
    if (!header.classList.contains("is-open")) header.classList.toggle("is-hidden", goingDown);
    lastY = y;
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

function setMenu(open) {
  header.classList.toggle("is-open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.querySelector("span").textContent = open ? "Close" : "Menu";
  document.body.style.overflow = open ? "hidden" : "";
}

if (menuBtn) {
  menuBtn.addEventListener("click", () => setMenu(!header.classList.contains("is-open")));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && header.classList.contains("is-open")) {
      setMenu(false);
      menuBtn.focus();
    }
  });
  header.querySelectorAll(".nav-list a").forEach((a) =>
    a.addEventListener("click", () => header.classList.contains("is-open") && setMenu(false))
  );
}

/* 2 — Reveal on scroll ---------------------------------------------------- */
export function observeReveals(root = document) {
  const els = root.querySelectorAll(".reveal, [data-reveal]");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("is-in"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    },
    { rootMargin: "0px 0px -12% 0px" }
  );
  els.forEach((el) => io.observe(el));
}
observeReveals();

/* 3 — Site search --------------------------------------------------------- */
const INDEX = [
  ...PAGES.map((p) => ({ kind: "Page", title: p.title, desc: p.desc, url: p.url })),
  ...CITIES.map((c) => ({
    kind: `Box ${c.no}`,
    title: `${c.city}, ${c.state} — ${c.theme}`,
    desc: `${c.month} · ${c.items.map((i) => i.what).join(", ")}`,
    url: `boxes.html#${c.id}`
  })),
  ...MAKERS.map((m) => ({
    kind: "Maker",
    title: m.name,
    desc: `${m.craft} · ${m.city} · Box ${m.box}`,
    url: `makers.html#maker-${m.box}`
  })),
  ...PLANS.map((p) => ({
    kind: "Plan",
    title: `${p.name} — $${p.monthly}/mo`,
    desc: p.desc,
    url: `plans.html#plan-${p.id}`
  }))
];

const escapeHTML = (s) =>
  s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);

function highlight(text, terms) {
  let out = escapeHTML(text);
  terms.forEach((t) => {
    if (!t) return;
    const safe = t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(`(${safe})`, "gi"), "<mark>$1</mark>");
  });
  return out;
}

export function searchSite(query) {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return INDEX.map((item) => {
    const hay = `${item.title} ${item.desc} ${item.kind}`.toLowerCase();
    if (!terms.every((t) => hay.includes(t))) return null;
    // titles that match score higher than descriptions
    const score = terms.reduce((s, t) => s + (item.title.toLowerCase().includes(t) ? 3 : 1), 0);
    return { ...item, score };
  })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, 12)
    .map((item) => ({ ...item, terms }));
}

const dialog = document.querySelector(".search-dialog");
const openers = document.querySelectorAll("[data-open-search]");

if (dialog) {
  const input = dialog.querySelector("input");
  const list = dialog.querySelector(".search-results");
  const status = dialog.querySelector("[role=status]");

  const render = () => {
    const q = input.value;
    const results = searchSite(q);
    if (!q.trim()) {
      list.innerHTML = PAGES.slice(0, 6)
        .map(
          (p) =>
            `<li><a href="${p.url}"><span class="kind">Page</span><span class="title">${p.title}</span><span class="desc">${p.desc}</span></a></li>`
        )
        .join("");
      status.textContent = "";
      return;
    }
    if (!results.length) {
      list.innerHTML = `<li class="search-empty">No results for “${escapeHTML(q)}”. Try a city, a state or a food like “coffee”.</li>`;
      status.textContent = "No results";
      return;
    }
    list.innerHTML = results
      .map(
        (r) =>
          `<li><a href="${r.url}"><span class="kind">${r.kind}</span><span class="title">${highlight(r.title, r.terms)}</span><span class="desc">${highlight(r.desc, r.terms)}</span></a></li>`
      )
      .join("");
    status.textContent = `${results.length} result${results.length === 1 ? "" : "s"}`;
  };

  const open = () => {
    if (header?.classList.contains("is-open")) setMenu(false);
    dialog.showModal();
    input.value = "";
    render();
    input.focus();
  };

  openers.forEach((btn) => btn.addEventListener("click", open));
  input.addEventListener("input", render);
  dialog.querySelector("form").addEventListener("submit", (e) => {
    e.preventDefault();
    const first = list.querySelector("a");
    if (first) window.location.href = first.getAttribute("href");
  });
  dialog.querySelector(".close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });
  list.addEventListener("click", (e) => {
    if (e.target.closest("a")) dialog.close();
  });

  document.addEventListener("keydown", (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "");
    if (e.key === "/" && !typing && !dialog.open) {
      e.preventDefault();
      open();
    }
  });
}

/* 4 — Helpers ------------------------------------------------------------- */
document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

/* 5 — Footer newsletter (demo: nothing is sent) --------------------------- */
const news = document.querySelector("[data-news]");
if (news) {
  const email = news.querySelector("input");
  const msg = news.querySelector(".footer-news__msg");
  news.addEventListener("submit", (e) => {
    e.preventDefault();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim());
    email.setAttribute("aria-invalid", String(!ok));
    msg.textContent = ok
      ? "You’re on the list. We’ll tell you the next city before anyone else. (Demo only: nothing was sent.)"
      : "Please enter an email like name@example.com.";
    if (ok) email.value = "";
  });
}
