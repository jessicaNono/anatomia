// Local Playwright smoke tests. All responses are scripted fixtures.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
const playwright = createRequire(import.meta.url)("playwright");
const url = new URL(process.env.ANATOMIA_EXPERIMENT_URL ?? "http://127.0.0.1:3000/experience-01");
assert(["localhost", "127.0.0.1"].includes(url.hostname));
const engine = process.argv[2] ?? "chromium";
const browser = await playwright[engine].launch(
  engine === "chromium" ? { channel: "chrome", args: ["--enable-unsafe-swiftshader"] } : {},
);
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 940 },
    hasTouch: true,
    locale: "fr-FR",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(20000);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const ready = async () => {
    await page.locator("section[data-state=ready] canvas").waitFor();
    assert(await page.locator("canvas").evaluate((el) => el.width > 200 && el.height > 200));
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  };
  const shot = async (label) => {
    if (process.env.ANATOMIA_SHOTS)
      await page.screenshot({
        fullPage: true,
        path: process.env.ANATOMIA_SHOTS + "/" + engine + "-" + label + ".png",
      });
  };
  const next = page.locator("[data-advance]");
  const start = page.locator("[data-start]");
  const download = async (name) => {
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name }).click(),
    ]);
    return readFile(await file.path(), "utf8");
  };
  async function block(label) {
    for (let i = 0; i < 4; i++) {
      await ready();
      const choice = button("Repère 1");
      await choice.waitFor();
      assert(await next.isDisabled());
      await choice.tap();
      assert.equal(await choice.getAttribute("aria-pressed"), "true");
      if (i === 0) await shot(label);
      await next.click();
    }
    await ready();
    const sliders = page.getByRole("slider");
    await sliders.first().waitFor();
    assert.equal(await sliders.count(), 4);
    for (const input of await sliders.all()) await input.press("ArrowRight");
    await shot(label + "-pose");
    await next.click();
  }
  async function rows(n) {
    await page.getByText("Votre bilan", { exact: true }).waitFor();
    const data = JSON.parse(await download(/Exporter JSON/));
    assert.equal(data.rows.length, n);
    for (const r of data.rows) {
      assert(r.elapsedMs > 0);
      if (r.target === "placement") {
        assert.deepEqual(
          r.pose,
          r.initial.map((x) => x + 1),
        );
        assert.equal(r.angleDeg, Math.abs(r.pose[3]));
        assert.equal(r.distanceMm, Math.hypot(...r.pose.slice(0, 3)));
      } else if (r.stage !== "learn") {
        assert.equal(r.selection, r.options[0]);
        assert.equal(r.correct, r.selection === r.target);
      }
    }
    for (const p of data.phases) {
      assert.equal(p.total, 4);
      assert.equal(p.hits, data.rows.filter((r) => r.stage === p.stage && r.correct === true).length);
    }
    assert.equal((await download(/Exporter CSV/)).trim().split(/\r?\n/).length, n + 1);
    return data;
  }
  if (process.argv.includes("--failure")) {
    await page.route("**/male-urinary-v1.10.glb", (route) => route.abort(), { times: 1 });
    await page.goto(url.href);
    await button("Réessayer").click();
    await ready();
    // React may report the intentionally aborted GLB to the browser as well.
    if (errors.length) assert.match(errors.shift(), /^Could not load .*male-urinary-v1\.10\.glb:/);
    assert.deepEqual(errors, []);
    console.log("GLB failure and retry passed");
  } else {
    await page.goto(url.href);
    await ready();
    await shot("welcome");
    if (process.argv.includes("--timed")) {
      await button("Parcours chronométré").click();
      await start.click();
      await ready();
      await page.evaluate(() => {
        Object.defineProperty(document, "hidden", { value: true, configurable: true });
        document.dispatchEvent(new Event("visibilitychange"));
      });
      await page.getByText("En pause").waitFor();
      await page.waitForTimeout(1100);
      await page.evaluate(() => {
        delete document.hidden;
        document.dispatchEvent(new Event("visibilitychange"));
      });
      await button("Repère 1").waitFor({ timeout: 95000 });
      await block("immediate");
      const data = await rows(9);
      assert.equal(data.rows[0].interruptions, 1);
      assert(data.rows.slice(0, 4).every((r) => r.elapsedMs >= 15000));
      const ticket = await download(/retour.json/);
      await button("Nouvel essai").click();
      await ready();
      const load = () =>
        page
          .locator("input[type=file]")
          .setInputFiles({ name: "retour.json", mimeType: "application/json", buffer: Buffer.from(ticket) });
      await load();
      await page.getByText(/Sept jours ne/).waitFor();
      await page.evaluate(() => {
        const now = Date.now;
        Date.now = () => now() + 7 * 86400000;
      });
      await load();
      await block("transfer");
      await block("retention");
      const second = await rows(10);
      assert.equal(second.arm, data.arm);
      assert.equal(second.id, data.id);
      assert(second.elapsedToFollowUpMs >= 7 * 86400000);
      console.log(
        "Timed, real exposure durations (ms)",
        data.rows.slice(0, 4).map((r) => r.elapsedMs),
        "and simulated return passed",
      );
    } else {
      for (const [lang, title] of [
        ["de", "Die Niere finden"],
        ["en", "Find the kidney"],
        ["fr", "Retrouver le rein"],
      ]) {
        await page.locator("header select").selectOption(lang);
        assert.equal(await page.locator("h1").innerText(), title);
      }
      for (const arm of ["A", "B"]) {
        await page.locator("main select").selectOption(arm);
        await start.click();
        await ready();
        if (arm === "A") {
          await button("Dos").tap();
          assert.equal(await button("Dos").getAttribute("aria-pressed"), "true");
          // A responsive reframe must keep the actual projection in sync with the button.
          const canvas = page.locator("canvas");
          const plate = async () => {
            // Wait for React, the on-demand WebGL draw and the browser compositor.
            await page.evaluate(() => new Promise((resolve) => {
              requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            }));
            const box = await canvas.boundingBox();
            return page.screenshot({
              clip: { x: box.x, y: box.y + box.height * 0.25, width: box.width, height: box.height / 2 },
            });
          };
          const initialWidth = await canvas.evaluate((el) => el.width);
          await page.setViewportSize({ width: 375, height: 790 });
          await page.waitForFunction((w) => document.querySelector("canvas").width < w, initialWidth);
          await page.setViewportSize({ width: 1440, height: 940 });
          await page.waitForFunction((w) => document.querySelector("canvas").width === w, initialWidth);
          const resizedBack = await plate();
          await button("Face").tap();
          const front = await plate();
          await button("Dos").tap();
          const back = await plate();
          assert(!front.equals(back), "Front and back projections should differ");
          assert(resizedBack.equals(back), "Resizing changed the selected back projection");
        } else assert.equal(await button("Détacher").count(), 0);
        page.once("dialog", (d) => d.accept());
        await button("× Quitter").click();
        await ready();
      }
      await start.click();
      await ready();
      await shot("context");
      await next.click();
      await ready();
      await button("Détacher").tap();
      await button("Restaurer").waitFor();
      await shot("isolated");
      const { x, y, width, height } = await page.locator("canvas").boundingBox();
      await page.mouse.move(x + width / 2, y + height / 2);
      await page.mouse.down();
      await page.mouse.move(x + width / 2 + 120, y + height / 2 + 30, { steps: 10 });
      await page.mouse.up();
      await page.waitForTimeout(180);
      await button("Restaurer").tap();
      for (let i = 0; i < 3; i++) {
        await ready();
        await next.click();
      }
      await block("immediate");
      await page.setViewportSize({ width: 375, height: 790 });
      await block("mobile");
      await page.setViewportSize({ width: 1440, height: 940 });
      await block("retention");
      const data = await rows(19);
      assert.equal(data.simulatedDelay, true);
      assert.deepEqual(
        data.rows.filter((r) => r.target === "placement").map((r) => r.body),
        ["male", "female", "male"],
      );
      assert(data.rows[1].actions.some((a) => a.kind === "detach"));
      assert(data.rows[1].camera.some((s) => Math.abs(s.direction[0]) > 0.01));
      await shot("results");
      console.log("Three methods, languages, touch, transfer, placement, scores and exports passed");
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
