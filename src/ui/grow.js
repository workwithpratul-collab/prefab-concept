// Pull the end wall and the home gets longer. The picture, the rooms and the price follow your hand.
import { ROOT, shape } from "../config.js";
import { area, dollars, MAX, MIN, modelAt, MODELS, price } from "../domain/home.js";
import ends from "../data/ends.json";
import { all, clamp, el, need } from "./dom.js";
import { Frames } from "./frames.js";
import { roll, tick } from "./feel.js";
import { gsap } from "./motion.js";
import { startTape } from "./tape.js";
import { still } from "../config.js";

const COUNT = 46;

/** @param {HTMLElement} root */
export function startGrow(root) {
  const s = shape();
  const pull = need(".grow-pull", root);
  // The picture ends where the facts begin, so the whole home fits on a phone.
  const foot = need(".grow-foot", root);
  const room = () => root.style.setProperty("--foot", `${foot.offsetHeight}px`);
  const film = new Frames(
    /** @type {HTMLCanvasElement} */ (need("canvas", root)),
    (i) => `${ROOT}grow/${s}/${String(i).padStart(2, "0")}.webp`,
    COUNT,
    {
      focus: s === "d" ? { x: 0.5, y: 0.6 } : { x: 0.5, y: 0.3 },
      onfirst: () => place(),
    },
  );
  const tape = startTape(root, () => film.fit());
  const now = { feet: MIN };
  let foot0 = MIN;
  const stops = need(".grow-stops", root);
  const track = ends[s];

  /** Where the handle belongs on screen: the foot of the end wall. */
  const place = () => {
    const k = (clamp(now.feet, MIN, MAX) - MIN) / (MAX - MIN);
    const i = k * (track.length - 1);
    const a = track[Math.floor(i)];
    const b = track[Math.min(track.length - 1, Math.floor(i) + 1)];
    const f = film.fit();
    const x = a[0] + (b[0] - a[0]) * (i % 1);
    const y = a[1] + (b[1] - a[1]) * (i % 1);
    const { clientWidth: w, clientHeight: h } = film.canvas;
    pull.style.left = `${clamp(((x - f[0]) / f[2]) * w, 30, w - pull.offsetWidth * 0.7)}px`;
    pull.style.top = `${clamp((y - f[1]) / f[3], 0.1, 0.9) * h}px`;
    tape(now.feet);
  };
  const show = () => {
    const f = Math.round(now.feet);
    const m = modelAt(f);
    film.at((now.feet - MIN) / (MAX - MIN));
    place();
    if (f !== foot0 && root.classList.contains("held")) tick(4);
    foot0 = f;
    const put = (/** @type {string} */ k, /** @type {string} */ v) =>
      k === "price"
        ? roll(need(`[data-f="${k}"]`, root), v)
        : (need(`[data-f="${k}"]`, root).textContent = v);
    put("feet", `${f} ft`);
    put("area", `${area(f)} sq ft`);
    put("rooms", m.beds ? `${m.beds} bedroom${m.beds > 1 ? "s" : ""}, 1 bath` : "Studio, 1 bath");
    put("price", dollars(price(f)));
    pull.setAttribute("aria-valuenow", String(f));
    pull.setAttribute(
      "aria-valuetext",
      `${f} feet, ${m.beds || "no separate"} bedroom${m.beds === 1 ? "" : "s"}, ${dollars(price(f))}`,
    );
    all("button", stops).forEach((b) =>
      b.setAttribute("aria-pressed", String(Math.abs(Number(b.dataset.feet) - now.feet) < 0.6)),
    );
  };
  /** @param {number} feet @param {number} [seconds] */
  const go = (feet, seconds = 0.9) => {
    root.classList.add("touched");
    gsap.to(now, {
      feet: clamp(feet, MIN, MAX),
      duration: still ? 0 : seconds,
      ease: "power3.out",
      overwrite: true,
      onUpdate: show,
    });
  };
  for (const m of MODELS) {
    const b = el("button", "", `${m.feet} ft`);
    b.type = "button";
    b.dataset.feet = String(m.feet);
    b.setAttribute("aria-label", `${m.name}, ${m.feet} feet`);
    b.addEventListener("click", () => go(m.feet, 1.1));
    stops.append(b);
  }
  /** Homes come in three lengths, so letting go settles on the nearest. */
  const settle = () => {
    const near = MODELS.reduce((a, b) =>
      Math.abs(b.feet - now.feet) < Math.abs(a.feet - now.feet) ? b : a,
    );
    go(near.feet, 0.6);
  };
  pull.addEventListener("pointerdown", (e) => {
    pull.setPointerCapture(e.pointerId);
    root.classList.add("held");
    const x0 = e.clientX;
    const f0 = now.feet;
    const f = film.fit();
    const wide = ((track[track.length - 1][0] - track[0][0]) / f[2]) * root.clientWidth;
    const move = (/** @type {PointerEvent} */ m) =>
      go(f0 + ((m.clientX - x0) / wide) * (MAX - MIN), 0.12);
    pull.addEventListener("pointermove", move);
    pull.addEventListener(
      "lostpointercapture",
      () => (
        pull.removeEventListener("pointermove", move),
        root.classList.remove("held"),
        tick(14),
        settle()
      ),
      { once: true },
    );
  });
  pull.addEventListener("keydown", (e) => {
    const i = MODELS.findIndex((m) => Math.abs(m.feet - now.feet) < 5);
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    go(MODELS[clamp(i + by, 0, 2)].feet);
  });
  new ResizeObserver(() => (room(), requestAnimationFrame(place))).observe(foot);
  addEventListener("resize", () => requestAnimationFrame(place));
  room();
  show();
  // It grows once by itself, so nobody has to guess.
  const o = new IntersectionObserver(
    (e) => {
      if (!e[0].isIntersecting) return;
      o.disconnect();
      if (!root.classList.contains("touched"))
        setTimeout(() => root.classList.contains("touched") || go(40, still ? 0 : 1.6), 500);
    },
    { threshold: 0.6 },
  );
  o.observe(root);
}
