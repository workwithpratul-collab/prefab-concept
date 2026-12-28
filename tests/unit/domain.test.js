import { describe, expect, it } from "vitest";
import {
  area,
  breakdown,
  CLADS,
  decode,
  encode,
  modelAt,
  MODELS,
  monthly,
  PARTS,
  price,
} from "../../src/domain/home.js";
import { check, room, size, suggest } from "../../src/domain/lot.js";

describe("homes", () => {
  it("each model has its own size, beds and price", () => {
    expect(MODELS.map((m) => area(m.feet))).toEqual([392, 560, 756]);
    expect(MODELS.map((m) => modelAt(m.feet).id)).toEqual(["studio", "one", "two"]);
    expect(price(28)).toBeLessThan(price(40));
    expect(price(40)).toBeLessThan(price(54));
  });
  it("choices add to the price and never lower it", () => {
    for (const c of /** @type {(keyof typeof CLADS)[]} */ (Object.keys(CLADS)))
      expect(price(40, c)).toBeGreaterThanOrEqual(price(40));
    expect(price(40, "cedar", ["solar"])).toBeGreaterThan(price(40));
    expect(price(40, "cedar", ["nonsense"])).toBe(price(40));
  });
  it("the parts add up to exactly the whole", () => {
    expect(PARTS.reduce((n, p) => n + p.share, 0)).toBeCloseTo(1, 9);
    for (const t of [198000, 246500, 299500])
      expect(breakdown(t).reduce((n, r) => n + r.cost, 0)).toBe(t);
  });
  it("a loan month matches the textbook", () => {
    expect(monthly(100000, 6, 30)).toBeCloseTo(599.55, 1);
    expect(monthly(12000, 0, 1)).toBe(1000);
  });
  it("a design survives being turned into a link", () => {
    const d = { feet: 54, clad: /** @type {const} */ ("sage"), extras: ["deck", "solar"] };
    expect(decode(`#${encode(d)}`)).toEqual(d);
    expect(decode("#999-<script>-x")).toEqual({ feet: 40, clad: "cedar", extras: [] });
    expect(decode("#40-constructor")).toEqual({ feet: 40, clad: "cedar", extras: [] });
  });
});
describe("lot", () => {
  const lot = { width: 60, depth: 120, house: { x: 8, y: 22, w: 44, d: 36 } };
  it("finds a place and says how much room is left", () => {
    const p = suggest(lot, 40);
    expect(p).not.toBeNull();
    if (!p) return;
    expect(check(lot, p).fits).toBe(true);
    expect(room(lot, p).back).toBe(6);
  });
  it("respects 4 feet at the fence and 6 to the house", () => {
    expect(check(lot, { x: 3, y: 95, turned: false, feet: 40 }).fits).toBe(false);
    expect(check(lot, { x: 10, y: 103, turned: false, feet: 40 }).fits).toBe(false);
    expect(check(lot, { x: 10, y: 60, turned: false, feet: 40 }).fits).toBe(false);
    expect(check(lot, { x: 10, y: 64, turned: false, feet: 40 }).fits).toBe(true);
  });
  it("turns the home when the lot is narrow, and gives up when nothing works", () => {
    const narrow = { ...lot, width: 34, house: { x: 4, y: 22, w: 26, d: 36 } };
    expect(suggest(narrow, 40)?.turned).toBe(true);
    expect(suggest({ ...lot, depth: 75 }, 54)).toBeNull();
    expect(size({ turned: true, feet: 40 })).toEqual({ w: 14, d: 40 });
  });
});

import {
  ask,
  callList,
  fit,
  line,
  samples as people,
  SLOTS,
  summary,
} from "../../src/domain/leads.js";
describe("the office", () => {
  const now = 1e12;
  const all = people(now);
  it("calls the readiest person first, and says why", () => {
    const list = callList(all);
    expect(list[0].name).toContain("Imogen");
    expect(fit(list[0]).level).toBe("ready");
    expect(fit(list[0]).why.length).toBeGreaterThan(2);
    expect(fit(list[2]).level).toBe("later");
  });
  it("never shows less than no room in the factory", () => {
    const l = line(all);
    expect(l.free).toBe(SLOTS - l.inside.length - l.next.length);
    const full = Array.from({ length: 9 }, () => ({
      ...all[0],
      stage: /** @type {const} */ ("factory"),
    }));
    expect(line(full).free).toBe(0);
  });
  it("asks for what the form did not settle", () => {
    expect(ask({ ...all[0], own: "buying" })).toContain("keys");
    expect(ask({ ...all[0], fits: undefined })).toContain("yard");
    expect(summary(all[1])).not.toContain("undefined");
  });
});
