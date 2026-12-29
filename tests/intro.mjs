import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  for (const [w, h, name] of [
    [844, 390, "phone"],
    [1024, 768, "tablet"],
    [1280, 800, "desktop"],
  ]) {
    const touch = name !== "desktop";
    const page = await browser.newPage({
      hasTouch: touch,
      isMobile: touch,
      viewport: touch ? { width: h, height: w } : { width: w, height: h },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(12000);
    await page.goto(process.env.URL || "http://127.0.0.1:4173/");
    if (touch) {
      await page.waitForSelector("#rotate.visible");
      await page.setViewportSize({ width: w, height: h });
      await page.waitForSelector("#rotate", { state: "hidden" });
    }
    const click = (selector) =>
      page.locator(selector)[touch ? "tap" : "click"]();
    await click("[data-id=Play]");
    await page.waitForSelector(".f0.current");
    await click("[data-story=pause]");
    await page.waitForTimeout(900);
    await page.screenshot({ path: "/tmp/" + name + "0.jpg" });
    await click("[data-story=next]");
    await click("[data-story=prev]");
    await page.waitForSelector(".f0.current");
    await click("[data-story=next]");
    await click("[data-story=next]");
    await page.waitForTimeout(900);
    await page.screenshot({ path: "/tmp/" + name + "2.jpg" });
    await click("[data-story=next]");
    await click("[data-story=next]");
    await page.waitForSelector("[data-id=Launch]");
    await page.waitForTimeout(350);
    await page.screenshot({ path: "/tmp/" + name + "4.jpg" });
    assert.deepEqual(errors, []);
    console.log(name, "passed");
    await page.close();
  }
} finally {
  await browser.close();
}
