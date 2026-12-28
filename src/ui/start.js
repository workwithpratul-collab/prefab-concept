// The last page: four short steps beside a sheet with the visitor's own design on it.
import { ROOT, still } from "../config.js";
import { note, noted, readLeads, saveLeads } from "../data/store.js";
import { area, CLADS, decode, encode, EXTRAS, MODELS, price } from "../domain/home.js";
import { OWN, PAY, WHEN, WHO } from "../domain/leads.js";
import { fillBill } from "./bill.js";
import { all, el, need } from "./dom.js";
import { tick } from "./feel.js";
import { drawPlan, sayPlan } from "./plan.js";

const STEPS = ["who", "when", "house", "you"];
/** What somebody gets told straight away, because waiting for a call to hear it helps nobody. */
const HINTS = /** @type {Record<string,string>} */ ({
  buying: "We can draw and price it now, and visit once you have the keys.",
  loan: "Worth asking your lender now. We send them drawings and a price they can work with.",
  unsure: "Most people borrow against their house. We bring a one-page guide to the visit.",
  savings: "Good. You pay in stages: permit, factory, and the day it lands.",
});

export function startForm() {
  const d = decode(location.hash || noted("design"));
  const m = MODELS.find((q) => q.feet === d.feet) ?? MODELS[1];
  const code = encode(d);
  note("design", code);
  drawPlan(d).then((pic) => {
    pic.setAttribute("role", "img");
    pic.setAttribute("aria-label", sayPlan(d));
    need(".sheet-pic").replaceChildren(pic);
  });
  need(".sheet h2").textContent = `${m.name} in ${CLADS[d.clad].name.toLowerCase()}`;
  need(".sheet-line").textContent =
    `${area(d.feet)} sq ft. ${[...d.extras.map((e) => EXTRAS[e].name)].join(", ") || "No extras"}.`;
  const fits = noted("fits");
  need(".sheet-fits").hidden = !fits;
  need(".sheet-fits").textContent = `Your yard: ${fits}`;
  fillBill(need("[data-sheet]"), price(d.feet, d.clad, d.extras));
  for (const a of [need(".sheet-edit"), need(".thanks-design")])
    a.setAttribute("href", `${ROOT}design/#${code}`);
  need(".sheet-print").addEventListener("click", () => print());

  const form = /** @type {HTMLFormElement} */ (need(".start-form"));
  const back = need(".start-back", form);
  const field = (/** @type {string} */ n) =>
    /** @type {HTMLInputElement} */ (form.elements.namedItem(n));
  const picked = (/** @type {string} */ n) => String(new FormData(form).get(n) ?? "");
  let at = 0;

  /** @param {number} n @param {boolean} [focus] */
  const go = (n, focus = true) => {
    at = n;
    for (const q of all(".q", form)) q.hidden = q.dataset.q !== STEPS[at];
    all(".folds i", form).forEach((f, i) => f.classList.toggle("on", i <= at));
    need(".start-at", form).textContent = `Step ${at + 1} of ${STEPS.length}`;
    need(".start-lead", form).hidden = at > 0;
    back.hidden = at === 0;
    if (!focus) return;
    const legend = need("legend", need(`[data-q="${STEPS[at]}"]`, form));
    legend.focus({ preventScroll: true });
    if (form.getBoundingClientRect().top < -40) scrollTo(0, 0);
  };

  /** Choices that answer with one tap. Arrow keys only choose; Enter moves on.
   * @param {HTMLElement} box @param {string} name @param {Record<string,string>} words @param {boolean} pics @param {boolean} moves */
  const choices = (box, name, words, pics, moves) => {
    for (const [id, text] of Object.entries(words)) {
      const l = el("label");
      const i = el("input");
      i.type = "radio";
      i.name = name;
      i.value = id;
      l.append(i);
      if (pics) {
        const p = el("img");
        p.src = `${ROOT}who/${id}.webp`;
        p.alt = "";
        p.width = 560;
        p.height = 400;
        l.append(p);
      }
      l.append(el("span", "", text));
      box.append(l);
      if (!moves) continue;
      l.addEventListener("click", (e) => {
        if (!e.detail) return;
        tick();
        setTimeout(() => go(at + 1), still ? 60 : 340); // the corner folds over first
      });
      i.addEventListener("keydown", (e) => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        i.checked = true;
        go(at + 1);
      });
    }
  };
  choices(need('[data-q="who"] .tiles', form), "who", WHO, true, true);
  choices(need('[data-q="when"] .lines', form), "when", WHEN, false, true);
  choices(need('[data-pick="own"]', form), "own", OWN, false, false);
  choices(need('[data-pick="pay"]', form), "pay", PAY, false, false);
  need('[data-q="house"]', form).addEventListener("change", () => {
    need(".hint", form).textContent =
      picked("own") === "buying" ? HINTS.buying : (HINTS[picked("pay")] ?? "");
  });
  need("[data-next]", form).addEventListener("click", () => go(at + 1));
  back.addEventListener("click", () => go(at - 1));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (STEPS[at] !== "you") return;
    /** @type {Record<string,string>} */
    const bad = {};
    if (field("address").value.trim().length < 5)
      bad.address = "We need a street and a city to look up the lot.";
    if (field("name").value.trim().length < 2) bad.name = "Tell us what to call you.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(field("email").value.trim()))
      bad.email = "That email is missing something, like name@example.com.";
    const digits = field("phone").value.replace(/\D/g, "");
    if (digits && digits.replace(/^1/, "").length !== 10)
      bad.phone = "That number needs 10 digits, or leave it empty.";
    for (const k of ["address", "name", "email", "phone"]) {
      need(`#e-${k}`).textContent = bad[k] ?? "";
      field(k).setAttribute("aria-invalid", String(k in bad));
      if (bad[k]) field(k).setAttribute("aria-describedby", `e-${k}`);
      else field(k).removeAttribute("aria-describedby");
    }
    const first = Object.keys(bad)[0];
    if (first) return field(first).focus();
    const now = Date.now();
    saveLeads([
      {
        id: `w${now}`,
        name: field("name").value.trim(),
        address: field("address").value.trim(),
        email: field("email").value.trim(),
        phone: field("phone").value.trim(),
        who: /** @type {keyof typeof WHO} */ (picked("who") || "parents"),
        when: /** @type {keyof typeof WHEN} */ (picked("when") || "plan"),
        own: /** @type {keyof typeof OWN} */ (picked("own") || "yes"),
        pay: /** @type {keyof typeof PAY} */ (picked("pay") || "unsure"),
        design: code,
        fits: fits || undefined,
        stage: "new",
        at: now,
      },
      ...readLeads(),
    ]);
    need(".start").hidden = true;
    const t = need(".thanks");
    t.hidden = false;
    scrollTo(0, 0);
    tick(20);
    // The paper home folds itself up once more, now for them.
    const film = /** @type {HTMLVideoElement} */ (need(".thanks-film", t));
    film.poster = `${ROOT}home/paper.webp`;
    if (!still) {
      film.src = `${ROOT}home/land-t.mp4`;
      film.play().catch(() => {});
    }
    need("h2", t).focus();
  });
  go(0, false);
}
