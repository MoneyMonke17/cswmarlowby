/* ==========================================================================
   Marlowby: shared behavior for every page
   1. Header (hairline on scroll, mobile menu)
   2. Site-wide search (dialog, keyboard shortcut "/")
   3. Footer year
   4. Footer newsletter form
   ========================================================================== */
import { CITIES, MAKERS, PLANS, PAGES } from "./data.js";

/* 1. Header: hairline once the page scrolls, and the mobile menu --------- */
const header = document.querySelector(".site-header");
const menuBtn = document.querySelector(".menu-btn");

if (header) {
  const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

function setMenu(open) {
  header.classList.toggle("is-open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.querySelector(".menu-btn__label").textContent = open ? "Close" : "Menu";
}

if (menuBtn) {
  menuBtn.addEventListener("click", () => setMenu(!header.classList.contains("is-open")));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && header.classList.contains("is-open")) {
      setMenu(false);
      menuBtn.focus();
    }
  });
  // close the menu when a link in it is used, or when the screen gets wide
  header.querySelectorAll(".nav-list a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  window.matchMedia("(min-width: 1100px)").addEventListener("change", () => setMenu(false));
}

/* 2. Site search --------------------------------------------------------- */
const INDEX = [
  ...PAGES.map((p) => ({ kind: "Page", title: p.title, desc: p.desc, url: p.url })),
  ...CITIES.map((c) => ({
    kind: `Box ${c.no}, ${c.month} ${c.year}`,
    title: `${c.city}, ${c.stateName}`,
    desc: `${c.theme}. ${c.items.map((i) => i.what).join(", ")}`,
    extra: c.items.map((i) => `${i.maker} ${i.town}`).join(" "),
    url: `boxes.html#${c.id}`
  })),
  ...MAKERS.map((m) => ({
    kind: `Maker in Box ${m.box}`,
    title: m.name,
    desc: `${m.craft} from ${m.city}`,
    url: `makers.html#${m.id}`
  })),
  ...PLANS.map((p) => ({
    kind: "Plan",
    title: `${p.name}: $${p.monthly} a month`,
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
    const hay = `${item.title} ${item.desc} ${item.kind} ${item.extra || ""}`.toLowerCase();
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
      list.innerHTML = `<li class="search-empty">Nothing matches “${escapeHTML(q)}”. Try a city, a state or a food, like “coffee”.</li>`;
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

/* 3. Footer year ------------------------------------------------------------- */
document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

/* 4. Footer newsletter (a demo: nothing is sent) ----------------------- */
const news = document.querySelector("[data-news]");
if (news) {
  const email = news.querySelector("input");
  const msg = news.querySelector(".news__msg");
  news.addEventListener("submit", (e) => {
    e.preventDefault();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim());
    email.setAttribute("aria-invalid", String(!ok));
    msg.textContent = ok
      ? "Thanks! You’re on the list for the next city. (This is a demo, so no email was sent.)"
      : "Enter an email address like name@example.com.";
    if (ok) email.value = "";
    else email.focus();
  });
}
