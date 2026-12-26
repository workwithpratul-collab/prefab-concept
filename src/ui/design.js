// The design tool. Every choice changes the picture, the price and the link.
import { ROOT, shape } from "../config.js";
import { CLADS, decode, dollars, encode, EXTRAS, MODELS, price } from "../domain/home.js";
import { Blend } from "./blend.js";
import { all, el, need, picture } from "./dom.js";
import { gsap } from "./motion.js";

export function startDesign() {
  const d = decode(location.hash);
  const form = /** @type {HTMLFormElement} */ (need(".design-form"));
  const box = need(".design-pic");
  const s = innerWidth < 960 ? "d" : shape();
  const dir = `${ROOT}home/${s}/`;
  let light = "day";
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

  const src = () => (light === "eve" ? `${dir}eve.webp` : `${dir}${d.clad}.webp`);
  const paint = async (/** @type {number} */ seconds) => {
    const pic = await picture(src());
    if (view) await view.lay(pic, seconds);
    else need(".design-still").setAttribute("src", pic.src);
  };
  const shown = { p: price(d.feet, d.clad, d.extras) };
  const show = () => {
    need(".d-clad-line").textContent = CLADS[d.clad].line;
    const p = price(d.feet, d.clad, d.extras);
    gsap.to(shown, {
      p,
      duration: 0.5,
      overwrite: true,
      onUpdate: () =>
        (need(".design-price").textContent = dollars(Math.round(shown.p / 100) * 100)),
    });
    need(".design-price").textContent = dollars(shown.p);
    const code = encode(d);
    history.replaceState(null, "", `#${code}`);
    need(".d-go").setAttribute("href", `${ROOT}start/#${code}`);
    const m = MODELS.find((q) => q.feet === d.feet) ?? MODELS[1];
    need("canvas", box).setAttribute(
      "aria-label",
      `${m.name} in ${CLADS[d.clad].name.toLowerCase()}, ${light === "eve" ? "in the evening" : "by day"}`,
    );
  };
  form.addEventListener("submit", (e) => e.preventDefault());
  form.addEventListener("input", () => {
    const f = new FormData(form);
    const was = d.clad;
    d.feet = Number(f.get("feet"));
    d.clad = /** @type {import("../domain/home.js").Clad} */ (f.get("clad"));
    d.extras = f.getAll("extra").map(String);
    if (d.clad !== was) {
      if (light === "eve") setLight("day");
      else paint(1.5);
    }
    show();
  });
  /** @param {string} v */
  const setLight = (v) => {
    light = v;
    all("[data-light]").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.light === v)),
    );
    paint(1.2);
    show();
  };
  all("[data-light]").forEach((b) =>
    b.addEventListener("click", () => setLight(b.dataset.light ?? "day")),
  );
  need(".d-copy").addEventListener("click", async () => {
    const out = need(".d-copied");
    try {
      await navigator.clipboard.writeText(location.href);
      out.textContent = "Copied. Anyone who opens the link sees this home.";
    } catch {
      out.textContent = `Copy this address: ${location.href}`;
    }
  });
  Promise.all([picture(src()), picture(`${dir}boards.webp`)]).then(([a, m]) => {
    try {
      view = new Blend(
        /** @type {HTMLCanvasElement} */ (need("canvas", box)),
        { x: 0.4, y: 0.75 },
        0.012,
      );
      view.put("a", a);
      view.put("m", m);
    } catch {
      const i = /** @type {HTMLImageElement} */ (need(".design-still"));
      i.hidden = false;
      i.src = a.src;
    }
  });
  show();
}
