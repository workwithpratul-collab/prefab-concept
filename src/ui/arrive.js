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
  const real = picture(`${dir}cedar.webp`);
  const done = () => {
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
    view = new Blend(
      canvas,
      s === "d" ? { x: 0.35, y: 0.2 } : { x: 0.5, y: 0.6 },
      0.03,
      s === "d" ? 0.075 : 0,
    );
  } catch {
    const i = await real;
    i.className = "arrive-flat";
    i.alt = "";
    canvas.replaceWith(i);
    return done();
  }
  if (html.classList.contains("seen") || scrollY > 40) {
    view.put("a", await real);
    return done();
  }
  const paper = picture(`${dir}paper.webp`);
  const map = picture(`${dir}map.webp`);
  const film = document.createElement("video");
  film.muted = true;
  film.playsInline = true;
  film.preload = "auto";
  film.src = `${ROOT}home/paper-${s}.mp4`;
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
