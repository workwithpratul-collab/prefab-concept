// The yard, drawn to scale. Sliders shape it, and the home is pushed around by hand or by arrow keys.
import { ROOT } from "../config.js";
import { MODELS } from "../domain/home.js";
import { check, EDGE, room, size, suggest } from "../domain/lot.js";
import { clamp, el, need } from "./dom.js";
import { gsap } from "./motion.js";
import { tick } from "./feel.js";
import { note, noted } from "../data/store.js";
import { decode, encode } from "../domain/home.js";
import { still } from "../config.js";

const NS = "http://www.w3.org/2000/svg";
/** @param {string} tag @param {Record<string,string|number>} at @param {string} [text] */
const svg = (tag, at, text) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(at)) n.setAttribute(k, String(v));
  if (text) n.textContent = text;
  return n;
};

/** The lines of a hipped roof seen from above. @param {number} x @param {number} y @param {number} w @param {number} d */
function hip(x, y, w, d) {
  const m = Math.min(w, d) / 2;
  const a = [x + m, y + m];
  const b = w > d ? [x + w - m, y + m] : [x + m, y + d - m];
  const far =
    w > d
      ? [
          [x + w, y],
          [x + w, y + d],
        ]
      : [
          [x, y + d],
          [x + w, y + d],
        ];
  const near =
    w > d
      ? [
          [x, y],
          [x, y + d],
        ]
      : [
          [x, y],
          [x + w, y],
        ];
  return `${near.map((p) => `M${p}L${a}`).join("")}L${b}${far.map((p) => `M${p}L${b}`).join("")}`;
}

export function startLot() {
  const root = /** @type {SVGSVGElement} */ (/** @type {unknown} */ (need(".lot-map svg")));
  const form = /** @type {HTMLFormElement} */ (need(".lot-form"));
  const asked = Number(location.hash.slice(1)) || decode(noted("design")).feet;
  const start = MODELS.find((m) => m.feet === asked)?.feet ?? 40;
  for (const m of MODELS) {
    const l = el("label");
    const i = el("input");
    i.type = "radio";
    i.name = "feet";
    i.value = String(m.feet);
    i.checked = m.feet === start;
    l.append(i, el("span", "", `${m.feet} ft`));
    need(".l-feet").append(l);
  }
  /** @type {import("../domain/lot.js").Lot} */
  let lot = { width: 60, depth: 130, house: { x: 8, y: 22, w: 44, d: 38 } };
  /** @type {import("../domain/lot.js").Place} */
  let p = { x: 10, y: 100, turned: false, feet: start };

  const narrow = matchMedia("(max-width: 60rem)");
  narrow.addEventListener("change", () => drawGround());
  const ground = svg("g", {});
  const home = svg("g", {
    class: "l-home",
    tabindex: 0,
    role: "slider",
    "aria-label": "The home. Use the arrow keys to move it",
    "aria-valuemin": 0,
    "aria-valuemax": 200,
  });
  const lines = svg("g", { class: "l-lines" });
  root.append(ground, lines, home);

  /** The street is at the bottom of the drawing, so y is turned over. @param {number} y @param {number} d */
  const up = (y, d = 0) => lot.depth - y - d;

  const drawGround = () => {
    const { width: w, depth: d, house: h } = lot;
    // A phone shows the backyard and the house, not the street, so the numbers stay big enough to read.
    root.setAttribute(
      "viewBox",
      narrow.matches ? `-5 -3 ${w + 10} ${up(h.y) + 5}` : `-9 -5 ${w + 18} ${d + 21}`,
    );
    ground.replaceChildren(
      svg("rect", { x: -60, y: d + 3, width: w + 120, height: 20, class: "l-street" }),
      svg("path", { d: `M-60 ${d + 10}H${w + 60}`, class: "l-dash" }),
      svg("rect", { x: 0, y: 0, width: w, height: d, class: "l-grass" }),
      svg("rect", { x: EDGE, y: EDGE, width: w - EDGE * 2, height: d - EDGE, class: "l-edge" }),
      svg("rect", { x: h.x, y: up(h.y, h.d), width: h.w, height: h.d, class: "l-house" }),
      svg("path", { d: hip(h.x, up(h.y, h.d), h.w, h.d), class: "l-ridge" }),
      svg("rect", { x: h.x + h.w - 13, y: up(h.y), width: 11, height: h.y + 3, class: "l-drive" }),
      svg("path", { d: `M0 ${d}V0H${w}V${d}`, class: "l-fence" }),
      svg("text", { x: h.x + h.w / 2, y: up(h.y, h.d / 2) + 7.4, class: "l-text" }, "Your house"),
      svg("text", { x: w / 2, y: d + 8.2, class: "l-text street" }, "Street"),
    );
  };
  const drawHome = () => {
    const { w, d } = size(p);
    const y = up(p.y, d);
    const mid = p.turned ? `M${w / 2} 0V${d}` : `M0 ${d / 2}H${w}`;
    const door = p.turned
      ? { x: -0.7, y: d * 0.52, width: 1.4, height: 3.4 }
      : { x: w * 0.44, y: d - 0.7, width: 3.4, height: 1.4 };
    home.replaceChildren(
      svg("rect", { x: 0.8, y: 0.9, width: w, height: d, class: "l-shadow" }),
      svg("rect", { x: 0, y: 0, width: w, height: d, class: "l-body" }),
      svg("path", { d: mid, class: "l-ridge" }),
      svg("rect", { ...door, class: "l-door" }),
    );
    home.setAttribute("transform", `translate(${p.x} ${y})`);
    const r = room(lot, p);
    const c = check(lot, p);
    home.classList.toggle("bad", !c.fits);
    const cx = p.x + w / 2;
    const cy = y + d / 2;
    /** @param {number} x1 @param {number} y1 @param {number} x2 @param {number} y2 @param {number} v @param {boolean} ok */
    const rule = (x1, y1, x2, y2, v, ok) => {
      if (v < 1.5) return [];
      const flat = y1 === y2;
      return [
        svg("path", { d: `M${x1} ${y1}L${x2} ${y2}`, class: ok ? "l-rule" : "l-rule no" }),
        svg(
          "text",
          {
            x: (x1 + x2) / 2 + (flat ? 0 : 1.2),
            y: (y1 + y2) / 2 - (flat ? 1 : -1.1),
            class: `l-num${flat ? " flat" : ""}`,
          },
          `${Math.round(v)} ft`,
        ),
      ];
    };
    lines.replaceChildren(
      ...rule(0, cy, p.x, cy, r.left, r.left >= EDGE),
      ...rule(p.x + w, cy, lot.width, cy, r.right, r.right >= EDGE),
      ...rule(cx, 0, cx, y, r.back, r.back >= EDGE),
      ...(cx > lot.house.x && cx < lot.house.x + lot.house.w
        ? rule(cx, y + d, cx, up(lot.house.y, lot.house.d), r.house, r.house >= 6)
        : []),
    );
    need(".lot-yes").textContent = c.fits ? "It fits." : "Not there.";
    need(".lot-why").textContent = c.why
      .replace(/^It fits[,.] ?/, (m) => (m.startsWith("It fits,") ? "You have " : ""))
      .replace("You have with", "With");
    need(".lot-out").classList.toggle("bad", !c.fits);
    home.setAttribute("aria-valuenow", String(Math.round(p.x)));
    home.setAttribute("aria-valuetext", c.why);
    // A finish and extras chosen earlier stay with the home; only its length can change here.
    const design = { ...decode(noted("design") || `${p.feet}-cedar`), feet: p.feet };
    need(".l-go").setAttribute("href", `${ROOT}start/#${encode(design)}`);
    note(
      "fits",
      c.fits ? `${Math.round(lot.width)} by ${Math.round(lot.depth)} ft yard. ${c.why}` : "",
    );
  };
  /** A ring of flattened grass where it comes down. */
  const land = () => {
    if (still) return;
    const { w, d } = size(p);
    const r = svg("rect", { x: p.x, y: up(p.y, d), width: w, height: d, class: "l-land" });
    ground.append(r);
    r.animate(
      [
        { transform: "scale(1)", opacity: 0.9 },
        { transform: "scale(1.22)", opacity: 0 },
      ],
      { duration: 620, easing: "cubic-bezier(.22,1,.36,1)" },
    ).onfinish = () => r.remove();
  };
  /** @param {import("../domain/lot.js").Place} to */
  const glide = (to) => {
    p = { ...p, turned: to.turned, feet: to.feet };
    gsap.to(p, {
      x: to.x,
      y: to.y,
      duration: still ? 0 : 0.7,
      ease: "power3.out",
      onUpdate: drawHome,
      onComplete: drawHome,
    });
    drawHome();
  };
  const best = () => {
    const s = suggest(lot, p.feet);
    if (s) return glide(s);
    const { d } = size(p);
    glide({ ...p, x: Math.max(EDGE, (lot.width - size(p).w) / 2), y: lot.depth - EDGE - d });
    need(".lot-yes").textContent = "Too tight for this one.";
    need(".lot-why").textContent =
      "Try a shorter home, or ask us. Odd yards sometimes have an answer a drawing can't see.";
  };
  const read = () => {
    const f = new FormData(form);
    const width = Number(f.get("width"));
    const depth = Number(f.get("depth"));
    const d = Math.min(Number(f.get("house")), depth - 40);
    lot = {
      width,
      depth,
      house: {
        x: Math.max(4, width * 0.13),
        y: 22,
        w: Math.min(width - 9, Math.max(22, width * 0.72)),
        d,
      },
    };
    for (const [k, v] of [
      ["width", width],
      ["depth", depth],
      ["house", d],
    ])
      need(`[data-for="${k}"]`).textContent = `${v} ft`;
    p.feet = Number(f.get("feet"));
    drawGround();
  };
  form.addEventListener("submit", (e) => e.preventDefault());
  form.addEventListener("input", () => {
    read();
    best();
  });
  // Most people do not know their lot by heart, so three everyday ones are a tap away.
  for (const [name, w, d, h] of /** @type {[string,number,number,number][]} */ ([
    ["Small", 50, 100, 34],
    ["Usual", 60, 130, 38],
    ["Roomy", 80, 150, 44],
  ])) {
    const b = el("button");
    b.type = "button";
    b.append(el("strong", "", name), el("span", "num", `${w} by ${d} ft`));
    b.addEventListener("click", () => {
      for (const [k, v] of [
        ["width", w],
        ["depth", d],
        ["house", h],
      ])
        /** @type {HTMLInputElement} */ (form.elements.namedItem(String(k))).value = String(v);
      read();
      best();
    });
    need(".l-lots").append(b);
  }
  need(".l-turn").addEventListener("click", () => {
    const a = size(p);
    const b = size({ ...p, turned: !p.turned });
    const x = clamp(p.x + (a.w - b.w) / 2, 0, Math.max(0, lot.width - b.w));
    const y = clamp(p.y + (a.d - b.d) / 2, 0, Math.max(0, lot.depth - b.d));
    glide({ ...p, turned: !p.turned, x, y });
  });
  need(".l-best").addEventListener("click", best);
  home.addEventListener("pointerdown", (/** @type {any} */ e) => {
    e.preventDefault();
    gsap.killTweensOf(p);
    home.setPointerCapture(e.pointerId);
    home.classList.add("up");
    tick();
    const at = (/** @type {PointerEvent} */ m) =>
      new DOMPoint(m.clientX, m.clientY).matrixTransform(root.getScreenCTM()?.inverse());
    const s = at(e);
    const from = { x: p.x, y: p.y };
    const move = (/** @type {any} */ m) => {
      const q = at(m);
      const z = size(p);
      p.x = clamp(Math.round((from.x + q.x - s.x) * 2) / 2, 0, lot.width - z.w);
      p.y = clamp(Math.round((from.y - (q.y - s.y)) * 2) / 2, 0, lot.depth - z.d);
      drawHome();
    };
    home.addEventListener("pointermove", move);
    home.addEventListener(
      "lostpointercapture",
      () => {
        home.removeEventListener("pointermove", move);
        home.classList.remove("up");
        tick(16);
        land();
      },
      { once: true },
    );
  });
  home.addEventListener("keydown", (/** @type {any} */ e) => {
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[
      /** @type {string} */ (e.key)
    ];
    if (!by) return;
    e.preventDefault();
    const z = size(p);
    const k = e.shiftKey ? 5 : 1;
    p.x = clamp(p.x + by[0] * k, 0, lot.width - z.w);
    p.y = clamp(p.y + by[1] * k, 0, lot.depth - z.d);
    drawHome();
  });
  read();
  best();
}
