import { expect, it } from "vitest";
import { render } from "@testing-library/react";
import { association, kidneyRow, KidneyEvidence } from "./KidneyEvidence";

it("keeps a cited association separate from specimen observations", () => {
  const id = "UBERON:0002189";
  expect(association(id, [{ ...kidneyRow, source: "" }])).toBeNull();
  expect(association(id, [kidneyRow, { ...kidneyRow, cell: "CL:other" }])).toBeNull();
  expect(association("FMA:other", [kidneyRow])).toBeNull();
  const view = render(<KidneyEvidence id={id} locale="en" />);
  expect(view.container).toHaveTextContent("CL:0000653");
  expect(view.container).toHaveTextContent("No observation in this specimen");
  view.rerender(<KidneyEvidence id={null} locale="en" />);
  expect(view.container).toHaveTextContent("No cited association");
  expect(view.container.querySelector("a")).toBeNull();
});
