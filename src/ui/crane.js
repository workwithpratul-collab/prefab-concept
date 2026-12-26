// Delivery morning. Scroll moves the crane; the clock on the wall moves with it.
import { ROOT, shape } from "../config.js";
import { MORNING } from "../data/words.js";
import { clamp, need } from "./dom.js";
import { Frames } from "./frames.js";
import { ScrollTrigger } from "./motion.js";

/** @param {HTMLElement} root */
export function startCrane(root) {
  const s = shape();
  const jump = s === "t" ? 2 : 1;
  const film = new Frames(
    /** @type {HTMLCanvasElement} */ (need("canvas", root)),
    (i) => `${ROOT}crane/${s}/${String(i * jump).padStart(3, "0")}.webp`,
    s === "t" ? 54 : 108,
  );
  const time = need(".crane-time", root);
  const text = need(".crane-text", root);
  let now = -1;
  const show = (/** @type {number} */ p) => {
    film.at(p);
    const i = MORNING.findLastIndex((m) => p >= m.t);
    if (i === now) return;
    now = i;
    time.textContent = MORNING[i].time;
    text.textContent = MORNING[i].text;
    root.dataset.step = String(i);
  };
  ScrollTrigger.create({
    trigger: root,
    start: "top top",
    end: "bottom bottom",
    onUpdate: (t) => show(clamp((t.progress - 0.03) / 0.88)),
  });
  show(0);
}
