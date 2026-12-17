/* ==========================================================================
   Marlowby — Plans page: plan cards with a monthly / yearly price toggle
   ========================================================================== */
import { PLANS } from "./data.js";
import { observeReveals } from "./site.js";

const wrap = document.querySelector("[data-plans]");
const toggle = document.querySelectorAll("[data-billing]");
let billing = "monthly";

function render() {
  wrap.innerHTML = PLANS.map(
    (p) => `<article class="plan reveal ${p.featured ? "plan--featured" : ""}" id="plan-${p.id}">
      ${p.featured ? '<span class="plan__badge">Most popular</span>' : ""}
      <div class="stack" aria-hidden="true">${"<i></i>".repeat(p.stack)}</div>
      <h3 class="plan__name">${p.name}</h3>
      <p class="plan__price">$${billing === "monthly" ? p.monthly : p.yearly}<small> / month</small></p>
      <p class="mono caps text-muted" style="font-size:.72rem;margin:-.6rem 0 0">${
        billing === "monthly" ? "Billed monthly" : `Billed $${p.yearly * 12} yearly`
      }</p>
      <p class="plan__desc">${p.desc}</p>
      <ul class="spec">${p.specs.map(([k, v]) => `<li><span>${k}</span><span>${v}</span></li>`).join("")}</ul>
      <a class="btn ${p.featured ? "btn--orange" : "btn--ghost"}" href="subscribe.html?plan=${p.id}&billing=${billing}">Choose ${p.name}</a>
    </article>`
  ).join("");
  observeReveals(wrap);
}

toggle.forEach((btn) =>
  btn.addEventListener("click", () => {
    billing = btn.dataset.billing;
    toggle.forEach((b) => b.setAttribute("aria-pressed", b === btn));
    render();
  })
);

render();
if (location.hash.startsWith("#plan-")) document.querySelector(location.hash)?.scrollIntoView();
