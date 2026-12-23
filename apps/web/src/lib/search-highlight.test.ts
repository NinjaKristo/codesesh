import { describe, expect, it } from "vitest";
import { buildHighlightPattern, buildTermPattern, parseSearchTerms } from "./search-highlight";

function matches(query: string | undefined, text: string): string[] {
  const pattern = buildHighlightPattern(query);
  return pattern ? Array.from(text.matchAll(pattern), (match) => match[0]) : [];
}

describe("buildHighlightPattern", () => {
  it("treats regex metacharacters as literal query text", () => {
    expect(matches("a+b? [test]", "a+b? [test] aXb test")).toEqual(["a+b?", "[test]"]);
  });

  it("matches a plain word only as a whole word", () => {
    expect(matches("cat", "cat concatenate Cat, my_cat cats cat-flap")).toEqual([
      "cat",
      "Cat",
      "cat",
      "cat",
    ]);
  });

  it("opens a word up where the wildcard stands", () => {
    const text = "auth author oauth authenticate unauthorized";
    expect(matches("auth*", text)).toEqual(["auth", "author", "authenticate"]);
    expect(matches("*auth", text)).toEqual(["auth", "oauth"]);
    expect(matches("*auth*", text)).toEqual(text.split(" "));
    expect(matches("au*r", text)).toEqual(["author"]);
    expect(matches("*", text)).toEqual([]);
  });

  it("matches a quoted phrase exactly, with a literal asterisk", () => {
    expect(matches('"exact phrase"', "an exact\n phrase, exact phrases, phrase exact")).toEqual([
      "exact\n phrase",
    ]);
    expect(matches('"2 * 3"', "2 * 3 and 2 x 3")).toEqual(["2 * 3"]);
  });

  it("finds words that terminal colour codes touch", () => {
    expect(matches("error", "\u001b[31merror\u001b[0m")).toEqual(["error"]);
  });
});

describe("parseSearchTerms", () => {
  it("needs every word of one side of OR", () => {
    const found = (query: string, text: string) =>
      parseSearchTerms(query).some((group) =>
        group.every((term) => buildTermPattern(term).test(text)),
      );
    expect(found("red fox OR owl", "an owl")).toBe(true);
    expect(found("red fox OR owl", "a red hen")).toBe(false);
  });
});
