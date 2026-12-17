/* ==========================================================================
   Marlowby — Subscribe page
   A three-step sign-up form with validation and a live order summary.
   It is a demo: nothing is sent or stored.
   ========================================================================== */
import { PLANS } from "./data.js";

const form = document.querySelector("[data-signup]");
const steps = [...form.querySelectorAll("[data-step]")];
const labels = [...document.querySelectorAll("[data-step-label]")];
const params = new URLSearchParams(location.search);

const state = {
  plan: PLANS.some((p) => p.id === params.get("plan")) ? params.get("plan") : "weekender",
  billing: params.get("billing") === "yearly" ? "yearly" : "monthly",
  gift: params.get("gift") === "1"
};

/* plan choices -------------------------------------------------------- */
const choices = form.querySelector("[data-plan-choices]");
function renderChoices() {
  choices.innerHTML = PLANS.map(
    (p) => `<div class="choice">
      <input type="radio" name="plan" id="plan-${p.id}" value="${p.id}" ${p.id === state.plan ? "checked" : ""}>
      <label for="plan-${p.id}">
        <b>${p.name}</b>
        <span class="price">$${state.billing === "monthly" ? p.monthly : p.yearly}<span style="font-size:.8rem;font-weight:400"> /mo</span></span>
        <span>${p.specs[0][1]}</span>
      </label>
    </div>`
  ).join("");
}
choices.addEventListener("change", (e) => {
  state.plan = e.target.value;
  updateSummary();
});

const billingBtns = form.querySelectorAll("[data-billing]");
function setBilling(b) {
  state.billing = b;
  billingBtns.forEach((btn) => btn.setAttribute("aria-pressed", btn.dataset.billing === b));
  renderChoices();
  updateSummary();
}
billingBtns.forEach((btn) => btn.addEventListener("click", () => setBilling(btn.dataset.billing)));

const giftBox = form.querySelector("[data-gift]");
const giftNote = form.querySelector("[data-gift-note]");
giftBox.checked = state.gift;
giftNote.hidden = !state.gift;
giftBox.addEventListener("change", () => {
  state.gift = giftBox.checked;
  giftNote.hidden = !state.gift;
  updateSummary();
});

/* states list ---------------------------------------------------------- */
const STATES =
  "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" ");
form.querySelector("[data-states]").insertAdjacentHTML(
  "beforeend",
  STATES.map((s) => `<option value="${s}">${s}</option>`).join("")
);

/* summary -------------------------------------------------------------- */
const summary = document.querySelector("[data-summary]");
const total = document.querySelector("[data-total]");
const totalNote = document.querySelector("[data-total-note]");
function updateSummary() {
  const p = PLANS.find((x) => x.id === state.plan);
  const monthly = state.billing === "monthly";
  const due = monthly ? p.monthly : p.yearly * 12;
  summary.innerHTML = `
    <li><span>Plan</span><span>${p.name}</span></li>
    <li><span>Items</span><span>${p.specs[0][1]}</span></li>
    <li><span>Billing</span><span>${monthly ? `$${p.monthly}/month` : `$${p.yearly}/month, yearly`}</span></li>
    ${state.gift ? "<li><span>Gift</span><span>Yes, with a note</span></li>" : ""}
    <li><span>Shipping</span><span>Free</span></li>`;
  total.textContent = `$${due}`;
  totalNote.textContent = monthly
    ? "Billed monthly. Free U.S. shipping. Cancel any time."
    : `Billed once a year (you save $${(p.monthly - p.yearly) * 12}). Free U.S. shipping.`;
}

/* validation ----------------------------------------------------------- */
const rules = {
  first: (v) => (v.trim() ? "" : "Please enter your first name."),
  last: (v) => (v.trim() ? "" : "Please enter your last name."),
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Please enter a valid email, like name@example.com."),
  street: (v) => (v.trim().length > 4 ? "" : "Please enter your street address."),
  city: (v) => (v.trim() ? "" : "Please enter your city."),
  state: (v) => (v ? "" : "Please choose a state."),
  zip: (v) => (/^\d{5}$/.test(v.trim()) ? "" : "ZIP codes have 5 digits.")
};

function check(field) {
  const msg = rules[field.name]?.(field.value) ?? "";
  field.setAttribute("aria-invalid", msg ? "true" : "false");
  const err = document.getElementById(`${field.id}-err`);
  if (err) err.textContent = msg;
  return !msg;
}

form.addEventListener("blur", (e) => {
  if (rules[e.target.name] && e.target.value) check(e.target);
}, true);
form.addEventListener("input", (e) => {
  if (e.target.getAttribute("aria-invalid") === "true") check(e.target);
});

function validateStep(n) {
  const fields = [...steps[n - 1].querySelectorAll("input, select")].filter((f) => rules[f.name]);
  const bad = fields.filter((f) => !check(f));
  if (bad.length) bad[0].focus();
  return !bad.length;
}

/* step navigation ------------------------------------------------------ */
let current = 1;
function go(n) {
  current = n;
  steps.forEach((s) => (s.hidden = Number(s.dataset.step) !== n));
  labels.forEach((l) => {
    const i = Number(l.dataset.stepLabel);
    l.classList.toggle("done", i < n);
    if (i === n) l.setAttribute("aria-current", "step");
    else l.removeAttribute("aria-current");
  });
  if (n === 3) renderReview();
  steps[n - 1].querySelector("legend").scrollIntoView({ block: "center", behavior: "smooth" });
  steps[n - 1].querySelector("input, select, button")?.focus({ preventScroll: true });
}

form.addEventListener("click", (e) => {
  if (e.target.closest("[data-next]") && validateStep(current)) go(current + 1);
  if (e.target.closest("[data-back]")) go(current - 1);
});

function renderReview() {
  const p = PLANS.find((x) => x.id === state.plan);
  const f = form.elements;
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  form.querySelector("[data-review]").innerHTML = `
    <li><span>Plan</span><span>${p.name} · ${state.billing}</span></li>
    <li><span>Name</span><span>${esc(f.first.value)} ${esc(f.last.value)}</span></li>
    <li><span>Email</span><span>${esc(f.email.value)}</span></li>
    <li><span>Ship to</span><span>${esc(f.street.value)}, ${esc(f.city.value)}, ${f.state.value} ${esc(f.zip.value)}</span></li>
    <li><span>Dietary</span><span>${f.diet.options[f.diet.selectedIndex].text}</span></li>`;
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const terms = form.querySelector("[data-terms]");
  const err = document.getElementById("terms-err");
  if (!terms.checked) {
    err.textContent = "Please check this box to continue.";
    terms.focus();
    return;
  }
  err.textContent = "";
  const p = PLANS.find((x) => x.id === state.plan);
  form.hidden = true;
  document.querySelector(".steps-nav").hidden = true;
  const done = document.querySelector("[data-success]");
  done.querySelector("[data-success-text]").textContent =
    `Thanks, ${form.elements.first.value.trim()}! Your ${p.name} plan is set. Box No. 01, Ocean City, Maryland, ships in June. (Demo only: nothing was charged or sent.)`;
  done.hidden = false;
  done.focus();
});

renderChoices();
setBilling(state.billing);
