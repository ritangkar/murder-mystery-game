import { test, expect } from "@playwright/test";
import * as h from "./helpers.mjs";
const { story } = h;

const scene = (tv) => h.where(tv).then((w) => w.scene);
const beatAt = (tv) => h.where(tv).then((w) => `${w.scene}:${w.beat}`);

/** Presses forward until the TV reaches a beat of the given type. */
async function until(tv, type, max = 60) {
  for (let i = 0; i < max; i++) {
    if ((await h.where(tv)).type === type) return;
    await h.press(tv);
  }
  throw new Error(`never reached ${type}`);
}

async function holdSkip(tv) {
  await tv.locator("#skip").hover();
  await tv.mouse.down();
  await tv.waitForTimeout(3200);
  await tv.mouse.up();
  await tv.click('#menu [data-menu="yes"]');
}

test("ten rapid presses at a scene end never skip a scene or a gate", async ({ context }) => {
  const { tv, problems } = await h.setup(context, { chapter: 2 });
  await until(tv, "release").catch(() => {});
  for (let i = 0; i < 20 && !(await tv.locator("#skip").isVisible()); i++) await h.press(tv);
  await expect(tv.locator("#skip")).toBeVisible();
  const at = await beatAt(tv);
  for (let i = 0; i < 10; i++) await tv.locator("body").press("ArrowRight");
  await tv.waitForTimeout(500);
  expect(await beatAt(tv)).toBe(at);
  // Override, then hammer again at the next scene's first beat: at most one step per press.
  await holdSkip(tv);
  await expect.poll(() => scene(tv)).toBe("2.2");
  await tv.waitForTimeout(500);
  for (let i = 0; i < 10; i++) await tv.locator("body").press("ArrowRight");
  expect((await h.where(tv)).beat).toBeLessThanOrEqual(1);
  expect(await scene(tv)).toBe("2.2");
  expect(problems).toEqual([]);
});

test("a wrong puzzle answer, three hints, then close the puzzle", async ({ context }) => {
  const { tv, phones, code, problems } = await h.setup(context, { chapter: 2 });
  for (let guard = 0; guard < 80 && (await h.where(tv)).type !== "puzzle"; guard++) {
    if (await tv.locator("#skip").isVisible()) await holdSkip(tv);
    else await h.press(tv);
  }
  const puzzle = story.puzzles[0];
  const wrong = { [puzzle.parts[0].role]: puzzle.parts[0].options.find((o) => o.id !== puzzle.parts[0].answer).id };
  await h.solve(phones, puzzle, wrong);
  await expect(phones.moon.locator("#sheet .nudge")).toHaveText(puzzle.nudge);
  await expect(phones.star.locator("#sheet .nudge")).toBeVisible();
  await expect.poll(async () => (await h.room(tv, code)).solved.P1.attempts).toBe(1);
  for (let level = 1; level <= 3; level++) {
    await phones.moon.click('#sheet [data-act="ask-hint"]');
    await expect(phones.moon.locator('#sheet [data-act="accept-hint"]')).toHaveCount(0);
    await phones.star.click('#sheet [data-act="accept-hint"]');
    await expect(phones.moon.locator(".hint-text")).toHaveCount(level);
  }
  await phones.moon.click('#sheet [data-act="close-puzzle"]');
  await expect.poll(async () => (await h.room(tv, code)).solved.P1.at).toBeTruthy();
  await expect.poll(() => h.where(tv).then((w) => w.type)).toBe("onSolved");
  expect(problems).toEqual([]);
});

test("a wrong accusation: the ending still plays and the score is right", async ({ context }) => {
  const { tv, phones, problems } = await h.setup(context, { chapter: 5 });
  await until(tv, "candle");
  await h.press(tv);
  await until(tv, "accusation");
  const values = { ...h.truth(), who: "toru" };
  await h.accuse(phones, values);
  await expect.poll(() => h.where(tv).then((w) => w.type), { timeout: 15_000 }).toBe("accusationResponse");
  await expect(tv.locator("#content")).toContainText("cup being set down");
  const visited = new Set();
  for (let i = 0; i < 300; i++) {
    const at = await h.where(tv);
    visited.add(at.scene);
    if (at.type === "scoreboard") break;
    if (at.type === "closingCards") for (const page of Object.values(phones)) { await h.closeOverlays(page); await page.click('[data-act="closing-done"]'); }
    await h.press(tv);
  }
  for (const id of ["5.3", "5.4", "5.5", "5.6", "5.7", "5.8", "5.9", "5.10"]) expect(visited.has(id), id).toBe(true);
  await expect(tv.locator(".score")).toHaveText("70 / 100");
  expect(problems).toEqual([]);
});

test("seats can be released, a chapter restarted and a room deleted", async ({ context }) => {
  const { tv, phones, code, problems } = await h.setup(context, { chapter: 3 });
  await tv.locator("body").press("Escape");
  await tv.click('[data-menu="seat-moon"]');
  await tv.click('[data-menu="yes"]');
  await expect(phones.moon.locator(".join-screen .error")).toContainText("released");
  await phones.moon.click('button[value="moon"]');
  await expect(phones.moon.locator("#nav button")).toHaveCount(5);
  await h.press(tv); await h.press(tv); await h.press(tv);
  await tv.locator("body").press("Escape");
  await tv.click('[data-menu="restart"]');
  await tv.click('[data-menu="yes"]');
  await expect.poll(() => beatAt(tv)).toBe("3.1:0");
  expect(Object.keys((await h.room(tv, code)).delivered)).toHaveLength(13);
  await tv.locator("body").press("Escape");
  await tv.click('[data-menu="end"]');
  await tv.click('[data-menu="yes"]');
  await expect(phones.star.locator(".join-screen .error")).toContainText("closed");
  expect(problems).toEqual([]);
});

const overflow = (page, selector) => page.evaluate((selector) => {
  const out = [];
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`page is ${document.documentElement.scrollWidth}px wide`);
  for (const el of document.querySelectorAll(selector)) if (el.scrollWidth > el.clientWidth + 1) out.push(`${el.id || el.className} overflows sideways`);
  return out;
}, selector);

for (const [width, height] of [[390, 844], [360, 640]]) {
  test(`phone layout at ${width}x${height}: every document, tab and profile fits`, async ({ context }) => {
    const { phones, problems } = await h.setup(context, { chapter: 5 });
    for (const [role, page] of Object.entries(phones)) {
      await page.setViewportSize({ width, height });
      for (const id of ["inbox", "suspects", "interviews", "board", "notes"]) {
        await h.tab(page, id);
        expect(await overflow(page, "main"), `${role} ${id}`).toEqual([]);
        if (h.SHOTS && role === "moon") await page.screenshot({ path: `${h.SHOTS}/p${width}-${id}.png` });
      }
      await h.tab(page, "inbox");
      const ids = await page.locator("main .card").evaluateAll((els) => els.map((e) => e.dataset.id));
      expect(ids).toHaveLength(30);
      if (role !== "moon") continue;
      for (const id of ids) {
        await page.click(`main [data-id="${id}"]`);
        await expect(page.locator(`#viewer .ev-${id}`)).toBeVisible();
        expect(await overflow(page, "#viewer"), id).toEqual([]);
        if (h.SHOTS && width === 390) await page.screenshot({ path: `${h.SHOTS}/${id}.png`, fullPage: false });
        await page.click('#viewer [data-act="as-text"]');
        await expect(page.locator("#viewer .plain")).toHaveText(story.evidence.find((e) => e.id === id).document, { useInnerText: false });
        await page.click('[data-act="close-viewer"]');
      }
    }
    expect(problems).toEqual([]);
  });
}

for (const [width, height] of [[1920, 1080], [1366, 768]]) {
  test(`TV layout at ${width}x${height}: score and recap pages fit`, async ({ context }) => {
    const { tv, phones, problems } = await h.setup(context, { chapter: 5, viewport: { width, height } });
    const fits = async (label) => {
      const bad = await tv.evaluate(() => {
        const c = document.getElementById("content").getBoundingClientRect();
        return [...document.querySelectorAll("#content > *, #content p, #content li, #content dd, #content h2")]
          .map((e) => e.getBoundingClientRect())
          .filter((r) => r.height && (r.top < innerHeight * 0.045 || r.left < c.left - 2 || r.right > c.right + 2 || r.bottom > innerHeight * 0.955)).length;
      });
      expect(bad, label).toBe(0);
    };
    await until(tv, "candle");
    await h.press(tv);
    await until(tv, "accusation");
    await h.accuse(phones, h.truth());
    await expect.poll(() => h.where(tv).then((w) => w.type), { timeout: 15_000 }).not.toBe("accusation");
    // Jump to the case file.
    await tv.evaluate(() => {
      const code = JSON.parse(localStorage.getItem("xa:tv")).code;
      localStorage.setItem(`xa:room:${code}:state/sceneId`, '"5.10"');
      localStorage.setItem(`xa:room:${code}:state/beatIndex`, "0");
    });
    await tv.reload();
    await tv.click('[data-gate="resume"]');
    await expect.poll(() => scene(tv)).toBe("5.10");
    let pages = 0;
    for (let i = 0; i < 60; i++) {
      const at = await h.where(tv);
      if (!["scoreboard", "clueRecap"].includes(at.type)) break;
      await tv.waitForTimeout(800);
      await fits(`${at.type} page ${pages}`);
      if (h.SHOTS && width === 1366) await tv.screenshot({ path: `${h.SHOTS}/recap-${String(pages).padStart(2, "0")}.png` });
      pages++;
      await h.press(tv);
    }
    expect(pages).toBeGreaterThan(30);
    expect(problems).toEqual([]);
  });
}

test.describe("installed app", () => {
  test.use({ serviceWorkers: "allow" });
  test("works offline once visited, under a sub-path", async ({ context, page }) => {
    await page.goto("index.html");
    await page.evaluate(() => navigator.serviceWorker.ready);
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    const manifest = await page.evaluate(async () => (await fetch("manifest.webmanifest")).json());
    expect(manifest.short_name).toBe("Alibi");
    await context.setOffline(true);
    await page.goto("phone.html");
    await expect(page.locator(".join-screen h1")).toBeVisible();
    await page.goto("tv.html");
    await expect(page.locator("#gate .btn.gold")).toBeVisible();
    await page.goto("no-such-page.html");
    await expect(page.locator("h1")).toHaveText("No connection");
  });
});
