import { useLayoutEffect, type DependencyList, type RefObject } from "react";

/**
 * Picks the first compaction level (0 = full) at which `overflows()` is false, applying each level before measuring.
 * Returns the chosen level; `max` is used when nothing fits.
 */
export function chooseFitLevel(max: number, apply: (level: number) => void, overflows: () => boolean) {
  for (let level = 0; level < max; level++) {
    apply(level);
    if (!overflows()) return level;
  }
  apply(max);
  return max;
}

/**
 * True when the content no longer fits: something pokes out past the element's edges, a shrunk group (such as the
 * nav) is narrower than its own content, or two neighbouring items overlap.
 */
export function overflowsHorizontally(element: HTMLElement) {
  if (element.scrollWidth > element.clientWidth + 1) return true;
  const { left, right } = element.getBoundingClientRect();
  for (const child of element.querySelectorAll<HTMLElement>("*")) {
    const box = child.getBoundingClientRect();
    if (!box.width) continue;
    if (box.right > right + 0.5 || box.left < left - 0.5) return true;
    if (child.children.length && child.scrollWidth > child.clientWidth + 1 && getComputedStyle(child).display !== "inline") return true;
  }
  const items = [...element.children].filter((item): item is HTMLElement => item instanceof HTMLElement && item.getBoundingClientRect().width > 0);
  for (let index = 1; index < items.length; index++) {
    if (items[index].getBoundingClientRect().left < items[index - 1].getBoundingClientRect().right - 0.5) return true;
  }
  return false;
}

/**
 * Priority+ collapsing for a toolbar whose content depends on language and configuration: writes `data-fit="n"` on
 * the element, choosing the smallest level whose CSS makes everything fit. Re-measured whenever the element resizes
 * or `deps` change (locale, optional links…). The attribute is set directly, so measuring never re-renders React.
 */
export function useFitLevel(ref: RefObject<HTMLElement | null>, max: number, deps: DependencyList) {
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const fit = () => chooseFitLevel(max, (level) => { element.dataset.fit = String(level); }, () => overflowsHorizontally(element));
    fit();
    let width = element.clientWidth;
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(() => {
      // Only width matters; ignoring other changes also stops the observer from reacting to its own adjustments.
      if (element.clientWidth === width) return;
      width = element.clientWidth;
      fit();
    }) : null;
    observer?.observe(element);
    // Web fonts change label widths after first paint.
    let live = true;
    document.fonts?.ready.then(() => { if (live) fit(); }).catch(() => {});
    return () => {
      live = false;
      observer?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- deps are the caller's content keys
  }, [ref, max, ...deps]);
}
