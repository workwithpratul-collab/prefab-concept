// The office's side: what an enquiry is, how ready it is, and how many homes the factory can still take.
import { CLADS, decode, dollars, MODELS, price } from "./home.js";

export const WHO = /** @type {const} */ ({
  parents: "My parents",
  work: "Me, to work in",
  rent: "To rent out",
  guests: "Guests and family",
});
export const WHEN = /** @type {const} */ ({
  soon: "As soon as possible",
  year: "Within a year",
  plan: "Just planning",
});
export const OWN = /** @type {const} */ ({
  yes: "I own it",
  family: "My family owns it",
  buying: "I am buying it",
});
export const PAY = /** @type {const} */ ({
  savings: "Savings",
  loan: "A loan",
  unsure: "Not sure yet",
});
export const STAGES = /** @type {const} */ (["new", "visit", "permit", "factory", "done"]);
/** @typedef {typeof STAGES[number]} Stage */
export const STAGE_NAMES = {
  new: "New",
  visit: "Visit booked",
  permit: "Permits",
  factory: "In the factory",
  done: "Delivered",
};
/** @typedef {{id:string, name:string, address:string, phone:string, email:string, who:keyof typeof WHO, when:keyof typeof WHEN, own:keyof typeof OWN, pay:keyof typeof PAY, design:string, stage:Stage, at:number, fits?:string, sample?:boolean}} Lead */

/** How close somebody is to building, with the reasons, so the office can see why. @param {Lead} l @returns {{level:"ready"|"near"|"later", points:number, why:string[]}} */
export function fit(l) {
  /** @type {string[]} */
  const why = [];
  let points = 0;
  const add = (/** @type {number} */ n, /** @type {string} */ t) => {
    points += n;
    why.push(t);
  };
  if (l.when === "soon") add(3, "wants to start now");
  else if (l.when === "year") add(2, "wants to start this year");
  else add(0, "is only planning");
  if (l.own === "yes") add(2, "owns the house");
  else if (l.own === "family") add(1, "family owns the house");
  else add(0, "does not own the house yet");
  if (l.pay === "savings") add(2, "has the money ready");
  else if (l.pay === "loan") add(1, "needs a loan");
  else add(0, "has not thought about money");
  if (l.fits) add(1, "checked that it fits");
  return { level: points >= 6 ? "ready" : points >= 4 ? "near" : "later", points, why };
}
export const LEVELS = { ready: "Ready", near: "Close", later: "Later" };

/** The all-in price of what they designed. @param {Lead} l */
export function worth(l) {
  const d = decode(l.design);
  return price(d.feet, d.clad, d.extras);
}
/** @param {Lead} l */
export const homeName = (l) => {
  const d = decode(l.design);
  return `${MODELS.find((m) => m.feet === d.feet)?.name ?? "Fourfold 40"}, ${CLADS[d.clad].name.toLowerCase()}`;
};

/** New people first, the readiest at the top; then whoever has waited longest. @param {Lead[]} leads */
export const callList = (leads) =>
  leads
    .filter((l) => l.stage === "new")
    .sort((a, b) => fit(b).points - fit(a).points || a.at - b.at)
    .slice(0, 3);

/** Homes the factory can build at once. */
export const SLOTS = 6;
/** @param {Lead[]} leads */
export function line(leads) {
  const inside = leads.filter((l) => l.stage === "factory");
  const next = leads.filter((l) => l.stage === "permit");
  return { inside, next, free: Math.max(0, SLOTS - inside.length - next.length) };
}

/** What to ask first, because the form did not settle it. @param {Lead} l */
export function ask(l) {
  if (l.own === "buying") return "Ask when they get the keys. No visit before that.";
  if (l.pay === "unsure") return "Send the page about ways to pay before you talk about price.";
  if (l.pay === "loan") return "Ask if a lender has given them a figure yet.";
  if (!l.fits) return "They have not checked the yard. Ask for a photo of it.";
  return "Offer two dates for the visit.";
}

/** One message with everything in it. @param {Lead} l */
export const summary = (l) =>
  [
    `${l.name}, ${l.phone || l.email}`,
    l.address,
    `For: ${WHO[l.who]}. Start: ${WHEN[l.when]}.`,
    `House: ${OWN[l.own]}. Paying with: ${PAY[l.pay]}.`,
    `Home: ${homeName(l)}, ${dollars(worth(l))}`,
    l.fits && `Yard: ${l.fits}`,
    `Readiness: ${LEVELS[fit(l).level]}. This person ${fit(l).why.join(", ")}.`,
  ]
    .filter(Boolean)
    .join("\n");

/** @param {number} at @param {number} now */
export function ago(at, now) {
  const m = Math.max(0, Math.round((now - at) / 60000));
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  if (m < 1440) return `${Math.round(m / 60)} h ago`;
  const d = Math.round(m / 1440);
  return `${d} ${d === 1 ? "day" : "days"} ago`;
}

/** Made-up enquiries, so the office is not empty. @param {number} now @returns {Lead[]} */
export function samples(now) {
  const h = 3600e3;
  /** @param {string} id @param {string} name @param {Stage} stage @param {string} design @param {number} age @param {Partial<Lead>} more @returns {Lead} */
  const one = (id, name, stage, design, age, more) => ({
    id,
    name: `Sample: ${name}`,
    address: "Sample street, Alder City",
    phone: "(415) 555-0100",
    email: "sample@example.com",
    who: "parents",
    when: "year",
    own: "yes",
    pay: "loan",
    design,
    stage,
    at: now - age,
    sample: true,
    ...more,
  });
  return [
    one("s1", "Imogen", "new", "40-cedar-easy", 0.7 * h, {
      when: "soon",
      pay: "savings",
      fits: "It fits, with 9 ft behind it.",
    }),
    one("s2", "Rafael", "new", "28-char", 5 * h, { who: "work" }),
    one("s3", "The Okafors", "new", "54-chalk", 26 * h, {
      who: "rent",
      when: "plan",
      own: "buying",
      pay: "unsure",
    }),
    one("s4", "Wen", "visit", "40-sage-solar", 90 * h, { when: "soon" }),
    one("s5", "Hollis", "permit", "54-cedar-deck+solar", 900 * h, { pay: "savings" }),
    one("s6", "Beatriz", "permit", "28-sage", 1100 * h, { who: "guests" }),
    one("s7", "Dov", "factory", "40-char-solar", 3000 * h, {}),
    one("s8", "Marguerite", "factory", "28-cedar", 3300 * h, { who: "work", pay: "savings" }),
    one("s9", "Anselm", "done", "40-chalk-easy", 6200 * h, { pay: "savings" }),
  ];
}
