import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PROMPT_LIBRARY } from "../../lib/prompt-library";
import { PROMPT_RATINGS_STORAGE_KEY } from "../../lib/prompt-ratings";
import { PromptLibrary } from "./PromptLibrary";

const first = PROMPT_LIBRARY[0]!;
const card = () => screen.getByRole("region", { name: first.title });
const star = (name: string) => within(card()).getByRole("button", { name });

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("offers prompts for coding agents and websites, all untested at first", () => {
  render(<PromptLibrary />);
  for (const place of ["cli", "web"]) {
    expect(PROMPT_LIBRARY.some((prompt) => prompt.place === place)).toBe(true);
  }
  expect(new Set(PROMPT_LIBRARY.map((prompt) => prompt.id)).size).toBe(PROMPT_LIBRARY.length);
  expect(screen.getAllByText("Untested")).toHaveLength(PROMPT_LIBRARY.length);
});

it("keeps a grade after reopening and removes it again", () => {
  const { unmount } = render(<PromptLibrary />);
  fireEvent.click(star("4 stars"));
  expect(within(card()).getByText("4 of 5")).toBeTruthy();
  unmount();
  render(<PromptLibrary />);
  expect(star("4 stars").getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(star("4 stars"));
  expect(within(card()).getByText("Untested")).toBeTruthy();
  fireEvent.click(star("2 stars"));
  fireEvent.click(star("Remove stars"));
  expect(within(card()).getByText("Untested")).toBeTruthy();
  expect(localStorage.getItem(PROMPT_RATINGS_STORAGE_KEY)).toBe("{}");
});

it("ignores damaged saved grades", () => {
  localStorage.setItem(PROMPT_RATINGS_STORAGE_KEY, JSON.stringify({ [first.id]: 9 }));
  render(<PromptLibrary />);
  expect(within(card()).getByText("Untested")).toBeTruthy();
});

it("copies the full prompt", async () => {
  const writeText = vi.fn(async () => undefined);
  vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
  render(<PromptLibrary />);
  fireEvent.click(star(`Copy prompt: ${first.title}`));
  await waitFor(() => expect(writeText).toHaveBeenCalledWith(first.text));
  expect(await screen.findByText("Prompt copied")).toBeTruthy();
});
