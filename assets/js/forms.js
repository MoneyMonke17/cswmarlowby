/* ==========================================================================
   Marlowby: form checks shared by the sign-up and suggestion forms
   check(form, rules) runs each rule against its field, writes the message
   into the field's error line (an element with id "<field id>-error"), sets
   aria-invalid and moves focus to the first field that needs fixing.
   Returns true when every field is fine.
   ========================================================================== */
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function check(form, rules) {
  let first = null;
  for (const [name, rule] of Object.entries(rules)) {
    const field = form.elements[name];
    if (!field || field.closest("[hidden], [disabled]")) continue;
    const message = rule(field.value.trim(), field) || "";
    const out = form.querySelector(`#${field.id}-error`);
    if (out) out.textContent = message;
    field.setAttribute("aria-invalid", message ? "true" : "false");
    if (message && !first) first = field;
  }
  first?.focus();
  return !first;
}

/* Clear a field's error as soon as the person fixes it */
export function clearOnInput(form) {
  form.addEventListener("input", (e) => {
    const field = e.target;
    if (field.getAttribute("aria-invalid") !== "true") return;
    field.removeAttribute("aria-invalid");
    const out = form.querySelector(`#${field.id}-error`);
    if (out) out.textContent = "";
  });
}
