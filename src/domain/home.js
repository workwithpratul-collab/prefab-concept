// The homes: sizes, what each length holds, and an all-in price. Sample numbers, inside typical 2026 California ranges.

/** @typedef {"cedar"|"char"|"chalk"|"sage"} Clad */
/** @typedef {"studio"|"one"|"two"} ModelId */
export const WIDTH = 14;
export const MIN = 28;
export const MAX = 54;

/** @type {{id:ModelId, name:string, feet:number, beds:number, baths:number, line:string, suits:string}[]} */
export const MODELS = [
  {
    id: "studio",
    name: "Fourfold 28",
    feet: 28,
    beds: 0,
    baths: 1,
    line: "One bright room with a real kitchen and a proper bathroom.",
    suits: "A studio to work in, a place for guests, a first rental.",
  },
  {
    id: "one",
    name: "Fourfold 40",
    feet: 40,
    beds: 1,
    baths: 1,
    line: "The same front room, with a bedroom behind a door that closes.",
    suits: "Parents who want to be near, but not in the next room.",
  },
  {
    id: "two",
    name: "Fourfold 54",
    feet: 54,
    beds: 2,
    baths: 1,
    line: "Two bedrooms at the quiet end. Still one piece, still one morning.",
    suits: "A small family, or a rental with room for a desk.",
  },
];
/** @type {Record<Clad,{name:string, line:string, add:number}>} */
export const CLADS = {
  cedar: { name: "Cedar", line: "Turns silver if you leave it, stays gold if you oil it.", add: 0 },
  char: {
    name: "Charred",
    line: "Burnt on purpose. The black surface protects the wood under it.",
    add: 4800,
  },
  chalk: { name: "Chalk", line: "Painted warm white. Repaint every ten years or so.", add: 1200 },
  sage: { name: "Sage", line: "A green that sits down among the plants.", add: 1200 },
};
/** @type {Record<string,{name:string, line:string, add:number}>} */
export const EXTRAS = {
  deck: { name: "Bigger deck", line: "Runs the whole front of the house.", add: 6400 },
  solar: {
    name: "Solar roof",
    line: "Panels between the seams. California asks for solar on most new homes.",
    add: 13800,
  },
  easy: {
    name: "Step-free",
    line: "A ramp, wider doors and a walk-in shower with a seat.",
    add: 7900,
  },
};

/** The nearest model a length belongs to. @param {number} feet */
export const modelAt = (feet) => (feet >= 51 ? MODELS[2] : feet >= 37 ? MODELS[1] : MODELS[0]);
/** @param {number} feet */
export const area = (feet) => Math.round(feet * WIDTH);

/** Everything needed to live in it: the home, the ground works, the crane and the permits. @param {number} feet @param {Clad} [clad] @param {string[]} [extras] */
export function price(feet, clad = "cedar", extras = []) {
  const f = Math.min(MAX, Math.max(MIN, feet));
  const base = 198000 + (f - MIN) * 3900;
  const add = CLADS[clad].add * (f / 40) + extras.reduce((n, e) => n + (EXTRAS[e]?.add ?? 0), 0);
  return Math.round((base + add) / 500) * 500;
}
/** Where the money goes. Shares of the all-in price. */
export const PARTS = [
  {
    name: "The home itself",
    share: 0.64,
    text: "Built, wired, plumbed, painted and tested indoors.",
  },
  {
    name: "Foundation and ground",
    share: 0.12,
    text: "Clearing, digging, concrete, and putting the garden back.",
  },
  {
    name: "Water, sewer and power",
    share: 0.11,
    text: "Trenches and connections from the main house.",
  },
  {
    name: "Permits and drawings",
    share: 0.06,
    text: "Plans, engineering, city fees and every form.",
  },
  { name: "Truck and crane", share: 0.07, text: "The morning your neighbors will talk about." },
];
/** @param {number} total */
export function breakdown(total) {
  const rows = PARTS.map((p) => ({ ...p, cost: Math.round((total * p.share) / 100) * 100 }));
  rows[0].cost += total - rows.reduce((n, r) => n + r.cost, 0);
  return rows;
}
/** A month of a plain fixed-rate loan. @param {number} amount @param {number} rate yearly percent @param {number} years */
export function monthly(amount, rate, years) {
  const r = rate / 1200;
  const n = years * 12;
  return r === 0 ? amount / n : (amount * r) / (1 - (1 + r) ** -n);
}
/** @param {number} n */
export const dollars = (n) => `$${Math.round(n).toLocaleString("en-US")}`;

/** A design as a short code for a link, and back. @param {{feet:number, clad:Clad, extras:string[]}} d */
export const encode = (d) =>
  `${d.feet}-${d.clad}${d.extras.length ? `-${[...d.extras].sort().join("+")}` : ""}`;
/** @param {string} code @returns {{feet:number, clad:Clad, extras:string[]}} */
export function decode(code) {
  const [f, c, x = ""] = code.replace(/^#/, "").split("-");
  const feet = MODELS.find((m) => m.feet === Number(f))?.feet ?? 40;
  const clad = /** @type {Clad} */ (Object.hasOwn(CLADS, c ?? "") ? c : "cedar");
  return { feet, clad, extras: x.split("+").filter((e) => Object.hasOwn(EXTRAS, e)) };
}
