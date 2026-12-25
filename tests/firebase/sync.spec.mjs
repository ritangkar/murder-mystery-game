// The real Firebase transport against the local emulators, with the real security rules.
// Run with: npm run test:firebase   (needs Java; downloads firebase-tools on first use)
import { test, expect } from "@playwright/test";

const CONFIG = `export const firebaseConfig = ${JSON.stringify({
  apiKey: "demo", authDomain: "demo-alibi.firebaseapp.com", projectId: "demo-alibi", appId: "demo",
  databaseURL: "http://127.0.0.1:9000?ns=demo-alibi-default-rtdb",
  emulators: { auth: "http://127.0.0.1:9099", databaseHost: "127.0.0.1", databasePort: 9000 },
})};`;

async function device(browser, problems, name, viewport) {
  const context = await browser.newContext({ viewport });
  await context.route("**/js/config.js", (r) => r.fulfill({ contentType: "text/javascript", body: CONFIG }));
  const page = await context.newPage();
  page.on("pageerror", (e) => problems.push(`${name}: ${e.message}`));
  page.on("console", (m) => { if (/permission_denied|write failed/i.test(m.text())) problems.push(`${name}: ${m.text()}`); });
  return page;
}

const where = (tv) => tv.evaluate(() => `${document.getElementById("content").dataset.scene}:${document.getElementById("content").dataset.beat}`);
const press = async (tv) => { await tv.waitForTimeout(450); await tv.locator("body").press("ArrowRight"); };

test("three separate devices stay in step through Firebase", async ({ browser }) => {
  const problems = [];
  const tv = await device(browser, problems, "tv", { width: 1366, height: 768 });
  await tv.goto("tv.html");
  await tv.click('[data-gate="start"]');
  const code = await tv.locator(".code").getAttribute("data-code");
  await expect(tv.locator(".qr svg")).toBeVisible();

  const phones = {};
  for (const role of ["moon", "star"]) {
    const page = await device(browser, problems, role, { width: 390, height: 844 });
    await page.goto(`phone.html?room=${code}`);
    await page.click(`button[value="${role}"]`);
    await expect(page.locator("#nav button")).toHaveCount(5);
    phones[role] = page;
  }

  // A third phone cannot take a filled seat.
  const stranger = await device(browser, problems, "stranger", { width: 390, height: 844 });
  await stranger.goto(`phone.html?room=${code}`);
  await stranger.click('button[value="moon"]');
  await expect(stranger.locator(".error")).toContainText("taken");

  await expect(tv.locator('[data-action="begin"]')).toBeEnabled();
  await tv.click('[data-action="begin"]');
  for (let i = 0; i < 200 && !(await where(tv)).startsWith("1.7:"); i++) await press(tv);
  for (const page of Object.values(phones)) {
    await page.click('#overlay [data-act="role-card"]');
    await page.click('[data-act="close-card"]');
  }
  for (let i = 0; i < 40 && !(await where(tv)).startsWith("2.1:"); i++) await press(tv);
  for (let i = 0; i < 20 && !(await phones.moon.locator("#nav .count").count()); i++) await press(tv);
  for (const page of Object.values(phones)) await expect(page.locator("#nav .count")).toHaveText("2", { timeout: 10_000 });

  // Notes are shared live.
  await phones.moon.click('#nav [data-id="notes"]');
  await phones.star.click('#nav [data-id="notes"]');
  await phones.moon.fill('.add-note textarea', "one cup");
  await phones.moon.click('.add-note button');
  await expect(phones.star.locator(".note p")).toHaveText("one cup");

  // Reload the TV and a phone: same place, nothing lost.
  const before = await where(tv);
  await tv.reload();
  await tv.click('[data-gate="resume"]');
  await expect.poll(() => where(tv)).toBe(before);
  await phones.moon.reload();
  await expect(phones.moon.locator("#nav .count")).toHaveText("2");

  // A released seat tells that phone, and it can come back.
  await tv.locator("body").press("Escape");
  await tv.click('[data-menu="seat-star"]');
  await tv.click('[data-menu="yes"]');
  await expect(phones.star.locator(".join-screen")).toBeVisible();
  await phones.star.click('button[value="star"]');
  await expect(phones.star.locator("#nav button")).toHaveCount(5);

  // A phone reopened without a connection still shows what it had downloaded.
  const lost = phones.moon;
  await lost.context().route(/127\.0\.0\.1:(9000|9099)/, (r) => r.abort());
  await lost.routeWebSocket(/127\.0\.0\.1:9000/, (ws) => ws.close());
  await lost.reload();
  await expect(lost.locator(".lamp-status")).toHaveText("Reconnecting");
  await lost.click('#nav [data-id="inbox"]');
  await lost.locator("main .card").first().click();
  await expect(lost.locator("#viewer .ev")).toBeVisible();

  // Restart the chapter: progress rewinds, under the real rules.
  await tv.locator("body").press("Escape");
  await tv.click('[data-menu="restart"]');
  await tv.click('[data-menu="yes"]');
  await expect.poll(() => where(tv)).toBe("2.1:0");

  // Deleting the room closes both phones.
  await tv.locator("body").press("Escape");
  await tv.click('[data-menu="end"]');
  await tv.click('[data-menu="yes"]');
  await expect(phones.star.locator(".join-screen")).toBeVisible();
  expect(problems).toEqual([]);
});

test("a room started at Chapter 5: both hold CONFIRM together", async ({ browser }) => {
  const problems = [];
  const tv = await device(browser, problems, "tv", { width: 1366, height: 768 });
  await tv.addInitScript(() => { if (!localStorage.getItem("xa:tv")) localStorage.setItem("xa:tv", JSON.stringify({ reached: 5 })); });
  await tv.goto("tv.html");
  await tv.click('[data-chapter="5"]');
  await expect.poll(() => where(tv)).toBe("5.1:0");
  const code = await tv.evaluate(() => JSON.parse(localStorage.getItem("xa:tv")).code);
  const phones = {};
  for (const role of ["moon", "star"]) {
    const page = await device(browser, problems, role, { width: 390, height: 844 });
    await page.goto(`phone.html?room=${code}`);
    await page.click(`button[value="${role}"]`);
    await page.click('#overlay [data-act="role-card"]');
    await page.click('[data-act="close-card"]');
    phones[role] = page;
  }
  for (let i = 0; i < 30 && !(await tv.locator('#content[data-type="accusation"]').count()); i++) await press(tv);
  const { moon, star } = phones;
  for (const q of ["who", "motive", "what"]) await moon.locator(`#sheet [data-q="${q}"]`).first().click();
  for (const q of ["proof", "alibi"]) await star.locator(`#sheet button[data-q="${q}"]`).first().click();
  for (const page of [moon, star]) await expect(page.locator("#confirm")).toBeEnabled();

  const hold = async (page) => { await page.locator("#confirm").scrollIntoViewIfNeeded(); await page.locator("#confirm").hover(); await page.mouse.down(); };
  // One alone does nothing.
  await hold(moon);
  await tv.waitForTimeout(1200);
  await expect(tv.locator('#content[data-type="accusation"]')).toHaveCount(1);
  await moon.mouse.up();
  await hold(moon);
  await hold(star);
  await expect(tv.locator('#content[data-type="accusation"]')).toHaveCount(0, { timeout: 15_000 });
  await moon.mouse.up();
  await star.mouse.up();
  expect(problems).toEqual([]);
});
