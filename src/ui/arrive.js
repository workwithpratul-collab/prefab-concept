// The first screen: a square of paper unfolds four times, stands up as a house, and turns real from the middle out.
import { ROOT, shape, still } from "../config.js";
import { Blend } from "./blend.js";
import { need, picture } from "./dom.js";

/** @param {HTMLElement} root */
export async function startArrive(root) {
  const html = document.documentElement;
  const canvas = /** @type {HTMLCanvasElement} */ (need("canvas", root));
  const s = shape();
  root.dataset.shape = s;
  const dir = `${ROOT}home/${s}/`;
  const real = picture(`${dir}land.webp`);
  /** @type {Blend|null} */
  let live = null;
  const done = () => {
    dusk(root, dir, () => live);
    root.classList.add("real");
    html.classList.add("shown");
    try {
      sessionStorage.seen = "1";
    } catch {
      // Private windows may refuse. The film simply plays again.
    }
  };
  /** @type {Blend} */
  let view;
  try {
    view = new Blend(canvas, s === "d" ? { x: 0.42, y: 0.3 } : { x: 0.5, y: 0.5 }, 0.03);
  } catch {
    const i = await real;
    i.className = "arrive-flat";
    i.alt = "";
    canvas.replaceWith(i);
    return done();
  }
  live = view;
  if (html.classList.contains("seen") || scrollY > 40) {
    view.put("a", await real);
    return done();
  }
  const paper = picture(`${dir}land-paper.webp`);
  const map = picture(`${dir}land-map.webp`);
  const film = document.createElement("video");
  film.muted = true;
  film.playsInline = true;
  film.preload = "auto";
  film.src = `${ROOT}home/land-${s}.mp4`;
  const played = await film.play().then(
    () => true,
    () => false,
  );
  if (played)
    await new Promise((ok) => {
      const stop = setTimeout(ok, 9000, null);
      const step = () => {
        if (film.readyState >= 2) view.put("a", film);
        // A visitor who scrolls is not kept waiting.
        if (film.ended || scrollY > 60) return (clearTimeout(stop), ok(null));
        requestAnimationFrame(step);
      };
      step();
    });
  const [p, m, r] = await Promise.all([paper, map, real]);
  view.put("a", p);
  view.put("m", m);
  html.classList.add("shown");
  await view.lay(r, still ? 0 : 2.4, "power2.inOut");
  done();
}

/** Day and night, spreading out from the house. @param {HTMLElement} root @param {string} dir @param {()=>Blend|null} get */
function dusk(root, dir, get) {
  const b = /** @type {HTMLButtonElement} */ (need(".dusk", root));
  let night = false;
  b.addEventListener("click", async () => {
    b.disabled = true;
    try {
      const [pic, map] = await Promise.all([
        picture(`${dir}land${night ? "" : "-eve"}.webp`),
        picture(`${dir}land-map.webp`),
      ]);
      night = !night;
      root.classList.toggle("night", night);
      document.documentElement.classList.toggle("dark-top", night);
      b.setAttribute("aria-pressed", String(night));
      const view = get();
      if (view) {
        view.put("m", map);
        await view.lay(pic, still ? 0 : 1.5, "power2.inOut");
      } else /** @type {HTMLImageElement} */ (need(".arrive-flat", root)).src = pic.src;
    } catch {
      // Without the second picture the first one simply stays.
    }
    b.disabled = false;
  });
}
