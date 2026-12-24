/** Star grades for the prompt library, kept in this browser. A prompt without a grade is untested. */
export const PROMPT_RATINGS_STORAGE_KEY = "codesesh.prompt-ratings";

export type PromptRatings = Record<string, number>;

export function readPromptRatings(): PromptRatings {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(PROMPT_RATINGS_STORAGE_KEY) ?? "{}");
    if (typeof stored !== "object" || stored === null || Array.isArray(stored)) return {};
    return Object.fromEntries(
      Object.entries(stored).filter(
        ([, stars]) => Number.isInteger(stars) && stars >= 1 && stars <= 5,
      ),
    );
  } catch {
    return {};
  }
}

/** Saves a grade, or removes it when `stars` is null. Returns false when storage is blocked. */
export function savePromptRating(id: string, stars: number | null): boolean {
  const ratings = readPromptRatings();
  if (stars === null) delete ratings[id];
  else ratings[id] = stars;
  try {
    localStorage.setItem(PROMPT_RATINGS_STORAGE_KEY, JSON.stringify(ratings));
    return true;
  } catch {
    return false;
  }
}
