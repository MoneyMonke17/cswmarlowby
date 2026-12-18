/* ==========================================================================
   Marlowby: sign-up form
   1. Read the plan, billing and gift choice from the link (?plan=local&billing=yearly&gift=1)
   2. Keep the plan prices and the order summary up to date
   3. Gift options and a live preview of the gift note
   4. Move between the three steps, checking each one first
   5. Review and confirmation
   This is a demo: nothing is charged, stored or sent.
   ========================================================================== */
import { PLANS } from "./data.js";
import { check, clearOnInput, EMAIL } from "./forms.js";

const form = document.querySelector("[data-signup]");
const panels = [...form.querySelectorAll("[data-step]")];
const progress = [...document.querySelectorAll("[data-progress] li")];
const f = form.elements;
const money = (n) => `$${n.toLocaleString("en-US")}`;
const plan = () => PLANS.find((p) => p.id === f.plan.value) || PLANS[1];

/* 1. Choices from the link ---------------------------------------------------- */
const params = new URLSearchParams(location.search);
if (PLANS.some((p) => p.id === params.get("plan"))) f.plan.value = params.get("plan");
if (params.get("billing") === "yearly") f.billing.value = "yearly";
if (params.get("gift") === "1") f.gift.checked = true;

/* 2. Prices and summary ------------------------------------------------------- */
function order() {
  const p = plan();
  const gift = f.gift.checked;
  const months = Number(f.giftMonths.value);
  const yearly = f.billing.value === "yearly";
  if (gift) {
    const due = months === 12 ? p.yearly * 12 : p.monthly * months;
    return { p, gift, months, due, note: `Paid once. The gift ends after ${months} boxes and never renews.` };
  }
  if (yearly) {
    return {
      p,
      due: p.yearly * 12,
      note: `Covers 12 boxes. You save ${money((p.monthly - p.yearly) * 12)} compared with paying monthly.`
    };
  }
  return { p, due: p.monthly, note: `Then ${money(p.monthly)} on the 1st of each month until you cancel.` };
}

const summary = document.querySelector("[data-summary]");
function row(term, detail) {
  const div = document.createElement("div");
  const dt = document.createElement("dt");
  const dd = document.createElement("dd");
  dt.textContent = term;
  dd.textContent = detail;
  div.append(dt, dd);
  return div;
}

function update() {
  const o = order();
  const yearly = f.billing.value === "yearly";
  for (const p of PLANS) {
    const price = form.querySelector(`[data-price="${p.id}"]`);
    price.firstChild.textContent = money(yearly && !o.gift ? p.yearly : p.monthly);
  }
  summary.replaceChildren(
    row("Plan", `${o.p.name}, ${o.p.items}`),
    o.gift ? row("Gift", `${o.months} months`) : row("Billing", yearly ? "Yearly" : "Monthly"),
    row("Shipping", "Free")
  );
  document.querySelector("[data-total]").textContent = money(o.due);
  document.querySelector("[data-total-note]").textContent = o.note;
}

/* 3. Gift options ------------------------------------------------------------- */
const giftFields = form.querySelector("[data-gift-fields]");
const billing = form.querySelector("[data-billing]");
const preview = form.querySelector("[data-note-preview]");
const left = form.querySelector("[data-note-left]");

function showGift() {
  giftFields.hidden = !f.gift.checked;
  billing.hidden = f.gift.checked; // a gift is paid once, so there is no billing choice
  form.querySelector("[data-ship-legend]").textContent = f.gift.checked
    ? "Their shipping address"
    : "Shipping address";
  update();
}
function showNote() {
  const text = f.giftNote.value.trim();
  preview.textContent = text || "Your note will look like this.";
  left.textContent = String(240 - f.giftNote.value.length);
}

form.addEventListener("change", (e) => {
  if (e.target === f.gift) showGift();
  else update();
});
f.giftNote.addEventListener("input", showNote);

/* 4. Steps -------------------------------------------------------------------- */
const RULES = [
  {
    giftName: (v) => (!f.gift.checked || v ? "" : "Enter the name of the person you’re giving it to.")
  },
  {
    first: (v) => (v ? "" : "Enter your first name."),
    last: (v) => (v ? "" : "Enter your last name."),
    email: (v) => (EMAIL.test(v) ? "" : "Enter an email address like name@example.com."),
    street: (v) => (v ? "" : "Enter a street address."),
    city: (v) => (v ? "" : "Enter a city."),
    state: (v) => (v ? "" : "Choose a state."),
    zip: (v) => (/^\d{5}$/.test(v) ? "" : "Enter a 5-digit ZIP code.")
  }
];
let step = 0;
const progressList = document.querySelector("[data-progress]");

function go(n) {
  step = n;
  panels.forEach((panel, i) => (panel.hidden = i !== n));
  progress.forEach((li, i) => {
    li.classList.toggle("is-done", i < n);
    if (i === n) li.setAttribute("aria-current", "step");
    else li.removeAttribute("aria-current");
  });
  if (n === 2) review();
  if (progressList.getBoundingClientRect().top < 0) progressList.scrollIntoView({ block: "start" });
  panels[n].focus({ preventScroll: true });
}

form.addEventListener("click", (e) => {
  if (e.target.closest("[data-next]") && check(form, RULES[step] || {})) go(step + 1);
  if (e.target.closest("[data-back]")) go(step - 1);
});
clearOnInput(form);

/* 5. Review and confirmation -------------------------------------------------- */
const reviewList = form.querySelector("[data-review]");
function review() {
  const o = order();
  const name = `${f.first.value.trim()} ${f.last.value.trim()}`;
  const rows = [
    row("Plan", o.gift ? `${o.p.name}, ${o.months}-month gift` : `${o.p.name}, billed ${f.billing.value}`),
    row("Due today", money(o.due)),
    row(o.gift ? "Gift for" : "Ship to", o.gift ? f.giftName.value.trim() : name),
    row("Address", `${f.street.value.trim()}, ${f.city.value.trim()}, ${f.state.value} ${f.zip.value.trim()}`),
    row("Email", f.email.value.trim()),
    row("Food allergies", f.diet.options[f.diet.selectedIndex].text)
  ];
  if (o.gift && f.giftNote.value.trim()) rows.push(row("Gift note", f.giftNote.value.trim()));
  reviewList.replaceChildren(...rows);
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (step !== 2) return;
  const o = order();
  const first = f.first.value.trim();
  document.querySelector("[data-confirm-text]").textContent = o.gift
    ? `Thanks, ${first}. ${f.giftName.value.trim()}’s ${o.months}-month ${o.p.name} gift starts with Box 01 from Ocean City, Maryland, which ships June 10, 2027.`
    : `Thanks, ${first}. Your ${o.p.name} plan starts with Box 01 from Ocean City, Maryland, which ships June 10, 2027. We’ll email ${f.email.value.trim()} when it’s on the way.`;
  form.hidden = true;
  progressList.hidden = true;
  const done = document.querySelector("[data-confirm]");
  done.hidden = false;
  done.focus();
});

showGift();
showNote();
