// Fireflies over the evening lawn. They are shy: they drift away from a hand and come back.
import { still } from "../config.js";
import { clamp } from "./dom.js";

/** @param {HTMLElement} root @returns {(on:boolean)=>void} */
export function startFireflies(root) {
  if (still) return () => {};
  const c = document.createElement("canvas");
  c.className = "fireflies";
  c.setAttribute("aria-hidden", "true");
  root.querySelector("canvas, img")?.after(c);
  const g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
  // One soft glow, painted once and stamped many times.
  const dot = document.createElement("canvas");
  dot.width = dot.height = 64;
  const d = /** @type {CanvasRenderingContext2D} */ (dot.getContext("2d"));
  const r = d.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,250,205,1)");
  r.addColorStop(0.12, "rgba(249,224,110,.95)");
  r.addColorStop(0.4, "rgba(243,203,69,.24)");
  r.addColorStop(1, "rgba(243,203,69,0)");
  d.fillStyle = r;
  d.fillRect(0, 0, 64, 64);

  const small = innerWidth < 700;
  const [top, low] = small ? [0.44, 0.76] : [0.5, 0.98];
  const flies = Array.from({ length: small ? 30 : 60 }, () => ({
    x: Math.random(),
    y: top + Math.random() * (low - top),
    a: Math.random() * 6.3,
    p: Math.random() * 6.3,
    s: 0.6 + Math.random() * 0.9,
    dx: 0,
    dy: 0,
  }));
  const hand = { x: -1e4, y: -1e4 };
  root.addEventListener("pointermove", (e) => {
    const b = c.getBoundingClientRect();
    [hand.x, hand.y] = [e.clientX - b.x, e.clientY - b.y];
  });
  root.addEventListener("pointerleave", () => (hand.x = -1e4));
  let on = false;
  let seen = 0;
  let live = false;
  let going = false;
  let last = 0;
  const step = (/** @type {number} */ t) => {
    const dt = clamp((t - last) / 1000, 0, 0.05);
    last = t;
    seen = clamp(seen + (on ? dt : -dt * 2.4));
    const k = Math.min(1.5, devicePixelRatio || 1);
    const { clientWidth: w, clientHeight: h } = c;
    const [W, H] = [Math.round(w * k), Math.round(h * k)];
    if (c.width !== W || c.height !== H) [c.width, c.height] = [W, H];
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, w, h);
    if (!live || document.hidden || (!on && seen === 0)) return (going = false);
    requestAnimationFrame(step);
    g.globalCompositeOperation = "lighter";
    for (const f of flies) {
      f.a += (Math.sin(t / 1300 + f.p * 3) * 1.4 + (Math.random() - 0.5) * 2) * dt;
      const x = f.x * w;
      const y = f.y * h;
      const far = Math.hypot(x - hand.x, y - hand.y);
      if (far < 110) {
        f.dx += ((x - hand.x) / (far + 6)) * (110 - far) * dt * 9;
        f.dy += ((y - hand.y) / (far + 6)) * (110 - far) * dt * 9;
      }
      f.dx *= 1 - dt * 2.2;
      f.dy *= 1 - dt * 2.2;
      f.x = (f.x + ((Math.cos(f.a) * 16 * f.s + f.dx) * dt) / w + 1) % 1;
      f.y = clamp(f.y + ((Math.sin(f.a) * 10 * f.s + f.dy) * dt) / h, top, low);
      // Each one glows for a moment, then rests, as real ones do.
      const glow = Math.max(0, Math.sin(t / 900 + f.p * 4)) ** 1.6;
      const size = (16 + (22 * (f.y - top)) / (low - top)) * f.s;
      g.globalAlpha = glow * seen * 0.95;
      g.drawImage(dot, x - size, y - size, size * 2, size * 2);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
  };
  const wake = () => {
    if (going || !live || (!on && seen === 0)) return;
    going = true;
    last = performance.now();
    requestAnimationFrame(step);
  };
  new IntersectionObserver(([e]) => {
    live = e.isIntersecting;
    wake();
  }).observe(c);
  return (v) => {
    on = v;
    wake();
  };
}
