// The design tool. Every choice changes the picture, the price and the link.
import { ROOT } from "../config.js";
import { CLADS, decode, dollars, encode, EXTRAS, MODELS, price } from "../domain/home.js";
import { Blend } from "./blend.js";
import { all, el, need } from "./dom.js";
import { gsap } from "./motion.js";
import { note, noted } from "../data/store.js";
import { boardMap, drawPlan, sayPlan } from "./plan.js";

export function startDesign() {
  const d = decode(location.hash || noted("design"));
  const form = /** @type {HTMLFormElement} */ (need(".design-form"));
  const box = need(".design-pic");
  /** @type {"day"|"eve"} */
  let light = "day";
  let turn = 0;
  /** @type {Blend|null} */
  let view = null;

  /** @param {string} into @param {string} name @param {string} value @param {string} text @param {boolean} on @param {string} [swatch] */
  const radio = (into, name, value, text, on, swatch) => {
    const l = el("label");
    const i = el("input");
    i.type = "radio";
    i.name = name;
    i.value = value;
    i.checked = on;
    l.append(i);
    if (swatch) l.append(el("i", `swatch ${swatch}`));
    l.append(el("span", "", text));
    need(into).append(l);
  };
  for (const m of MODELS)
    radio(
      ".d-feet",
      "feet",
      String(m.feet),
      `${m.feet} ft, ${m.beds ? `${m.beds} bed` : "studio"}`,
      m.feet === d.feet,
    );
  for (const [id, c] of Object.entries(CLADS))
    radio(".d-clad", "clad", id, c.name, id === d.clad, id);
  for (const [id, e] of Object.entries(EXTRAS)) {
    const l = el("label", "extra");
    const i = el("input");
    i.type = "checkbox";
    i.name = "extra";
    i.value = id;
    i.checked = d.extras.includes(id);
    const t = el("span");
    t.append(el("strong", "", e.name), el("span", "", e.line));
    l.append(i, t, el("span", "num", `+${dollars(e.add)}`));
    need(".d-extras").append(l);
  }

  const paint = async (/** @type {number} */ seconds) => {
    const me = ++turn;
    const pic = await drawPlan(d, light);
    if (me !== turn) return;
    if (view) await view.lay(pic, seconds);
    else flat(pic);
  };
  const flat = (/** @type {HTMLCanvasElement} */ pic) => {
    const old = need("canvas", box);
    pic.className = "design-still";
    pic.setAttribute("role", "img");
    pic.setAttribute("aria-label", old.getAttribute("aria-label") ?? "");
    old.replaceWith(pic);
  };
  const shown = { p: price(d.feet, d.clad, d.extras) };
  const say = (/** @type {number} */ n) => {
    need(".design-price").textContent = need(".design-tag").textContent = dollars(n);
  };
  const show = () => {
    need(".d-clad-line").textContent = CLADS[d.clad].line;
    const p = price(d.feet, d.clad, d.extras);
    gsap.to(shown, {
      p,
      duration: 0.5,
      overwrite: true,
      onUpdate: () => say(Math.round(shown.p / 100) * 100),
    });
    say(shown.p);
    const code = encode(d);
    history.replaceState(null, "", `#${code}`);
    note("design", code);
    need(".d-go").setAttribute("href", `${ROOT}start/#${code}`);
    need("canvas", box).setAttribute("aria-label", sayPlan(d, light));
  };
  form.addEventListener("submit", (e) => e.preventDefault());
  form.addEventListener("input", () => {
    const f = new FormData(form);
    d.feet = Number(f.get("feet"));
    d.clad = /** @type {import("../domain/home.js").Clad} */ (f.get("clad"));
    d.extras = f.getAll("extra").map(String);
    paint(1.1);
    show();
  });
  /** @param {"day"|"eve"} v */
  const setLight = (v) => {
    light = v;
    all("[data-light]").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.light === v)),
    );
    paint(1.2);
    show();
  };
  all("[data-light]").forEach((b) =>
    b.addEventListener("click", () => setLight(b.dataset.light === "eve" ? "eve" : "day")),
  );
  need(".d-copy").addEventListener("click", async () => {
    const out = need(".d-copied");
    // Phones open their own share sheet, which already knows who the visitor talks to.
    if (matchMedia("(pointer: coarse)").matches && navigator.share)
      try {
        return await navigator.share({ title: "A home for our backyard", url: location.href });
      } catch (e) {
        if (/** @type {Error} */ (e).name === "AbortError") return;
      }
    try {
      await navigator.clipboard.writeText(location.href);
      out.textContent = "Copied. Anyone who opens the link sees this home.";
    } catch {
      out.textContent = `Copy this address: ${location.href}`;
    }
  });
  drawPlan(d, light).then((pic) => {
    try {
      view = new Blend(
        /** @type {HTMLCanvasElement} */ (need("canvas", box)),
        { x: 0.5, y: 0.04 },
        0.002,
      );
      view.put("a", pic);
      view.put("m", boardMap());
    } catch {
      flat(pic);
    }
  });
  show();
}
