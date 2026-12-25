import fs from "node:fs";
import { expect } from "@playwright/test";

export const story = JSON.parse(fs.readFileSync("data/story.json", "utf8"));
export const ev = Object.fromEntries(story.evidence.map((e) => [e.id, e]));
export const SHOTS = process.env.SHOTS;

export function watch(page, problems, name) {
  page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !m.text().includes("blocked by Playwright")) problems.push(`${name} ${m.type()}: ${m.text()}`); });
  page.on("pageerror", (e) => problems.push(`${name} exception: ${e.message}`));
  page.on("requestfailed", (r) => { if (r.failure()?.errorText !== "net::ERR_ABORTED") problems.push(`${name} failed: ${r.url()}`); });
  page.on("response", (r) => { if (r.status() >= 400) problems.push(`${name} ${r.status()}: ${r.url()}`); });
}

const phoneViewport = { width: 390, height: 844 };

/** START, then two phones join. chapter > 1 uses "Start from Chapter N". */
export async function setup(context, { chapter = 1, viewport } = {}) {
  const problems = [];
  const tv = await context.newPage();
  watch(tv, problems, "tv");
  // Must be set before START, which puts the window into full screen.
  if (viewport) await tv.setViewportSize(viewport);
  if (chapter > 1) await tv.addInitScript((c) => { if (!localStorage.getItem("xa:tv")) localStorage.setItem("xa:tv", JSON.stringify({ reached: c })); }, chapter);
  await tv.goto("tv.html?demo=1");
  await tv.click(chapter > 1 ? `[data-chapter="${chapter}"]` : '[data-gate="start"]');
  let code;
  if (chapter === 1) code = await tv.locator(".code").getAttribute("data-code");
  else code = await tv.evaluate(() => JSON.parse(localStorage.getItem("xa:tv")).code);
  const phones = {};
  for (const role of ["moon", "star"]) {
    const page = await context.newPage();
    await page.setViewportSize(phoneViewport);
    watch(page, problems, role);
    await page.goto(`phone.html?room=${code}&demo=1&role=${role}`);
    await expect(page.locator("#nav button")).toHaveCount(5);
    phones[role] = page;
  }
  // Later chapters offer the identity card straight away.
  if (chapter > 1) for (const page of Object.values(phones)) await openRoleCard(page);
  return { tv, phones, code, problems };
}

export const where = (tv) => tv.evaluate(() => {
  const c = document.getElementById("content");
  return { scene: c.dataset.scene, beat: Number(c.dataset.beat), type: c.dataset.type };
});

export const room = (tv, code) => tv.evaluate((code) => {
  const out = {};
  const prefix = `xa:room:${code}:`;
  for (const k of Object.keys(localStorage)) {
    if (!k.startsWith(prefix)) continue;
    const parts = k.slice(prefix.length).split("/");
    let node = out;
    parts.slice(0, -1).forEach((p) => { node = node[p] ||= {}; });
    node[parts.at(-1)] = JSON.parse(localStorage.getItem(k));
  }
  return out;
}, code);

export async function press(tv) {
  await tv.waitForTimeout(430);
  await tv.locator("body").press("ArrowRight");
}

export async function tab(page, id) {
  await page.click(`#nav [data-id="${id}"]`);
}

export async function closeOverlays(page) {
  if (await page.locator("#viewer").isVisible()) await page.click('[data-act="close-viewer"]');
  await expect(page.locator("#overlay .flash")).toHaveCount(0, { timeout: 5000 });
}

export async function readAll(page) {
  await closeOverlays(page);
  await tab(page, "inbox");
  for (;;) {
    const next = page.locator("main .card.unread").first();
    if (!(await next.count())) return;
    await next.click();
    await page.click('[data-act="close-viewer"]');
  }
}

export async function openRoleCard(page) {
  await closeOverlays(page);
  await page.click('#overlay [data-act="role-card"]');
  await page.click('[data-act="close-card"]');
}

export async function answerPart(page, part, value) {
  if (part.type === "match") {
    for (const row of part.rows) await page.click(`#sheet [data-part="${part.id}"][data-row="${row}"][data-value="${value[row]}"]`);
  } else await page.click(`#sheet [data-part="${part.id}"][data-value="${value}"]`);
}

export async function solve(phones, puzzle, values = {}) {
  for (const part of puzzle.parts) {
    const page = phones[part.role];
    await closeOverlays(page);
    await expect(page.locator("#sheet h2", { hasText: puzzle.title })).toBeVisible();
    await answerPart(page, part, values[part.role] ?? part.answer);
    await page.click('#sheet [data-act="lock"]');
  }
}

export async function pin(page, id) {
  await closeOverlays(page);
  await tab(page, "inbox");
  await page.click(`main [data-id="${id}"]`);
  const button = page.locator('#viewer [data-act="pin"]');
  await button.click();
  // The first pin of a game suggests telling your partner first.
  if (await button.isVisible().catch(() => false)) await button.click();
  await expect(page.locator("#viewer .pinned-note")).toBeVisible();
  await page.click('[data-act="close-viewer"]');
}

export async function interview(phones) {
  for (const role of ["moon", "star"]) {
    await closeOverlays(phones[role]);
    await tab(phones[role], "interviews");
  }
  for (const iv of story.interviews) {
    const page = phones[iv.interviewer];
    const partner = phones[iv.interviewer === "moon" ? "star" : "moon"];
    await tab(page, "interviews");
    const open = page.locator(`main [data-act="suspect"][data-id="${iv.suspect}"]`);
    if (!(await open.count())) await page.click('main [data-key="backiv"]');
    await open.click();
    for (const q of iv.questions) {
      for (const id of q.requiresShared || []) {
        if (ev[id].assignedTo === "shared") continue;
        const holder = ev[id].assignedTo === iv.interviewer ? page : partner;
        const ask = page.locator(`main [data-act="ask"][data-id="${q.id}"]`);
        if (await ask.count()) continue; // already unlocked by an earlier pin
        await expect(page.locator("main .locked").first()).toBeVisible();
        await pin(holder, id);
        await tab(page, "interviews");
      }
      await page.click(`main [data-act="ask"][data-id="${q.id}"]`);
    }
    await page.click('main [data-key="backiv"]');
  }
}

export async function accuse(phones, values) {
  for (const q of story.accusation.questions) {
    const page = q.id === "who" || q.id === "what" ? phones.moon : phones.star;
    await closeOverlays(page);
    if (q.type === "single") await page.click(`#sheet [data-q="${q.id}"][data-value="${values[q.id]}"]`);
    else for (const id of values[q.id]) await page.click(`#sheet [data-q="${q.id}"][data-value="${id}"]`);
  }
  await phones.moon.click("#confirm");
  await phones.star.click("#confirm");
}

export const truth = () => Object.fromEntries(story.accusation.questions.map((q) => [q.id, q.type === "single" ? q.answer : q.accept.slice(0, q.pick)]));
