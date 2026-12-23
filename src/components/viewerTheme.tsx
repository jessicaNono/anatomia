"use client";

import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import type { Locale } from "../features/technical-demo/anatomyData";
import { Icon } from "./Icon";

/**
 * The 3D viewer can be a dark lightbox (default) or a light drafting table.
 * The choice is a per-browser convenience: kept in localStorage, shared by the atlas and the brain lab,
 * and synced across tabs. The live value is held in memory; persistence is optional, so a browser that denies
 * storage (private mode, quota, policy) still switches theme for the page's lifetime.
 */
export type ViewerTheme = "dark" | "light";

const key = "anatomia:viewer-theme";
const changeEvent = "anatomia:viewer-theme";
const parse = (value: string | null): ViewerTheme => value === "light" ? "light" : "dark";

/** In-memory source of truth, seeded once from storage. */
let current: ViewerTheme | null = null;

function read(): ViewerTheme {
  if (current === null) {
    try { current = parse(window.localStorage.getItem(key)); } catch { current = "dark"; }
  }
  return current;
}
function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    // Another tab changed (or cleared) the theme: adopt it without touching storage again.
    if (event.key !== key && event.key !== null) return;
    current = parse(event.key === null ? null : event.newValue);
    onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(changeEvent, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(changeEvent, onChange);
  };
}

export function useViewerTheme(): ViewerTheme {
  return useSyncExternalStore(subscribe, read, () => "dark");
}

/** Test hook: forget the in-memory value so the next read seeds from storage again. */
export function resetViewerThemeCache() { current = null; }

function apply(next: ViewerTheme) {
  current = next;
  try { window.localStorage.setItem(key, next); } catch { /* storage unavailable: theme lasts for this page only */ }
  window.dispatchEvent(new Event(changeEvent));
}

/**
 * Switches the theme with a ripple: the new viewer is revealed in a circle growing from the toggle until it
 * reaches the viewer's farthest corner. Uses a view transition, so the WebGL frame is captured like any pixel.
 * Instant where view transitions are missing or motion is reduced.
 */
export function setViewerTheme(next: ViewerTheme, origin?: HTMLElement | null) {
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (reduce || typeof document.startViewTransition !== "function") {
    apply(next);
    return;
  }
  const button = origin?.getBoundingClientRect();
  const surface = origin?.closest<HTMLElement>(".viewer-canvas, .lab-viewport") ?? null;
  const area = surface?.getBoundingClientRect() ?? new DOMRect(0, 0, innerWidth, innerHeight);
  // Ripple coordinates are local to the viewer: it gets its own transition layer, so the wave stays inside it.
  const x = (button ? button.left + button.width / 2 : area.left + area.width / 2) - area.left;
  const y = (button ? button.top + button.height / 2 : area.top + area.height / 2) - area.top;
  const radius = Math.hypot(Math.max(x, area.width - x), Math.max(y, area.height - y));
  const layer = surface ? "viewer-surface" : "root";

  document.documentElement.dataset.themeTransition = "";
  if (surface) surface.style.viewTransitionName = layer;
  const transition = document.startViewTransition(() => flushSync(() => apply(next)));
  transition.ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      // Strong ease-out: the wave leaves the button at once and slows as it spreads, like a ripple on water.
      { duration: 720, easing: "cubic-bezier(.23, 1, .32, 1)", pseudoElement: `::view-transition-new(${layer})` },
    );
  }).catch(() => { /* transition skipped: the theme is already applied */ });
  transition.finished.finally(() => {
    delete document.documentElement.dataset.themeTransition;
    if (surface) surface.style.viewTransitionName = "";
  }).catch(() => {});
}

const labels = {
  fr: { light: "Visionneuse claire", dark: "Visionneuse sombre" },
  en: { light: "Light viewer", dark: "Dark viewer" },
  de: { light: "Heller Viewer", dark: "Dunkler Viewer" },
} satisfies Record<Locale, Record<ViewerTheme, string>>;

export function ViewerThemeToggle({ locale, className = "" }: { locale: Locale; className?: string }) {
  const theme = useViewerTheme();
  const next: ViewerTheme = theme === "dark" ? "light" : "dark";
  return <button type="button" className={`viewer-theme-toggle ${className}`} aria-label={labels[locale][next]} title={labels[locale][next]}
    data-theme={theme} onClick={(event) => setViewerTheme(next, event.currentTarget)}>
    <span className="theme-icon theme-icon-sun"><Icon name="sun" /></span>
    <span className="theme-icon theme-icon-moon"><Icon name="moon" /></span>
  </button>;
}
