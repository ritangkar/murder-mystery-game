import { test, expect } from "@playwright/test";
import * as h from "./helpers.mjs";
const { story, ev } = h;

async function shot(page, name) {
  if (h.SHOTS) await page.screenshot({ path: `${h.SHOTS}/${name}.png` });
}

test("a complete game, START to the final screen, with reloads in chapters 2, 4 and 5", async ({ context }) => {
  const { tv, phones, code, problems } = await h.setup(context);
  const visited = [];
  const reloaded = new Set();
  const checked = new Set();
  const seenItems = new Set();
  const answersSeen = new Set();
  const shot1 = new Set();

  async function checkInventory(scene) {
    const data = await h.room(tv, code);
    const delivered = Object.keys(data.delivered || {});
    for (const [role, page] of Object.entries(phones)) {
      await h.closeOverlays(page);
      await h.tab(page, "inbox");
      const shown = await page.locator("main .card").evaluateAll((els) => els.map((e) => e.dataset.id));
      const expected = delivered.filter((id) => ["shared", role].includes(ev[id].assignedTo) || data.pinned?.[id]);
      expect(shown.slice().sort(), `${role} inventory in ${scene}`).toEqual(expected.sort());
      shown.forEach((id) => seenItems.add(id));
    }
  }

  async function reloadAll(scene) {
    const before = await h.where(tv);
    await tv.reload();
    await tv.click('[data-gate="resume"]');
    await expect.poll(() => h.where(tv)).toMatchObject({ scene: before.scene });
    for (const page of Object.values(phones)) {
      await page.reload();
      await expect(page.locator("#nav button")).toHaveCount(5);
      await expect(page.locator(".join-screen")).toHaveCount(0);
    }
    expect((await h.where(tv)).scene, `after reload in ${scene}`).toBe(before.scene);
    expect((await h.where(tv)).beat).toBe(before.beat);
  }

  for (let step = 0; step < 900; step++) {
    const at = await h.where(tv);
    if (!at.scene) { await tv.waitForTimeout(100); continue; }
    if (visited.at(-1) !== at.scene) visited.push(at.scene);
    const scene = story.scenes.find((s) => s.id === at.scene);
    const beat = scene.beats[at.beat];
    const atEnd = at.beat === scene.beats.length - 1;
    const key = `${at.scene}:${at.beat}`;

    if (h.SHOTS && !["pause", "sfx", "release"].includes(at.type) && !shot1.has(key)) {
      shot1.add(key);
      await tv.waitForTimeout(at.type === "title" ? 1700 : 1500);
      await shot(tv, `tv-${at.scene}-${String(at.beat).padStart(2, "0")}`);
    }

    if (["2.3", "4.3", "5.3"].includes(at.scene) && !reloaded.has(at.scene) && at.beat === (at.scene === "5.3" ? 3 : 1)) {
      reloaded.add(at.scene);
      await reloadAll(at.scene);
      continue;
    }

    if (at.scene === "1.0" && at.beat === 0) { await tv.click('[data-action="begin"]'); await tv.waitForTimeout(450); continue; }
    if (at.type === "puzzle") {
      const puzzle = story.puzzles.find((p) => p.id === beat.id);
      const data = await h.room(tv, code);
      if (!data.solved?.[puzzle.id]?.at) {
        await h.solve(phones, puzzle);
        await expect.poll(async () => (await h.room(tv, code)).solved?.[puzzle.id]?.at).toBeTruthy();
      }
      await expect.poll(() => h.where(tv).then((w) => `${w.scene}:${w.beat}`)).not.toBe(key);
      continue;
    }
    if (at.type === "interviews" && !checked.has("iv")) {
      checked.add("iv");
      await h.interview(phones);
      for (const q of story.interviews.flatMap((v) => v.questions)) answersSeen.add(q.id);
      const data = await h.room(tv, code);
      expect(Object.keys(data.interviews || {}).length).toBe(36);
      await shot(phones.star, "phone-interviews");
      continue;
    }
    if (at.type === "accusation") {
      const data = await h.room(tv, code);
      if (!data.accusation?.submitted) {
        await h.accuse(phones, h.truth());
        await expect.poll(async () => (await h.room(tv, code)).accusation?.submitted).toBe(true);
      }
      await expect.poll(() => h.where(tv).then((w) => w.type)).not.toBe("accusation");
      continue;
    }
    if (at.type === "closingCards") {
      for (const [role, page] of Object.entries(phones)) {
        await h.closeOverlays(page);
        await expect(page.locator("#overlay .card-face h2")).toHaveText(story.closingCards[role].title);
        await shot(page, `phone-closing-${role}`);
        await page.click('[data-act="closing-done"]');
      }
    }
    if (atEnd && scene.next.type === "task" && !checked.has(at.scene)) {
      checked.add(at.scene);
      const task = scene.next.task;
      if (task === "readRole") for (const page of Object.values(phones)) await h.openRoleCard(page);
      if (task === "readReleased") {
        await checkInventory(at.scene);
        await expect(tv.locator("#continue")).toBeHidden();
        for (const page of Object.values(phones)) await h.readAll(page);
        await expect(tv.locator("#continue")).toBeVisible();
      }
      if (task.startsWith("puzzle") && beat.type !== "puzzle") await checkInventory(at.scene);
    }
    if (at.scene === "5.10" && atEnd) break;
    await h.press(tv);
  }

  expect(visited).toEqual(story.scenes.map((s) => s.id));
  await checkInventory("end");
  expect(seenItems.size).toBe(30);
  expect(answersSeen.size).toBe(36);
  const data = await h.room(tv, code);
  expect(Object.keys(data.solved).filter((k) => /^P\d$/.test(k)).length).toBe(8);
  await expect(tv.locator('[data-action="replay"]')).toBeVisible();
  await expect(tv.locator('[data-action="new"]')).toBeVisible();
  expect(problems).toEqual([]);
});
