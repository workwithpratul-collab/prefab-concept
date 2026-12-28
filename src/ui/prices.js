// One size, one bill, and a plain sum for a month of it.
import { dollars, MODELS, monthly, price } from "../domain/home.js";
import { fillBill } from "./bill.js";
import { all, el, need } from "./dom.js";
import { roll } from "./feel.js";

export function startPrices() {
  let feet = 40;
  const form = /** @type {HTMLFormElement} */ (need(".loan"));
  const bill = need(".bill");
  const show = () => {
    const total = price(feet);
    fillBill(bill, total);
    const f = new FormData(form);
    const n = (/** @type {string} */ k) => Number(f.get(k));
    const borrow = total * (1 - n("down") / 100);
    const m = monthly(borrow, n("rate"), n("years"));
    need('[data-for="down"]').textContent = `${dollars(total - borrow)} (${n("down")}%)`;
    need('[data-for="rate"]').textContent = `${n("rate")}%`;
    need('[data-for="years"]').textContent = String(n("years"));
    need('[data-for="rent"]').textContent = `${dollars(n("rent"))} a month`;
    const left = m - n("rent");
    roll(need(".loan-out .num"), dollars(Math.abs(left)));
    need(".loan-line").textContent =
      left >= 0
        ? n("rent")
          ? "a month, after the rent"
          : "a month"
        : "a month left over, before costs";
    all("button", need(".p-feet")).forEach((b) =>
      b.setAttribute("aria-pressed", String(Number(b.dataset.feet) === feet)),
    );
  };
  for (const m of MODELS) {
    const b = el("button", "", `${m.feet} ft, ${m.beds ? `${m.beds} bed` : "studio"}`);
    b.type = "button";
    b.dataset.feet = String(m.feet);
    b.addEventListener("click", () => {
      feet = m.feet;
      show();
    });
    need(".p-feet").append(b);
  }
  form.addEventListener("input", show);
  form.addEventListener("submit", (e) => e.preventDefault());
  show();
}
