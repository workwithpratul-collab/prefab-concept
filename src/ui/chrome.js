// What every page shares: header, menu and smooth scrolling.
import "@fontsource-variable/familjen-grotesk/wght.css";
import "../styles/base.css";
import "../styles/parts.css";
import { all, need } from "./dom.js";
import { hold, startMotion } from "./motion.js";

export function startPage() {
  startMotion();
  const top = need("[data-top]");
  const menu = need("#menu");
  const button = need(".menu-button");
  const tall = document.body.dataset.hero === undefined ? 0.02 : Number(document.body.dataset.hero);
  let last = scrollY;
  const onScroll = () => {
    const y = scrollY;
    if (Math.abs(y - last) > 6) {
      top.classList.toggle("away", y > last && y > 240 && !menu.classList.contains("open"));
      last = y;
    }
    top.classList.toggle("solid", y > innerHeight * tall && !menu.classList.contains("open"));
  };
  const set = (/** @type {boolean} */ open) => {
    menu.classList.toggle("open", open);
    menu.inert = !open;
    need("#main").inert = open;
    button.setAttribute("aria-expanded", String(open));
    button.textContent = open ? "Close" : "Menu";
    hold(open);
    onScroll();
    if (open) menu.querySelector("a")?.focus({ preventScroll: true });
    else button.focus({ preventScroll: true });
  };
  button.addEventListener("click", () => set(!menu.classList.contains("open")));
  addEventListener(
    "keydown",
    (e) => e.key === "Escape" && menu.classList.contains("open") && set(false),
  );
  all("a", menu).forEach((a) => a.addEventListener("click", () => set(false)));
  matchMedia("(min-width: 70.01rem)").addEventListener(
    "change",
    (e) => e.matches && menu.classList.contains("open") && set(false),
  );
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}
