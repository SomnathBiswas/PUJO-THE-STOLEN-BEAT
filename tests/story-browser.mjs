// Dev-server integration. Instrument the real simulation for deterministic positioning,
// then use actual UI actions for the silent puzzle, retry, retrieval and extraction.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1024, height: 690 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  await page.goto("http://localhost:5173/");
  await page.evaluate(async () => {
    const { Game } = await import(
      performance
        .getEntriesByType("resource")
        .find((e) => e.name.includes("/src/game.ts")).name
    );
    const tick = Game.prototype.tick;
    Game.prototype.tick = function (...args) {
      window.mission = this;
      return tick.apply(this, args);
    };
  });
  const click = (id) =>
    page
      .locator('[data-id="' + id + '"]')
      .first()
      .click();
  await click("Settings");
  await page.selectOption("#Graphics", "0");
  await page.check("#mute");
  await click("Back");
  await click("Play");
  await page.click('[data-story="skip"]');
  await click("Launch");
  await page.waitForFunction(() => window.mission);
  assert.match(await page.innerText("#task"), /Sun Disc.*gate/is);
  assert(!(await page.isVisible("#beat")));
  await page.screenshot({ path: "/tmp/story.jpg" });
  await page.evaluate(() => {
    window.mission.player = { ...mission.vault };
  });
  await page.waitForFunction(() =>
    document.querySelector("#use").textContent.includes("Solve"),
  );
  await page.keyboard.press("e");
  const wait = () => page.waitForSelector(".pads button:enabled");
  await wait();
  await page.screenshot({ path: "/tmp/lock.jpg" });
  const pattern = await page.locator(".pattern span").allTextContents();
  const pads = pattern.map((n) =>
    ["Bell", "Drum", "Knock"].findIndex((v) => n.includes(v)),
  );
  await click("pad" + pads[1]);
  assert.match(await page.innerText(".feedback"), /Try again/);
  await click("Replay");
  await wait();
  for (const i of pads) await click("pad" + i);
  await page.waitForFunction(() =>
    document.querySelector("#use").textContent.includes("Take"),
  );
  await page.keyboard.press("e");
  await page.waitForFunction(() => mission.loot);
  await page.evaluate(() => {
    mission.player = { ...mission.exit };
  });
  await page.waitForFunction(() => mission.cool <= 0);
  await page.keyboard.press("e");
  await page.waitForSelector('article h2:has-text("Extracted")');
  assert.deepEqual(errors, []);
  console.log(
    "Muted Story UI passed: gate objective, pattern, retry, replay, pickup, extraction",
  );
} finally {
  await browser.close();
}
