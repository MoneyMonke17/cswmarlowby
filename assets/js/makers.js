/* ==========================================================================
   Marlowby: makers page
   The "suggest a maker" form: checks the fields, then thanks the person.
   (This site is a student project, so nothing is sent anywhere.)
   ========================================================================== */
import { check, clearOnInput, EMAIL } from "./forms.js";

const form = document.querySelector("[data-suggest]");
const done = document.querySelector("[data-suggest-done]");

if (form && done) {
  clearOnInput(form);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const ok = check(form, {
      business: (v) => (v ? "" : "Enter the name of the business."),
      city: (v) => (v ? "" : "Enter the city and state, like Tulsa, OK."),
      what: (v) => (v ? "" : "Tell us what they make."),
      email: (v) => (!v || EMAIL.test(v) ? "" : "Enter an email address like name@example.com, or leave it blank.")
    });
    if (!ok) return;
    done.querySelector("[data-business]").textContent = form.elements.business.value.trim();
    form.hidden = true;
    done.hidden = false;
    done.focus();
  });

  done.querySelector("[data-suggest-again]").addEventListener("click", () => {
    form.reset();
    done.hidden = true;
    form.hidden = false;
    form.elements.business.focus();
  });
}
