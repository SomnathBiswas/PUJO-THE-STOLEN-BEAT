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
        ? { width: 830, height: 412 }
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
    await page.addInitScript(() => {
      // Measure the actual signal routed to the browser destination.
      const connect = AudioNode.prototype.connect;
      AudioNode.prototype.connect = function (target, ...args) {
        if (target === this.context.destination) {
          const meter = this.context.createAnalyser();
          connect.call(this, meter);
          const samples = new Float32Array(meter.fftSize);
          window.peak = 0;
          setInterval(() => {
            meter.getFloatTimeDomainData(samples);
            for (const sample of samples)
              window.peak = Math.max(window.peak, Math.abs(sample));
          }, 40);
        }
        return connect.call(this, target, ...args);
      };
    });
    await page.goto(process.env.URL || "http://localhost:5173/");
    await click("Settings");
    await page.selectOption("#Graphics", "0");
    await page.check("#mute");
    await page.reload();
    await click("Settings");
    assert(await page.isChecked("#mute"));
    await page.uncheck("#mute");
    assert(!(await page.isChecked("#drums")));
    await page.check("#drums");
    await click("Back");
    await click("Mission Select");
    await page.selectOption("#Mode", "3");
    await click("Begin");
    if (!mobile) await page.screenshot({ path: "/tmp/brief.jpg" });
    await click("Listen");
    await page.waitForFunction(() => window.peak > 0.01);
    await click("Launch");
    await page.waitForSelector("#task");
    await page.evaluate(() => (window.peak = 0));
    await page.waitForFunction(() => window.peak > 0.02);
    console.log("Game audio peak", await page.evaluate(() => window.peak));
    if (mobile) {
      const pad = await page.locator("#stick").boundingBox();
      const cdp = await page.context().newCDPSession(page);
      const point = { x: pad.x + 48, y: pad.y + 48 };
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [point],
      });
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: point.x - 9, y: point.y - 25 }],
      });
      await page.waitForFunction(() =>
        document.querySelector("#use").textContent.includes("Dhak"),
      );
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await click("E");
      await page.waitForFunction(() =>
        document.querySelector("#bag").textContent.includes("Dhak"),
      );
      await click("Aim");
      await page.touchscreen.tap(410, 214);
      await page.waitForFunction(() =>
        document.querySelector("#bag").textContent.includes("Empty"),
      );
      await click("C");
      await page.waitForFunction(() =>
        document.querySelector("#unit").textContent.includes("Crouched"),
      );
      await click("Absorb");
      await page.waitForFunction(() =>
        document.querySelector("#unit").textContent.includes("ABSORB ON"),
      );
      await page.screenshot({ path: "/tmp/mobile.jpg" });
      await page.setViewportSize({ width: 412, height: 830 });
      await page.waitForSelector("#rotate.visible");
      await page.setViewportSize({ width: 830, height: 412 });
      await page.waitForSelector("#rotate", { state: "hidden" });
      await click("Resume");
      await page.waitForSelector("#task");
    } else {
      await page.screenshot({ path: "/tmp/pujo-open.jpg" });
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
      await click("Mission Select");
      for (let i = 0; i < 5; i++) {
        await click("chapter" + i);
        assert.equal(
          await page
            .locator(".chapter[aria-pressed=true]")
            .getAttribute("data-id"),
          "chapter" + i,
        );
      }
      await click("Begin");
      await page.waitForSelector("article h2:has-text('The Final Procession')");
      await page.screenshot({ path: "/tmp/ferry.jpg" });
      await click("Main menu");
    }
    assert.deepEqual(errors, []);
    console.log(mobile ? "Touch controls passed" : "Desktop flow passed");
    await page.close();
  }
} finally {
  console.log(errors);
  await browser.close();
}
