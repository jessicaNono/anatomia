// Optional Playwright smoke check against a production build on localhost.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
const playwright = createRequire(import.meta.url)("playwright");
const url = process.env.ANATOMIA_URL ?? "http://127.0.0.1:3198/";
const engine = process.argv[2] ?? "chromium";
const browser = await playwright[engine].launch(
  engine === "chromium"
    ? {
        channel: "chrome",
        args: ["--enable-unsafe-swiftshader"],
      }
    : {},
);

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 }, locale: "fr-FR", hasTouch: true });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const ready = async () => {
    await page.locator('.viewer-canvas[data-scene-state="ready"]').waitFor();
    await page.waitForTimeout(1250);
  };
  const details = page.locator(".scene-files");
  const mobile = () => page.viewportSize().width < 760;
  const activate = (button) => mobile() ? button.tap() : button.press("Enter");
  async function panel() {
    const trigger = page.locator(".mobile-info-button");
    if (mobile() && (await trigger.getAttribute("aria-expanded")) !== "true") await trigger.tap();
    await details.waitFor();
    if (!(await details.evaluate((el) => el.open))) await activate(details.locator("summary"));
    await details.locator("button:enabled").first().waitFor();
    // Opening the mobile sheet resizes the canvas and may start a camera transition.
    if (mobile()) await ready();
  }
  async function save() {
    await panel();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      activate(details.locator("button").first()),
    ]);
    return JSON.parse(await readFile(await download.path(), "utf8"));
  }
  async function load(data) {
    await panel();
    const [chooser] = await Promise.all([
      page.waitForEvent("filechooser"),
      activate(details.locator("button").last()),
    ]);
    await chooser.setFiles({
      name: "scene.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(data)),
    });
  }
  await page.goto(url);
  await ready();
  const scenes = [await save()];
  await page.locator(".exploration-catalog input").fill("Reins");
  await page.locator(".exploration-scroll button").filter({ hasText: "Reins" }).first().click();
  await ready();
  const canvas = page.locator(".viewer-canvas canvas").first();
  const box = await canvas.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2 + 20, { steps: 10 });
  await page.mouse.up();
  await page.mouse.wheel(0, -100);
  await page.waitForTimeout(1500);
  scenes.push(await save());
  const parts = page.locator(".right-panel summary").filter({ hasText: "Pièces 3D" });
  await parts.click();
  await parts.locator("..").locator("button").first().click();
  await page.locator(".atlas-actions button").filter({ hasText: "Isoler" }).click();
  await ready();
  scenes.push(await save());
  assert.ok(scenes[2].selected && scenes[2].isolated);
  for (const [i, scene] of scenes.entries()) {
    if (i === 1) {
      await page.setViewportSize({ width: 396, height: 756 });
      await page.waitForTimeout(1200);
    }
    await load(scene);
    await ready();
    if (i === 2) {
      const label = page.locator(".anatomy-label");
      await label.waitFor();
      const bounds = await label.boundingBox();
      assert.ok(
        bounds &&
          bounds.x >= 0 &&
          bounds.y >= 0 &&
          bounds.x + bounds.width <= 396 &&
          bounds.y + bounds.height <= 756,
      );
      await label.click({ trial: true });
    }
    if (process.env.ANATOMIA_SHOTS) {
      await page.screenshot({ path: process.env.ANATOMIA_SHOTS + "/" + engine + "-" + i + ".png" });
    }
    const after = await save();
    const { pose, ...state } = scene;
    const { pose: other, ...rest } = after;
    assert.deepEqual(rest, state);
    const error = Math.max(
      Math.abs(pose.zoom - other.zoom),
      ...pose.direction.map((v, k) => Math.abs(v - other.direction[k])),
    );
    console.log(engine, i, scene.target, scene.selected, error);
    assert.ok(error < 1e-4);
  }
  await load({ ...scenes[0], catalogue: "wrong" });
  await details.getByRole("status").filter({ hasText: "incompatible" }).waitFor();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
