import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ViewerThemeToggle, resetViewerThemeCache, setViewerTheme, useViewerTheme } from "./viewerTheme";

const key = "anatomia:viewer-theme";

function Probe() {
  return <output data-testid="theme">{useViewerTheme()}</output>;
}

beforeEach(() => {
  // Reduced motion takes the synchronous path: no view transition in jsdom.
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("reduce"), media: query,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false }));
  window.localStorage.clear();
  resetViewerThemeCache();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("persists the choice and restores it on the next visit", () => {
  render(<Probe />);
  act(() => setViewerTheme("light"));
  expect(screen.getByTestId("theme")).toHaveTextContent("light");
  expect(window.localStorage.getItem(key)).toBe("light");

  cleanup();
  resetViewerThemeCache();
  render(<Probe />);
  expect(screen.getByTestId("theme")).toHaveTextContent("light");
});

it("still switches theme when storage rejects writes", () => {
  render(<><Probe /><ViewerThemeToggle locale="en" /></>);
  act(() => setViewerTheme("light"));
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("Quota exceeded", "QuotaExceededError");
  });

  fireEvent.click(screen.getByRole("button", { name: "Dark viewer" }));
  expect(screen.getByTestId("theme")).toHaveTextContent("dark");
  fireEvent.click(screen.getByRole("button", { name: "Light viewer" }));
  expect(screen.getByTestId("theme")).toHaveTextContent("light");
});

it("falls back to the dark viewer and keeps working when storage cannot be read", () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new DOMException("Denied", "SecurityError"); });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Denied", "SecurityError"); });
  render(<Probe />);
  expect(screen.getByTestId("theme")).toHaveTextContent("dark");
  act(() => setViewerTheme("light"));
  expect(screen.getByTestId("theme")).toHaveTextContent("light");
});

it("follows a change made in another tab", () => {
  render(<Probe />);
  act(() => { window.dispatchEvent(new StorageEvent("storage", { key, newValue: "light" })); });
  expect(screen.getByTestId("theme")).toHaveTextContent("light");
  act(() => { window.dispatchEvent(new StorageEvent("storage", { key: null })); });
  expect(screen.getByTestId("theme")).toHaveTextContent("dark");
});
