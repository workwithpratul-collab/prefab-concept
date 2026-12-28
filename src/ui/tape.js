// A tape measure on the grass. It pulls out as the home grows, one mark for every foot.
import { shape } from "../config.js";
import marks from "../data/tape.json";
import { clamp } from "./dom.js";

const NS = "http://www.w3.org/2000/svg";
/** @param {string} tag @param {Element} to @param {string} [cls] */
const add = (tag, to, cls = "") => {
  const n = document.createElementNS(NS, tag);
  if (cls) n.setAttribute("class", cls);
  to.append(n);
  return n;
};

/** @param {HTMLElement} root @param {()=>[number,number,number,number]} fit the part of the picture on show */
export function startTape(root, fit) {
  const svg = add("svg", root, "tape");
  svg.setAttribute("aria-hidden", "true");
  const shade = add("path", svg, "tape-shade");
  const band = add("path", svg, "tape-band");
  const ticks = add("path", svg, "tape-ticks");
  const box = add("path", svg, "tape-box");
  const words = [10, 20, 30, 40, 50].map((n) => {
    const t = add("text", svg);
    t.textContent = String(n);
    return { n, t };
  });
  const list = marks[shape()];
  /** @param {number} feet */
  return (feet) => {
    const f = fit();
    const canvas = /** @type {HTMLElement} */ (root.querySelector("canvas"));
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.style.height = `${h}px`;
    /** @param {number} at in feet @param {number} across 0 is the edge near the home, 1 the far one @returns {[number,number]} */
    const spot = (at, across) => {
      const i = clamp(at, 0, 54);
      const a = list[Math.floor(i)];
      const b = list[Math.min(54, Math.floor(i) + 1)];
      const m = (/** @type {number} */ k) => a[k] + (b[k] - a[k]) * (i % 1);
      const x = m(0) + (m(2) - m(0)) * across;
      const y = m(1) + (m(3) - m(1)) * across;
      return [((x - f[0]) / f[2]) * w, ((y - f[1]) / f[3]) * h];
    };
    const p = (/** @type {[number,number]} */ q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
    const strip = `M${p(spot(0, 0))}L${p(spot(feet, 0))}L${p(spot(feet, 1))}L${p(spot(0, 1))}Z`;
    band.setAttribute("d", strip);
    shade.setAttribute("d", strip);
    let d = "";
    for (let i = 1; i < feet; i++)
      d += `M${p(spot(i, 0))}L${p(spot(i, i % 10 ? (i % 5 ? 0.34 : 0.6) : 1))}`;
    ticks.setAttribute("d", d);
    const [a, b] = [spot(feet, -0.7), spot(feet, 1.7)];
    const [c, e] = [spot(Math.min(54, feet + 0.01), -0.7), spot(feet, 1.7)];
    const out = Math.abs(spot(feet, 1)[1] - spot(feet, 0)[1]) * 1.5 + 8;
    box.setAttribute(
      "d",
      `M${p(a)}L${p([c[0] + out, c[1] - out * 0.3])}L${p([e[0] + out, e[1] - out * 0.3])}L${p(b)}Z`,
    );
    for (const { n, t } of words) {
      const on = n < feet - 1;
      t.style.opacity = on ? "1" : "0";
      const q = spot(n, 2.5);
      t.setAttribute("x", Math.min(q[0], w - 18).toFixed(1));
      t.setAttribute("y", q[1].toFixed(1));
    }
  };
}
