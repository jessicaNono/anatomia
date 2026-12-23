import { expect, it } from "vitest";
import { chooseFitLevel } from "./useFitLevel";

/** Simulates a top bar whose content width drops as each compaction level is applied. */
function bar(available: number, widths: number[]) {
  let level = 0;
  const applied: number[] = [];
  const chosen = chooseFitLevel(widths.length - 1, (next) => { level = next; applied.push(next); }, () => widths[level] > available);
  return { chosen, applied };
}

it("keeps the full bar when everything fits", () => {
  expect(bar(1440, [900, 800, 700])).toEqual({ chosen: 0, applied: [0] });
});

it("sheds detail one level at a time until the bar fits (donation link, long German labels…)", () => {
  expect(bar(768, [882, 800, 760, 700, 600, 560])).toEqual({ chosen: 2, applied: [0, 1, 2] });
});

it("settles on the most compact level when even that overflows", () => {
  expect(bar(200, [882, 800, 700])).toEqual({ chosen: 2, applied: [0, 1, 2] });
});
