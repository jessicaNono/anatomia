/**
 * Browser regression checks for what jsdom cannot see: real layout, hit-testing and WebGL picking.
 * Drives an installed Chrome over the DevTools protocol, so it needs no extra dependency.
 *
 *   npm run dev            # or any other server for the app
 *   npm run test:browser   # ANATOMIA_URL and CHROME_PATH override the defaults
 *   npm run test:browser -- hover    # or "sheet": only that group
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const url = process.env.ANATOMIA_URL ?? "http://localhost:3000/";
const shots = process.env.ANATOMIA_SHOTS;
const chromePath = process.env.CHROME_PATH ?? [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].find(existsSync);
if (!chromePath) throw new Error("Chrome not found: set CHROME_PATH");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let failures = 0;
const check = (ok, name, detail) => {
  if (!ok) failures += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${detail === undefined ? "" : `  ${JSON.stringify(detail)}`}`);
};

const profile = mkdtempSync(join(tmpdir(), "anatomia-chrome-"));
const chrome = spawn(chromePath, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`,
  "--no-first-run", "--enable-unsafe-swiftshader", "--lang=fr", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });

function connect(endpoint) {
  const socket = new WebSocket(endpoint);
  const waiting = new Map();
  let next = 0;
  socket.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    const call = waiting.get(message.id);
    if (!call) return;
    waiting.delete(message.id);
    if (message.error) call.reject(new Error(message.error.message));
    else call.resolve(message.result);
  });
  const send = (method, params = {}, sessionId = undefined) => new Promise((resolve, reject) => {
    const id = ++next;
    waiting.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params, sessionId }));
  });
  return new Promise((resolve, reject) => {
    socket.addEventListener("open", () => resolve(send));
    socket.addEventListener("error", () => reject(new Error("Cannot reach Chrome")));
  });
}

/** A fresh, isolated page (empty storage and cache) at the given size. */
async function openPage(send, width, height, mobile) {
  const { browserContextId } = await send("Target.createBrowserContext");
  const { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId, width, height });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const page = (method, params) => send(method, params, sessionId);
  await page("Page.enable");
  await page("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await page("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  const until = async (expression, what, timeout = 60_000) => {
    const end = Date.now() + timeout;
    while (!await evaluate(expression)) {
      if (Date.now() > end) throw new Error(`Timed out: ${what} (${width}x${height})`);
      await sleep(20);
    }
  };
  return {
    evaluate, until,
    move: (x, y) => page("Input.dispatchMouseEvent", { type: "mouseMoved", x, y }),
    wheel: (x, y, deltaY) => page("Input.dispatchMouseEvent", { type: "mouseWheel", x, y, deltaX: 0, deltaY }),
    async drag(x, y, toX, toY) {
      await page("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1 });
      await page("Input.dispatchMouseEvent", { type: "mouseMoved", x: toX, y: toY, button: "left", buttons: 1 });
      return () => page("Input.dispatchMouseEvent", { type: "mouseReleased", x: toX, y: toY, button: "left", clickCount: 1 });
    },
    async press(x, y) {
      for (const type of ["mousePressed", "mouseReleased"]) await page("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
    },
    async enter() {
      for (const type of ["keyDown", "keyUp"]) {
        await page("Input.dispatchKeyEvent", { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: type === "keyDown" ? "\r" : undefined });
      }
    },
    async open() {
      await page("Page.navigate", { url });
      await until(`document.querySelector(".viewer-canvas")?.dataset.sceneState === "ready"`, "scene ready");
    },
    async shot(name) {
      if (!shots) return;
      mkdirSync(shots, { recursive: true });
      const { data } = await page("Page.captureScreenshot", { format: "png" });
      writeFileSync(join(shots, `${name}.png`), Buffer.from(data, "base64"));
    },
    close: () => send("Target.disposeBrowserContext", { browserContextId }),
  };
}

const clickText = (scope, text) => `(() => {
  const button = [...document.querySelectorAll(${JSON.stringify(scope)})].find((item) => item.textContent.trim().startsWith(${JSON.stringify(text)}));
  if (!button || button.disabled) return false;
  button.click();
  return true;
})()`;
const ready = `document.querySelector(".viewer-canvas").dataset.sceneState === "ready"`;
const label = `document.querySelector(".hover-tip[data-visible]")?.textContent ?? ""`;

/** At the end of the mobile strip, the reference picker and browse button must remain separate tap targets. */
async function checkAtlasStrip(page, width, height, language = "fr") {
  const result = await page.evaluate(`(async () => {
    await document.fonts.ready;
    const strip = document.querySelector(".viewer-strip");
    const picker = strip.querySelector(".exploration-reference-picker select");
    const browse = strip.querySelector(".atlas-mobile-entry");
    strip.scrollLeft = strip.scrollWidth;
    const row = strip.getBoundingClientRect();
    const a = picker.getBoundingClientRect(), b = browse.getBoundingClientRect();
    const reachable = (element, box) => box.width >= 44 && box.height >= 44 &&
      box.left >= row.left - 1 && box.right <= row.right + 1 &&
      element.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
    return {
      ok: reachable(picker, a) && reachable(browse, b) && a.right <= b.left &&
        browse.scrollWidth <= browse.clientWidth && picker.scrollWidth <= picker.clientWidth,
      picker: a.width, browse: b.width, gap: b.left - a.right,
    };
  })()`);
  if (!result.ok || width === 396) await page.shot(`atlas-${width}x${height}-${language}`);
  check(result.ok, `atlas controls ${language} ${width}x${height}: readable and reachable`, result);
}

/** With the details sheet open on a phone, the isolated organ's anchor and label stay visible and reachable. */
async function checkSheet(send, width, height, organ = "Vessie") {
  const page = await openPage(send, width, height, true);
  const name = `sheet ${width}x${height} (${organ})`;
  await page.open();
  await checkAtlasStrip(page, width, height);
  if (width === 396) {
    for (const language of ["de", "fr"]) {
      await page.evaluate(`(() => {
        const select = document.querySelector(".language-button");
        select.value = "${language}";
        select.dispatchEvent(new Event("change", { bubbles: true }));
      })()`);
      const expected = language === "de" ? "Körperteile durchsuchen" : "Parcourir les parties";
      await page.until(`document.querySelector(".atlas-mobile-entry").textContent === "${expected}"`, expected);
      if (language === "de") await checkAtlasStrip(page, width, height, language);
    }
  }
  await page.until(clickText(".body-view-switch button", "Organes"), "Organes tab");
  await page.until(`${ready} && document.querySelector(".viewer-canvas").dataset.viewMode === "organs"`, "organs view");
  await page.evaluate(`document.querySelector(".mobile-panel-button").click()`);
  await page.until(clickText(".left-panel .structure-list button", organ), `${organ} in the library`);
  await page.until(`document.querySelector(".right-panel.panel-open #structure-heading")?.textContent === ${JSON.stringify(organ)}`, `${organ} details`);
  await page.until(clickText(".right-panel .action-grid button", "Isoler"), "enabled Isoler button");
  // An annotation also appears in the full-body view. Do not measure it until isolation has actually taken effect.
  await page.until(`[...document.querySelectorAll(".right-panel .action-grid button")].some(
    button => button.textContent.trim() === "Isoler" && button.getAttribute("aria-pressed") === "true"
  ) && document.querySelector(".viewer-kicker")?.textContent.includes("Organe isolé")`, `${organ} isolation`, 3000);
  await page.until(`document.querySelector(".scene-annotation")?.style.visibility === "visible"
    && document.querySelector(".anatomy-label")?.textContent.startsWith(${JSON.stringify(organ)})`, `${organ} annotation`);
  // The camera eases to the isolated organ: wait until its anchor stops moving.
  await page.evaluate(`(async () => {
    const anchor = document.querySelector(".annotation-anchor");
    let last = "", still = 0;
    for (let turn = 0; turn < 60 && still < 5; turn++) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      const { x, y } = anchor.getBoundingClientRect();
      still = last === x + "," + y ? still + 1 : 0;
      last = x + "," + y;
    }
  })()`);
  const state = await page.evaluate(`(() => {
    const box = (selector) => { const { left, top, right, bottom } = document.querySelector(selector).getBoundingClientRect(); return { left, top, right, bottom }; };
    const viewer = box(".viewer-canvas"), anchor = box(".annotation-anchor"), text = box(".anatomy-label"), sheet = box(".right-panel");
    const at = ({ left, top, right, bottom }) => document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
    const inside = (inner) => inner.left >= viewer.left && inner.right <= viewer.right && inner.top >= viewer.top && inner.bottom <= Math.min(viewer.bottom, sheet.top);
    const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const tools = [...document.querySelectorAll(".camera-tools, .camera-tools button")].map((item) => item.getBoundingClientRect());
    const strip = document.querySelector(".viewer-strip");
    return {
      viewer: Math.round(viewer.bottom - viewer.top), strip: Math.round(strip.getBoundingClientRect().height),
      anchorInside: inside(anchor), labelInside: inside(text), anchorHit: at(anchor)?.tagName,
      labelHit: Boolean(at(text)?.closest(".anatomy-label")), labelClear: !tools.some((tool) => overlaps(tool, text)),
      closeClear: !overlaps(box(".right-panel .panel-close"), box(".right-panel .details-content")),
      pageOverflow: document.documentElement.scrollWidth > innerWidth,
    };
  })()`);
  check(state.anchorInside && state.anchorHit === "CANVAS", `${name}: anchor visible, clear of the toolbar`, state);
  check(state.labelInside && state.labelHit && state.labelClear, `${name}: label inside the viewer and clickable`);
  check(state.closeClear, `${name}: close button clear of scrolling content`);
  check(!state.pageOverflow, `${name}: no sideways overflow`);
  await page.shot(`sheet-${width}x${height}`);

  // The WebGL canvas is resized once when the sheet closes, not on every frame or in two steps.
  const sizes = await page.evaluate(`(async () => {
    const canvas = document.querySelector(".viewer-canvas canvas"), sizes = [];
    let notify;
    const observer = new ResizeObserver(() => {
      sizes.push(canvas.clientHeight);
      notify?.();
    });
    const nextSize = () => new Promise(resolve => {
      const deadline = setTimeout(() => resolve(false), 6000);
      notify = () => { clearTimeout(deadline); resolve(true); };
    });
    observer.observe(canvas);
    if (!await nextSize()) { observer.disconnect(); return sizes; }
    const changed = nextSize();
    document.querySelector(".right-panel .panel-close").click();
    // Keep observing for a second resize even on a slow software renderer.
    if (await changed) await new Promise((resolve) => setTimeout(resolve, 900));
    observer.disconnect();
    return sizes;
  })()`);
  check(sizes.length === 2 && sizes[1] > sizes[0], `${name}: closing resizes the canvas once`, sizes);
  await page.close();
}

/** One mouse move during the entrance names the organ, then the label follows the view and agrees with a click. */
async function checkHover(send) {
  const page = await openPage(send, 1440, 900, false);
  const [x, y] = [697, 304];
  await page.open();
  await sleep(300);
  await page.move(x, y);
  const reached = await page.evaluate(`document.elementFromPoint(${x}, ${y}).tagName`);
  check(reached !== "CANVAS", "first hover: the move lands before the canvas is reachable", reached);
  await sleep(2500);
  const first = await page.evaluate(label);
  check(first !== "", "first hover: label appears without a second move", first);
  await page.shot("first-hover");

  for (let step = 0; step < 13; step++) { await page.wheel(x, y, -120); await sleep(30); }
  await sleep(2000);
  const zoomed = await page.evaluate(label);
  check(zoomed !== "" && zoomed !== first, "zoom: label follows the view under a still pointer", zoomed);

  await page.evaluate(`document.querySelector(".camera-tools > button").focus()`);
  await page.enter();
  await sleep(2500);
  const recentred = await page.evaluate(label);
  check(recentred === first, "keyboard recentre: label matches the restored view", recentred);

  const release = await page.drag(x, y, x + 60, y);
  await sleep(300);
  check(await page.evaluate(label) === "", "drag: no label");
  await release();
  await page.enter();
  await sleep(2500);

  const tool = await page.evaluate(`(() => { const box = document.querySelector(".camera-tools > button").getBoundingClientRect(); return [box.left + box.width / 2, box.top + box.height / 2]; })()`);
  await page.move(...tool);
  await sleep(400);
  check(await page.evaluate(label) === "", "controls: no label over the toolbar");

  await page.move(x, y);
  await page.until(`(${label}) !== ""`, "label at the click position", 6000);
  const beforeClick = await page.evaluate(label);
  await page.press(x, y);
  await page.until(`document.querySelector(".viewer-title h1")?.textContent.startsWith(${JSON.stringify(beforeClick)})`,
    "selection matching the hover label", 6000);
  const title = await page.evaluate(`document.querySelector(".viewer-title h1").textContent`);
  check(beforeClick !== "" && title.startsWith(beforeClick), "click: selects the organ the label named", { beforeClick, title });
  await page.close();
}

try {
  const endpoint = await new Promise((resolve, reject) => {
    let log = "";
    chrome.stderr.on("data", (chunk) => {
      log += chunk;
      const match = log.match(/DevTools listening on (\S+)/);
      if (match) resolve(match[1]);
    });
    chrome.on("error", reject);
    chrome.on("exit", () => reject(new Error(`Chrome exited early\n${log}`)));
  });
  const send = await connect(endpoint);
  const only = process.argv[2];
  if (only !== "hover") {
    // Cover both sides of the short-screen breakpoint and a wrapping, two-line organ name.
    const phones = [[320, 568], [360, 640], [375, 667], [390, 844], [396, 756],
      [320, 760], [320, 761], [320, 768, "Cerveau (encéphale)"]];
    // Two pages at a time: software WebGL is CPU-bound.
    for (let index = 0; index < phones.length; index += 2) {
      await Promise.all(phones.slice(index, index + 2).map((args) => checkSheet(send, ...args)));
    }
  }
  // On its own: it depends on timing during the 1.15 s entrance.
  if (only !== "sheet") await checkHover(send);
  await send("Browser.close").catch(() => {});
} finally {
  chrome.kill();
  await sleep(500);
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* Chrome may still hold a file. */ }
}
console.log(failures ? `${failures} check(s) failed` : "All browser checks passed");
process.exit(failures ? 1 : 0);
