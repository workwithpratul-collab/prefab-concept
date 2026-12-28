// Enquiries live in this browser only. A real site swaps this file for calls to a server.
import { samples, STAGES } from "../domain/leads.js";

const KEY = "fourfold.leads";
/** @typedef {import("../domain/leads.js").Lead} Lead */

/** @returns {Lead[]} */
export function readLeads() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (
      Array.isArray(raw) &&
      raw.every((l) => typeof l?.id === "string" && STAGES.includes(l.stage))
    )
      return raw;
  } catch {
    // Storage may be blocked or damaged. Start fresh.
  }
  const fresh = samples(Date.now());
  saveLeads(fresh);
  return fresh;
}
/** @param {Lead[]} leads */
export function saveLeads(leads) {
  try {
    localStorage.setItem(KEY, JSON.stringify(leads));
  } catch {
    // The office still works for this visit.
  }
}
export function clearLeads() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was stored.
  }
}

/** Small notes that travel between pages in one visit, such as the answer from the yard page. @param {"fits"|"design"} k @param {string} v */
export function note(k, v) {
  try {
    sessionStorage.setItem(`fourfold.${k}`, v.slice(0, 200));
  } catch {
    // The next page simply asks again.
  }
}
/** @param {"fits"|"design"} k */
export function noted(k) {
  try {
    return sessionStorage.getItem(`fourfold.${k}`) ?? "";
  } catch {
    return "";
  }
}
