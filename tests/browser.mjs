import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 412, height: 830 }
        : { width: 960, height: 620 },
      hasTouch: mobile,
      isMobile: mobile,
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (e) => {
      if (e.type() === "error") errors.push(e.text());
    });
    const click = (id) =>
      page
        .locator('[data-id="' + id + '"]')
        .first()
        [mobile ? "tap" : "click"]();
    await page.goto(process.env.URL || "http://localhost:5173/");
    await click("Settings");
    await page.selectOption("#Graphics", "0");
    await page.check("#mute");
    await page.reload();
    await click("Settings");
    assert(await page.isChecked("#mute"));
    await click("Back");
    await click("Play");
    await page.waitForSelector("#task");
    if (mobile) {
      await click("C");
      await page.waitForFunction(() =>
        document.querySelector("#unit").textContent.includes("Crouched"),
      );
      await click("Absorb");
      await page.waitForFunction(() =>
        document.querySelector("#unit").textContent.includes("ABSORB ON"),
      );
      await page.screenshot({ path: "/tmp/mobile.jpg" });
    } else {
      await page.keyboard.down("w");
      await page.waitForFunction(() =>
        document.querySelector("#use").textContent.includes("Dhak"),
      );
      await page.keyboard.up("w");
      await page.keyboard.press("e");
      await page.waitForFunction(() =>
        document.querySelector("#bag").textContent.includes("Dhak"),
      );
      await page.keyboard.press("q");
      await page.waitForSelector("article");
      await click("pick0");
      await page.mouse.move(450, 320);
      await page.mouse.down({ button: "right" });
      await page.mouse.click(450, 320);
      await page.mouse.up({ button: "right" });
      await page.waitForFunction(() =>
        document.querySelector("#bag").textContent.includes("Empty"),
      );
      await page.keyboard.press("Escape");
      await click("Retry");
      await page.waitForSelector("#task");
      await page.keyboard.press("Escape");
      await click("Main menu");
      await page.waitForSelector("nav");
    }
    assert.deepEqual(errors, []);
    console.log(mobile ? "Touch controls passed" : "Desktop flow passed");
    await page.close();
  }
} finally {
  console.log(errors);
  await browser.close();
}
