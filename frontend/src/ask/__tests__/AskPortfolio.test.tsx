import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { makePortfolio } from "@/test/fixtures";
import { renderWithProviders } from "@/test/render";

import { AskPortfolio } from "../AskPortfolio";

async function ask(question: string) {
  const onAnswer = vi.fn();
  renderWithProviders(<AskPortfolio data={makePortfolio()} onAnswer={onAnswer} />);
  await userEvent.type(screen.getByRole("searchbox"), `${question}{Enter}`);
  return onAnswer;
}

describe("AskPortfolio", () => {
  it("answers with a quoted line and its source", async () => {
    const onAnswer = await ask("latency");
    expect(screen.getByRole("listitem")).toHaveTextContent("Cut latency by 70%");
    expect(screen.getByRole("link", { name: "Senior Engineer, ACME" })).toHaveAttribute(
      "href",
      "/#experience",
    );
    expect(onAnswer).toHaveBeenLastCalledWith(true);
  });

  it("admits when there is no evidence", async () => {
    const onAnswer = await ask("helicopters");
    expect(screen.getByText(/nothing on this page backs that up/i)).toBeInTheDocument();
    expect(onAnswer).toHaveBeenLastCalledWith(false);
  });

  it("clears the answer with the question", async () => {
    const onAnswer = await ask("latency");
    await userEvent.clear(screen.getByRole("searchbox"));
    expect(screen.queryByRole("listitem")).not.toBeInTheDocument();
    expect(onAnswer).toHaveBeenLastCalledWith(false);
  });
});
