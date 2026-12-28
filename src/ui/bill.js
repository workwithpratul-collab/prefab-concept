// The price as a folded sheet of paper: five strips that open to show what is in them.
import { breakdown, dollars, price } from "../domain/home.js";
import { all, el } from "./dom.js";
import { roll } from "./feel.js";

/** @param {HTMLElement} box @param {number} total */
export function fillBill(box, total) {
  const rows = breakdown(total);
  if (box.children.length) {
    all(".strip", box).forEach((s, i) => {
      const c = s.querySelector(".strip-cost");
      if (c instanceof HTMLElement) roll(c, dollars(rows[i].cost));
    });
    const t = box.querySelector(".bill-total span");
    if (t instanceof HTMLElement) roll(t, dollars(total));
    return;
  }
  rows.forEach((r, i) => {
    const s = el("div", "strip");
    const b = el("button", "strip-top");
    b.type = "button";
    b.style.setProperty("--share", String(r.share));
    b.setAttribute("aria-expanded", String(i === 0));
    b.append(el("span", "strip-name", r.name), el("span", "strip-cost num", dollars(r.cost)));
    const more = el("div", "strip-more");
    more.id = `strip-${box.dataset.bill ?? "x"}-${i}`;
    more.append(el("p", "", r.text));
    b.setAttribute("aria-controls", more.id);
    more.inert = i !== 0;
    b.addEventListener("click", () => {
      const open = b.getAttribute("aria-expanded") !== "true";
      b.setAttribute("aria-expanded", String(open));
      more.inert = !open;
    });
    s.append(b, more);
    box.append(s);
  });
  const t = el("p", "bill-total", "All of it, for the home on this page ");
  t.append(el("span", "num", dollars(total)));
  box.append(t);
}
export function startBills() {
  for (const box of all("[data-bill]")) fillBill(box, price(Number(box.dataset.bill)));
}
