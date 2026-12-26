// Will it fit? A plain check of one rectangle in a backyard. All numbers are feet.
// California lets a city ask for at most 4 feet at the sides and back. The gap to the main house is our own rule of thumb.
import { WIDTH } from "./home.js";

export const EDGE = 4;
export const GAP = 6;
export const REACH = 130;

/** @typedef {{width:number, depth:number, house:{x:number,y:number,w:number,d:number}}} Lot  y runs from the street to the back fence */
/** @typedef {{x:number, y:number, turned:boolean, feet:number}} Place  x and y are the corner nearest the street, on the left */

/** @param {Pick<Place,"turned"|"feet">} p */
export const size = (p) => (p.turned ? { w: WIDTH, d: p.feet } : { w: p.feet, d: WIDTH });

/** Space left on every side. Negative means too close. @param {Lot} lot @param {Place} p */
export function room(lot, p) {
  const { w, d } = size(p);
  const h = lot.house;
  const beside = p.x + w <= h.x || p.x >= h.x + h.w;
  const dx = Math.max(h.x - (p.x + w), p.x - (h.x + h.w), 0);
  const dy = p.y - (h.y + h.d);
  return {
    left: p.x,
    right: lot.width - p.x - w,
    back: lot.depth - p.y - d,
    house: beside && dy < 0 ? dx : dy,
    crane: Math.hypot(p.x + w / 2 - lot.width / 2, p.y + d / 2),
  };
}
/** @param {Lot} lot @param {Place} p @returns {{fits:boolean, why:string}} */
export function check(lot, p) {
  const r = room(lot, p);
  const f = (/** @type {number} */ n) => `${Math.max(0, Math.round(n))} ft`;
  if (r.left < 0 || r.right < 0 || r.back < 0)
    return { fits: false, why: "It is over your fence line." };
  if (r.back < EDGE)
    return { fits: false, why: `Only ${f(r.back)} to the back fence. It needs ${EDGE}.` };
  if (r.left < EDGE || r.right < EDGE)
    return {
      fits: false,
      why: `Only ${f(Math.min(r.left, r.right))} to the side fence. It needs ${EDGE}.`,
    };
  if (r.house < GAP)
    return {
      fits: false,
      why:
        r.house < 0
          ? "It is on top of your house."
          : `Only ${f(r.house)} from your house. Leave ${GAP}.`,
    };
  if (r.crane > REACH)
    return {
      fits: true,
      why: `It fits. The crane has to reach ${f(r.crane)}, so we would come and look at that first.`,
    };
  return {
    fits: true,
    why: `It fits, with ${f(r.back)} behind it and ${f(r.house)} to your house.`,
  };
}
/** Tries the back of the yard, both ways round, and returns the first place that works. @param {Lot} lot @param {number} feet @returns {Place|null} */
export function suggest(lot, feet) {
  for (const turned of [false, true]) {
    const { w, d } = size({ turned, feet });
    const y = lot.depth - EDGE - 2 - d;
    for (
      let x = Math.round((lot.width - w) / 2), k = 0;
      k < lot.width;
      k++, x = Math.round((lot.width - w) / 2) + (k % 2 ? 1 : -1) * Math.ceil(k / 2)
    ) {
      const p = { x, y, turned, feet };
      if (check(lot, p).fits) return p;
    }
  }
  return null;
}
