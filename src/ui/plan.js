// The picture of one exact design: a home of the right length and finish, with each extra laid on top.
import { ROOT } from "../config.js";
import { CLADS, EXTRAS, MODELS } from "../domain/home.js";
import { picture } from "./dom.js";

/** @typedef {{feet:number, clad:import("../domain/home.js").Clad, extras:string[]}} Design */
/** The ramp is drawn last, because it stands on the deck. */
const ORDER = ["solar", "deck", "easy"];

/** @param {Design} d @param {"day"|"eve"} [light] @returns {Promise<HTMLCanvasElement>} */
export async function drawPlan(d, light = "day") {
  const at = (/** @type {string} */ part) => picture(`${ROOT}plan/${d.feet}-${part}-${light}.webp`);
  const extras = ORDER.filter((e) => d.extras.includes(e)).map((e) => `${e}-${d.clad}`);
  // An extra that fails to load is left out. The home itself still shows.
  const layers = await Promise.all([at(d.clad), ...extras.map((e) => at(e).catch(() => null))]);
  const c = document.createElement("canvas");
  c.width = layers[0].naturalWidth;
  c.height = layers[0].naturalHeight;
  const g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
  for (const l of layers) if (l) g.drawImage(l, 0, 0);
  return c;
}

/** The same design in words. @param {Design} d @param {string} [light] */
export function sayPlan(d, light = "day") {
  const m = MODELS.find((q) => q.feet === d.feet) ?? MODELS[1];
  const more = d.extras.map((e) => EXTRAS[e].name.toLowerCase());
  return `${m.name} in ${CLADS[d.clad].name.toLowerCase()}${more.length ? `, with ${more.join(", ")}` : ""}, ${light === "eve" ? "in the evening" : "by day"}`;
}

/** A map that changes the picture board by board, from the left. */
export function boardMap() {
  const c = document.createElement("canvas");
  c.width = 90;
  c.height = 1;
  const g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgb(${Math.round((i / 89) * 255)} ${(i * 97) % 256} 255)`;
    g.fillRect(i, 0, 1, 1);
  }
  return c;
}
