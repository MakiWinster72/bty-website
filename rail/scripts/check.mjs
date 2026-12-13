import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
const url = process.argv[2] || "http://127.0.0.1:5174/";
const page = await browser.newPage({
  viewport: { width: 1000, height: 660 },
  reducedMotion: "reduce",
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (e) => {
  if (e.type() === "error") errors.push(e.text());
});
try {
  if (process.env.RAIL_TOUR) {
    // Advance only frame timestamps; keep GSAP transitions on the browser clock.
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 480, height: 300 });
    await page.addInitScript(() => {
      const raf = window.requestAnimationFrame.bind(window);
      let previous = -1,
        virtual = performance.now();
      window.requestAnimationFrame = (fn) =>
        raf((t) => {
          if (t !== previous) {
            previous = t;
            virtual += 500;
          }
          fn(virtual);
        });
    });
    await page.goto(url);
    for (const name of [
      "汐見海岸",
      "夏の車窓",
      "午後の電車",
      "汐見駅",
      "青葉の丘",
      "汐見海岸",
    ]) {
      await page
        .locator(".name")
        .filter({ hasText: name })
        .waitFor({ timeout: 60000 });
      console.log("tour:", name);
    }
    assert.deepEqual(errors, []);
  } else {
    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForSelector("main");
    async function capture(i) {
      await page.waitForFunction(
        () => getComputedStyle(document.querySelector("#fade")).opacity === "0",
      );
      await page.screenshot({ path: `/tmp/rail-view-${i}.jpg`, quality: 92 });
      console.log("captured", i);
    }
    await capture(1);
    for (const [i, name] of [
      "夏の車窓",
      "午後の電車",
      "汐見駅",
      "青葉の丘",
    ].entries()) {
      await page.keyboard.press(String(i + 2));
      await page.getByText(name, { exact: true }).waitFor();
      await capture(i + 2);
    }
    await page.click("#settings");
    for (const text of ["强风", "多云", "中", "傍晚"])
      await page.getByText(text, { exact: true }).click();
    await page.click("#settings");
    await page.click("#sound");
    await page.click("#fly");
    assert.equal(await page.innerText(".name"), "自由探索");
    await page.keyboard.down("w");
    await page.mouse.move(400, 280);
    await page.mouse.down();
    await page.mouse.move(450, 260);
    await page.mouse.up();
    await page.keyboard.up("w");
    await page.keyboard.press("h");
    assert.ok(await page.isHidden("main"));
    await page.mouse.click(20, 20);
    await page.waitForSelector("main");
    const file = page.waitForEvent("download");
    await page.click("#photo");
    assert.match((await file).suggestedFilename(), /png$/);
    await capture("evening");
    await page.setViewportSize({ width: 375, height: 812 });
    await page.reload({ waitUntil: "networkidle" });
    await capture("mobile");
    await page.click("#settings");
    await capture("settings");
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    await page.reload();
    await page.waitForSelector("article");
    assert.deepEqual(errors, []);
    console.log("OK");
  }
} finally {
  await browser.close();
}
