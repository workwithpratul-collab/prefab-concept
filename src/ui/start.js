// The last page: a short form beside a sheet with the visitor's own design on it.
import { ROOT } from "../config.js";
import { area, CLADS, decode, encode, EXTRAS, MODELS, price } from "../domain/home.js";
import { fillBill } from "./bill.js";
import { need } from "./dom.js";
import { drawPlan, sayPlan } from "./plan.js";

export function startForm() {
  const d = decode(location.hash);
  const m = MODELS.find((q) => q.feet === d.feet) ?? MODELS[1];
  drawPlan(d).then((pic) => {
    pic.setAttribute("role", "img");
    pic.setAttribute("aria-label", sayPlan(d));
    need(".sheet-pic").replaceChildren(pic);
  });
  need(".sheet h2").textContent = `${m.name} in ${CLADS[d.clad].name.toLowerCase()}`;
  need(".sheet-line").textContent =
    `${area(d.feet)} sq ft. ${[...d.extras.map((e) => EXTRAS[e].name)].join(", ") || "No extras"}.`;
  fillBill(need("[data-sheet]"), price(d.feet, d.clad, d.extras));
  need(".sheet-edit").setAttribute("href", `${ROOT}design/#${encode(d)}`);
  need(".sheet-print").addEventListener("click", () => print());

  const form = /** @type {HTMLFormElement} */ (need(".start-form"));
  const field = (/** @type {string} */ n) =>
    /** @type {HTMLInputElement} */ (form.elements.namedItem(n));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    /** @type {Record<string,string>} */
    const bad = {};
    if (field("address").value.trim().length < 5)
      bad.address = "We need a street and a city to look up the lot.";
    if (field("name").value.trim().length < 2) bad.name = "Tell us what to call you.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(field("email").value.trim()))
      bad.email = "That email is missing something, like name@example.com.";
    for (const k of ["address", "name", "email"]) {
      need(`#e-${k}`).textContent = bad[k] ?? "";
      field(k).setAttribute("aria-invalid", String(k in bad));
      if (bad[k]) field(k).setAttribute("aria-describedby", `e-${k}`);
      else field(k).removeAttribute("aria-describedby");
    }
    const first = Object.keys(bad)[0];
    if (first) return field(first).focus();
    need(".start").hidden = true;
    const t = need(".thanks");
    t.hidden = false;
    scrollTo(0, 0);
    need("h2", t).focus();
  });
}
