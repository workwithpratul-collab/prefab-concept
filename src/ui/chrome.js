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
  // On the first screen the headline stands where the menu would be, so the menu waits until it has gone.
  const title = document.body.dataset.hero === undefined ? null : need("h1");
  const reach = need("[data-reach]");
  let last = scrollY;
  const onScroll = () => {
    const y = scrollY;
    const open = menu.classList.contains("open");
    const end = title ? title.getBoundingClientRect().bottom + y : innerHeight * 0.02;
    if (title && y > 24 && y < end) top.classList.toggle("away", !open);
    else if (y <= 24) top.classList.remove("away");
    else if (Math.abs(y - last) > 6) top.classList.toggle("away", y > last && y > 240 && !open);
    if (Math.abs(y - last) > 6) last = y;
    reach.classList.toggle(
      "on",
      (title ? document.documentElement.classList.contains("stands") : y > innerHeight * 0.8) &&
        y < document.body.scrollHeight - innerHeight * 1.7 &&
        !open,
    );
    top.classList.toggle("solid", y > 24 && y >= end && !open);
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
  all("a", menu).forEach((a, i) => {
    a.style.setProperty("--i", String(i));
    a.addEventListener("click", () => set(false));
  });
  matchMedia("(min-width: 70.01rem)").addEventListener(
    "change",
    (e) => e.matches && menu.classList.contains("open") && set(false),
  );
  addEventListener("scroll", onScroll, { passive: true });
  // On the home page the bar waits until the opening is over.
  addEventListener("stands", onScroll);
  onScroll();
}
