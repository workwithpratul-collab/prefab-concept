// The roof lifts and three rooms can be stepped into. Wide screens lift it by scrolling, phones with one tap.
import { ROOT, shape, still } from "../config.js";
import { ROOMS } from "../data/words.js";
import spots from "../data/rooms.json";
import { all, clamp, el, need } from "./dom.js";
import { Around } from "./around.js";
import { tick } from "./feel.js";
import { Frames } from "./frames.js";
import { gsap, hold, ScrollTrigger } from "./motion.js";

/** @param {HTMLElement} root */
export function startInside(root) {
  const s = shape();
  root.dataset.mode = s === "t" ? "tap" : "scroll";
  const rooms = need(".rooms", root);
  const place = () => {
    const f = film.fit();
    const side = s === "t" ? 0.17 : 0.1;
    for (const b of all(".room", rooms)) {
      const [x, y] = spots[s][/** @type {keyof typeof ROOMS} */ (b.dataset.room)];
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
  const show = (/** @type {number} */ p) => {
    film.at(p);
    const open = p > 0.97;
    root.classList.toggle("open", open);
    rooms.inert = !open;
  };
  if (s === "d")
    ScrollTrigger.create({
      trigger: root,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (t) => show(clamp((t.progress - 0.06) / 0.62)),
    });
  else {
    const v = { p: 0 };
    let off = false;
    const b = el("button", "fold-button sun lift", "Take the roof off");
    b.type = "button";
    b.addEventListener("click", () => {
      off = !off;
      b.textContent = off ? "Put the roof back" : "Take the roof off";
      gsap.to(v, {
        p: off ? 1 : 0,
        duration: still ? 0 : 2.1,
        ease: "power2.inOut",
        overwrite: true,
        onUpdate: () => show(v.p),
      });
    });
    need(".pin", root).append(b);
  }

  const box = /** @type {HTMLDialogElement} */ (need("dialog.look"));
  const names = /** @type {(keyof typeof ROOMS)[]} */ (Object.keys(ROOMS));
  const tabs = need(".look-rooms", box);
  /** @type {Around|null} */
  let view = null;
  let turn = 0;
  /** @param {keyof typeof ROOMS} id @param {boolean} [walk] true when coming from another room */
  const enter = async (id, walk = false) => {
    const r = ROOMS[id];
    const me = ++turn;
    need("h2", box).textContent = r.name;
    need("p", box).textContent = r.text;
    all("button", tabs).forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.room === id)),
    );
    view ??= new Around(need(".look-view", box), { label: "Inside the home", low: -50, high: 45 });
    view.canvas.setAttribute("aria-label", `${r.name}. Use the arrow keys to look around`);
    const same = here === r.view;
    here = r.view;
    if (same && walk) return view.turn(r.yaw, r.pitch);
    const veil = view.canvas;
    if (walk && !still)
      await veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: "forwards" })
        .finished;
    await view.show(`around/${r.view}`);
    if (me !== turn) return;
    Object.assign(view, { yaw: r.yaw - (still ? 0 : 24), pitch: r.pitch, touched: false });
    view.speed = { yaw: 0, pitch: 0 };
    view.draw();
    veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: still ? 0 : 420, fill: "forwards" });
    box.classList.add("ready");
    view.turn(r.yaw, r.pitch);
  };
  let here = "";
  for (const id of names) {
    const b = el(
      "button",
      "",
      ROOMS[id].name.replace("The deck at dusk", "Deck").replace(" room", ""),
    );
    b.type = "button";
    b.dataset.room = id;
    b.addEventListener("click", () => {
      tick();
      enter(id, true);
    });
    tabs.append(b);
  }
  for (const b of all(".room", rooms))
    b.addEventListener("click", () => {
      const at = b.getBoundingClientRect();
      box.style.setProperty("--x", `${at.x + at.width / 2}px`);
      box.style.setProperty("--y", `${at.y + at.height / 2}px`);
      box.showModal();
      hold(true);
      here = "";
      enter(/** @type {keyof typeof ROOMS} */ (b.dataset.room));
    });
  need(".look-back", box).addEventListener("click", () => box.close());
  box.addEventListener("close", () => hold(false));
}
