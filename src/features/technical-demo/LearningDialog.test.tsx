import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { quiz } from "./anatomyData";
import { LearningDialog } from "./LearningDialog";

afterEach(cleanup);

const dialog = () => screen.getByRole("dialog");
function expectFocusInside() {
  expect(document.activeElement).not.toBe(document.body);
  expect(dialog()).toContainElement(document.activeElement as HTMLElement);
}

it("keeps focus on the tour controls while the steps change", () => {
  const onClose = vi.fn();
  render(<LearningDialog mode="tour" locale="fr" onClose={onClose} />);
  expect(document.activeElement).toBe(dialog());

  const next = screen.getByRole("button", { name: "Suivant" });
  next.focus();
  fireEvent.click(next);
  expect(screen.getByText("Étape 2 / 4")).toBeInTheDocument();
  expect(document.activeElement).toBe(next);

  const previous = screen.getByRole("button", { name: "Précédent" });
  previous.focus();
  fireEvent.click(previous);
  expect(screen.getByText("Étape 1 / 4")).toBeInTheDocument();
  // Back on the first step: "Previous" is unavailable but still holds focus instead of dropping it.
  expect(previous).toHaveAttribute("aria-disabled", "true");
  expect(document.activeElement).toBe(previous);
  fireEvent.click(previous);
  expect(screen.getByText("Étape 1 / 4")).toBeInTheDocument();

  for (let step = 2; step <= 4; step++) {
    fireEvent.click(screen.getByRole("button", { name: "Suivant" }));
    expectFocusInside();
  }
  fireEvent.click(screen.getByRole("button", { name: "Terminer" }));
  expect(onClose).toHaveBeenCalledOnce();
});

it("lets the learner read each verdict and keeps focus in the dialog through the quiz, score and restart", () => {
  vi.useFakeTimers();
  try {
    render(<LearningDialog mode="quiz" locale="fr" onClose={() => {}} />);
    for (let index = 0; index < quiz.length; index++) {
      expect(screen.getByText(`Question ${index + 1} / ${quiz.length}`)).toBeInTheDocument();
      const proceed = screen.getByRole("button", { name: index === quiz.length - 1 ? "Terminer" : "Suivant" });
      expect(proceed).toBeDisabled();

      const option = screen.getAllByRole("button").find((button) => button.closest(".quiz-options"))!;
      option.focus();
      fireEvent.click(option);
      // No timer moves the learner on: the verdict stays until they continue.
      vi.advanceTimersByTime(10_000);
      expect(screen.getByRole("status")).not.toBeEmptyDOMElement();
      expect(document.activeElement).toBe(proceed);

      fireEvent.click(proceed);
      expectFocusInside();
      expect(document.activeElement?.tagName).toBe("H2");
    }

    expect(screen.getByText("Score")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Recommencer" }));
    expect(screen.getByText(`Question 1 / ${quiz.length}`)).toBeInTheDocument();
    expectFocusInside();
  } finally {
    vi.useRealTimers();
  }
});
