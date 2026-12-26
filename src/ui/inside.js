// Scrolling lifts the roof. When it is off, three rooms can be stepped into.
import { ROOT, shape } from "../config.js";
import { ROOMS } from "../data/words.js";
import spots from "../data/rooms.json";
import { all, clamp, need } from "./dom.js";
import { Frames } from "./frames.js";
import { hold, ScrollTrigger } from "./motion.js";

/** @param {HTMLElement} root */
export function startInside(root) {
  const s = shape();
  const rooms = need(".rooms", root);
  const place = () => {
    const f = film.fit();
    const side = s === "t" ? 0.17 : 0.1;
    for (const b of all(".room", rooms)) {
      const [x, y] = spots[s][/** @type {"liv"|"kitchen"|"bed"} */ (b.dataset.room)];
      b.style.left = `${clamp((x - f[0]) / f[2], side, 1 - side) * 100}%`;
      b.style.top = `${clamp((y - f[1]) / f[3], 0.12, 0.88) * 100}%`;
    }
  };
  const film = new Frames(
    /** @type {HTMLCanvasElement} */ (need("canvas", root)),
    (i) => `${ROOT}open/${s}/${String(i).padStart(2, "0")}.webp`,
    40,
    {
      focus: s === "d" ? { x: 0.5, y: 0.55 } : { x: 0.5, y: 0.4 },
      onfirst: place,
    },
  );
  addEventListener("resize", () => requestAnimationFrame(place));
  ScrollTrigger.create({
    trigger: root,
    start: "top top",
    end: "bottom bottom",
    onUpdate: (t) => {
      const p = clamp((t.progress - 0.06) / 0.62);
      film.at(p);
      const open = p > 0.97;
      root.classList.toggle("open", open);
      rooms.inert = !open;
    },
  });

  const box = /** @type {HTMLDialogElement} */ (need("dialog.look"));
  const pic = /** @type {HTMLImageElement} */ (need("img", box));
  for (const b of all(".room", rooms))
    b.addEventListener("click", () => {
      const r = ROOMS[/** @type {keyof typeof ROOMS} */ (b.dataset.room)];
      const at = b.getBoundingClientRect();
      box.style.setProperty("--x", `${at.x + at.width / 2}px`);
      box.style.setProperty("--y", `${at.y + at.height / 2}px`);
      pic.src = `${ROOT}room/${b.dataset.room}.webp`;
      pic.alt = r.alt;
      need("h2", box).textContent = r.name;
      need("p", box).textContent = r.text;
      box.showModal();
      hold(true);
    });
  need("button", box).addEventListener("click", () => box.close());
  box.addEventListener("close", () => hold(false));
}
