// Inner pages: the shared parts, then only what this page needs.
import { startPage } from "./ui/chrome.js";
import "./styles/pages.css";
import { startBills } from "./ui/bill.js";
import { all, need } from "./ui/dom.js";

startPage();
startBills();
const at = document.body.dataset.at;
if (at === "design") import("./ui/design.js").then((m) => m.startDesign());
if (at === "lot") import("./ui/lot.js").then((m) => m.startLot());
if (at === "prices") import("./ui/prices.js").then((m) => m.startPrices());
if (at === "start") import("./ui/start.js").then((m) => m.startForm());
if (at === "office") import("./ui/office.js").then((m) => m.startOffice());
if (at === "how") import("./ui/crane.js").then((m) => m.startCrane(need("#crane")));

for (const b of all(".model-flip"))
  b.addEventListener("click", () => {
    const on = b.getAttribute("aria-pressed") !== "true";
    b.setAttribute("aria-pressed", String(on));
    b.textContent = on ? "Put the roof back" : "Take the roof off";
    b.parentElement?.classList.toggle("off", on);
  });
for (const b of all(".ask button"))
  b.addEventListener("click", () => {
    const on = b.getAttribute("aria-expanded") !== "true";
    b.setAttribute("aria-expanded", String(on));
    need(`#${b.getAttribute("aria-controls")}`).inert = !on;
  });
