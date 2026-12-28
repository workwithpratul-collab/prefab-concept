// Delivery morning. On a wide screen scrolling moves the crane.
// On a phone it is a short film: it starts when you reach it, and the strip under it is the clock.
import { ROOT, shape, still } from "../config.js";
import { MORNING } from "../data/words.js";
import { clamp, el, near, need } from "./dom.js";
import { Frames } from "./frames.js";
import { ScrollTrigger } from "./motion.js";

const SECONDS = 10;

/** @param {HTMLElement} root */
export function startCrane(root) {
  const time = need(".crane-time", root);
  const text = need(".crane-text", root);
  let now = -1;
  const say = (/** @type {number} */ p) => {
    const i = MORNING.findLastIndex((m) => p >= m.t);
    if (i === now) return;
    now = i;
    time.textContent = MORNING[i].time;
    text.textContent = MORNING[i].text;
    root.dataset.step = String(i);
  };
  say(0);
  const canvas = /** @type {HTMLCanvasElement} */ (need("canvas", root));
  if (shape() === "t") return byHand(root, canvas, say);

  root.dataset.mode = "scroll";
  const film = new Frames(canvas, (i) => `${ROOT}crane/d/${String(i).padStart(3, "0")}.webp`, 108);
  ScrollTrigger.create({
    trigger: root,
    start: "top top",
    end: "bottom bottom",
    onUpdate: (t) => {
      const p = clamp((t.progress - 0.03) / 0.88);
      film.at(p);
      say(p);
    },
  });
}

/** The phone version: a small film with a play button and a time strip.
 * @param {HTMLElement} root @param {HTMLCanvasElement} canvas @param {(p:number)=>void} say */
function byHand(root, canvas, say) {
  root.dataset.mode = "tap";
  const film = el("video");
  film.muted = true;
  film.playsInline = true;
  film.preload = "none";
  film.poster = `${ROOT}crane/phone.webp`;
  film.src = `${ROOT}crane/phone.mp4`;
  film.setAttribute("aria-label", canvas.getAttribute("aria-label") ?? "");
  canvas.replaceWith(film);
  near(film, () => (film.preload = "auto"), "900px");

  const bar = el("div", "crane-bar");
  const play = el("button", "crane-play");
  play.type = "button";
  const range = el("input");
  range.type = "range";
  range.min = "0";
  range.max = "100";
  range.value = "0";
  range.setAttribute("aria-label", "Time of the morning");
  bar.append(play, range);
  need(".crane-now", root).append(bar);

  let p = 0;
  let going = false;
  let last = 0;
  const put = () => {
    say(p);
    range.value = String(Math.round(p * 100));
    range.style.setProperty("--p", `${p * 100}%`);
    range.setAttribute(
      "aria-valuetext",
      `${need(".crane-time", root).textContent}. ${need(".crane-text", root).textContent}`,
    );
    const word = going ? "Pause" : p >= 1 ? "Play again" : "Play";
    play.setAttribute("aria-label", word);
    play.dataset.is = going ? "on" : p >= 1 ? "end" : "off";
  };
  const seek = () => {
    if (film.duration) film.currentTime = p * film.duration;
  };
  const stop = () => {
    going = false;
    film.pause();
    put();
  };
  const step = (/** @type {number} */ t) => {
    if (!going) return;
    const gap = clamp(t - last, 0, 100);
    last = t;
    if (!film.paused && film.duration) p = film.currentTime / film.duration;
    else {
      // The film may be refused, for example in a phone's battery saver. The clock then moves it along.
      p += gap / (SECONDS * 1000);
      seek();
    }
    if (p >= 0.995 || film.ended) {
      p = 1;
      return stop();
    }
    put();
    requestAnimationFrame(step);
  };
  const start = () => {
    if (p >= 1) p = 0;
    seek();
    going = true;
    film.play().catch(() => {});
    last = performance.now();
    put();
    requestAnimationFrame(step);
  };
  play.addEventListener("click", () => (going ? stop() : start()));
  range.addEventListener("input", () => {
    p = Number(range.value) / 100;
    stop();
    seek();
  });
  put();
  // Starts once by itself, and rests whenever it is off the screen.
  let began = still;
  new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting && !began) {
        began = true;
        start();
      } else if (!e.isIntersecting && going) stop();
    },
    { threshold: 0.55 },
  ).observe(root);
}
