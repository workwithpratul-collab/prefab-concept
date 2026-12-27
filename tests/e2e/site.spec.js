import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = [
  "",
  "homes/",
  "design/",
  "lot/",
  "how/",
  "prices/",
  "lives/",
  "questions/",
  "start/",
];

/** @param {import("@playwright/test").Page} page @param {string} url */
async function visit(page, url) {
  await page.addInitScript(() => (sessionStorage.seen = "1"));
  await page.goto(`/${url}`);
}
/** Scrolls so a tall section is part of the way through. @param {import("@playwright/test").Page} page @param {string} sel @param {number} f */
const through = (page, sel, f) =>
  page.evaluate(
    ([s, k]) => {
      const r = /** @type {Element} */ (document.querySelector(String(s))).getBoundingClientRect();
      scrollTo(0, r.top + scrollY + (r.height - innerHeight) * Number(k));
    },
    [sel, f],
  );

for (const url of PAGES)
  test(`/${url} reads well, fits the screen and has no errors`, async ({ page }) => {
    /** @type {string[]} */
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await visit(page, url);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(1800);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(0);
    expect(await page.locator("h1").count()).toBe(1);
    await expect(page.locator(".foot-small")).toContainText("Concept website");
    const axe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`),
    ).toEqual([]);
    expect(errors).toEqual([]);
  });

test("the paper home stands up, turns real, and only plays once", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#arrive")).toHaveClass(/real/, { timeout: 30000 });
  await expect(page.getByRole("link", { name: "Check if it fits" }).first()).toBeVisible();
  await page.reload();
  await expect(page.locator("#arrive")).toHaveClass(/real/, { timeout: 6000 });
});

test("the home grows by keyboard and by button", async ({ page }) => {
  await visit(page, "");
  await through(page, "#grow", 0);
  const pull = page.getByRole("slider", { name: "Length of the home in feet" });
  await page.getByRole("button", { name: "Fourfold 54, 54 feet" }).click();
  await expect(page.locator('[data-f="price"]')).toHaveText("$299,500");
  await expect(page.locator('[data-f="rooms"]')).toHaveText("2 bedrooms, 1 bath");
  await pull.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator('[data-f="area"]')).toHaveText("560 sq ft");
});

test("the roof comes off and a room can be visited", async ({ page }) => {
  await visit(page, "");
  await page.waitForTimeout(900);
  await through(page, "#inside", 0.92);
  const room = page.getByRole("button", { name: "Bedroom" });
  await expect(room).toBeVisible();
  await page.waitForTimeout(900);
  await room.click();
  const box = page.getByRole("dialog", { name: "Inside the home" });
  await expect(box).toContainText("queen bed");
  await page.keyboard.press("Escape");
  await expect(box).toBeHidden();
  await expect(room).toBeFocused();
});

test("a design changes the price, travels in the link and arrives on the last page", async ({
  page,
}) => {
  await visit(page, "design/#28-cedar");
  await expect(page.locator(".design-price")).toHaveText("$198,000");
  await page.getByRole("radio", { name: "Sage" }).check({ force: true });
  await page.getByRole("checkbox", { name: /Solar roof/ }).check();
  await expect(page.locator(".design-price")).toHaveText("$212,500");
  await expect(page).toHaveURL(/#28-sage-solar$/);
  await page.getByRole("link", { name: "Send me this design" }).click();
  await expect(page.getByRole("heading", { name: "Fourfold 28 in sage" })).toBeVisible();
  await expect(page.locator(".sheet-line")).toContainText("Solar roof");
  await page.getByRole("button", { name: "Ask for a visit" }).click();
  await expect(page.getByLabel("Address of the yard")).toBeFocused();
  await page.getByLabel("Address of the yard").fill("12 Orchard Way, Alder City");
  await page.getByLabel("Your name").fill("Test Person");
  await page.getByLabel("Email").fill("test@example.com");
  await page.getByRole("button", { name: "Ask for a visit" }).click();
  await expect(page.getByRole("heading", { name: "Put the kettle on." })).toBeFocused();
});

test("the yard says yes, then no at the fence, then turns the home", async ({ page }) => {
  await visit(page, "lot/#40");
  const say = page.locator(".lot-yes");
  await expect(say).toHaveText("It fits.");
  const home = page.getByRole("slider", { name: /The home/ });
  await page.waitForTimeout(900);
  await home.focus();
  for (let i = 0; i < 8; i++) await page.keyboard.press("ArrowUp");
  await expect(say).toHaveText("Not there.");
  await expect(page.locator(".lot-why")).toContainText("back fence");
  await page.getByRole("button", { name: "Find the best spot" }).click();
  await expect(say).toHaveText("It fits.");
});

test("the monthly sum follows the sliders", async ({ page }) => {
  await visit(page, "prices/");
  const out = page.locator(".loan-out .num");
  const before = await out.textContent();
  await page.getByRole("slider", { name: /Interest rate/ }).fill("4");
  await expect(out).not.toHaveText(String(before));
  await page.getByRole("button", { name: "28 ft, studio" }).click();
  await expect(page.locator(".bill-total span")).toHaveText("$198,000");
});

test("the menu opens, holds focus and closes with Escape", async ({ page, isMobile }) => {
  test.skip(!isMobile, "links are visible on a wide screen");
  await visit(page, "homes/");
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Menu" })).toBeFocused();
});

test("everything is still there with motion turned off", async ({ browser }) => {
  const page = await (await browser.newContext({ reducedMotion: "reduce" })).newPage();
  await page.goto("/");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator("#arrive")).toHaveClass(/real/);
});

test("without WebGL the home and the design still show", async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    // @ts-expect-error only the one kind is refused
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
      return kind === "webgl2" ? null : get.call(this, kind, ...rest);
    };
  });
  await page.goto("/");
  await expect(page.locator(".arrive-flat")).toBeVisible();
  await expect(page.locator("html")).toHaveClass(/shown/);
  await page.goto("/design/#28-cedar");
  await page.getByRole("checkbox", { name: /Solar roof/ }).check();
  await expect(page.getByRole("img", { name: /with solar roof/ })).toBeVisible();
});

test("the landing picture has lawn under it, plain paper after it, and no menu over the headline", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#arrive")).toHaveClass(/real/, { timeout: 30000 });
  const at = await page.evaluate(() => {
    const box = (/** @type {string} */ s) =>
      /** @type {Element} */ (document.querySelector(s)).getBoundingClientRect();
    return {
      screen: innerHeight,
      picture: box("#arrive").bottom,
      title: box("#grow-title").top,
      titleEnd: box(".grow-head").bottom,
      next: box("#grow").top,
    };
  });
  expect(at.picture).toBeGreaterThan(at.screen * 1.1);
  expect(at.title - at.picture).toBeGreaterThan(at.screen * 0.2);
  expect(at.next).toBeGreaterThanOrEqual(at.titleEnd);
  await page.evaluate(() => scrollTo({ top: 90, behavior: "instant" }));
  await expect(page.locator("[data-top]")).toHaveClass(/away/);
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await expect(page.locator("[data-top]")).not.toHaveClass(/away/);
});
