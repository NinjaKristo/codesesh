import { useEffect, useState } from "react";
import { t } from "../../i18n/translate";
import { writeToClipboard } from "../../lib/clipboard";
import { PROMPT_LIBRARY, type LibraryPrompt, type PromptPlace } from "../../lib/prompt-library";
import { readPromptRatings, savePromptRating } from "../../lib/prompt-ratings";
import { cn } from "../../lib/utils";
import { CollapsibleCard } from "../ui/collapsible-card";
import { Check, Copy, Star, X } from "../ui/icons";
import { StableSwapLabel } from "../ui/stable-button-label";

const PLACES: { id: PromptPlace; title: string }[] = [
  { id: "cli", title: "For a coding agent (CLI)" },
  { id: "web", title: "For a website chat" },
];
const STARS = [1, 2, 3, 4, 5];
const FOCUS_CLASS =
  "focus-visible:ring-2 focus-visible:ring-[var(--brand)] focus-visible:outline-none";

function StarRating({
  title,
  value,
  onChange,
}: {
  title: string;
  value: number | null;
  onChange: (stars: number | null) => void;
}) {
  return (
    <div role="group" aria-label={t("Grade for {0}", [title])} className="flex items-center">
      <span className="mr-1.5 text-xs text-[var(--console-muted)]">
        {value === null ? t("Untested") : t("{0} of 5", [value])}
      </span>
      {STARS.map((stars) => {
        const filled = value !== null && stars <= value;
        return (
          <button
            key={stars}
            type="button"
            aria-label={stars === 1 ? t("1 star") : t("{0} stars", [stars])}
            aria-pressed={value === stars}
            title={value === stars ? t("Click again to remove the stars") : undefined}
            onClick={() => onChange(value === stars ? null : stars)}
            className={cn(
              "motion-hover rounded-sm p-1",
              FOCUS_CLASS,
              filled
                ? "text-[var(--console-warning)]"
                : "text-[var(--console-muted)] hover:text-[var(--console-text)]",
            )}
          >
            <Star aria-hidden="true" className={cn("size-4", filled && "[&_path]:fill-current")} />
          </button>
        );
      })}
      <button
        type="button"
        aria-label={t("Remove stars")}
        title={t("Remove stars")}
        disabled={value === null}
        onClick={() => onChange(null)}
        className={cn(
          "motion-hover rounded-sm p-1 text-[var(--console-muted)] hover:text-[var(--console-text)]",
          FOCUS_CLASS,
          value === null && "invisible",
        )}
      >
        <X aria-hidden="true" className="size-3.5" />
      </button>
    </div>
  );
}

function CopyPromptButton({ prompt }: { prompt: LibraryPrompt }) {
  const [result, setResult] = useState<"copied" | "failed" | null>(null);
  useEffect(() => {
    if (!result) return;
    const timer = window.setTimeout(() => setResult(null), 2500);
    return () => window.clearTimeout(timer);
  }, [result]);
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        aria-label={t("Copy prompt: {0}", [prompt.title])}
        onClick={() => {
          void writeToClipboard(prompt.text).then((ok) => setResult(ok ? "copied" : "failed"));
        }}
        className={cn(
          "motion-hover motion-press inline-flex items-center gap-1.5 rounded-md bg-[var(--brand)] px-3 py-1.5 text-xs font-medium text-[var(--brand-fg)] hover:bg-[var(--brand-hover)]",
          FOCUS_CLASS,
        )}
      >
        {result === "copied" ? (
          <Check aria-hidden="true" className="size-3.5" />
        ) : (
          <Copy aria-hidden="true" className="size-3.5" />
        )}
        <StableSwapLabel
          active={result === "copied"}
          activeLabel={t("Copied")}
          inactiveLabel={t("Copy prompt")}
        />
      </button>
      <span role="status" className="text-xs text-[var(--console-warning)]">
        {result === "failed" ? t("Couldn't copy. Select the text below instead.") : null}
        {result === "copied" ? <span className="sr-only">{t("Prompt copied")}</span> : null}
      </span>
    </div>
  );
}

export function PromptLibrary() {
  const [ratings, setRatings] = useState(readPromptRatings);
  const [saveFailed, setSaveFailed] = useState(false);
  const rate = (id: string, stars: number | null) => {
    setSaveFailed(!savePromptRating(id, stars));
    setRatings((current) => {
      const next = { ...current };
      if (stars === null) delete next[id];
      else next[id] = stars;
      return next;
    });
  };
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <p className="text-sm text-[var(--console-text-secondary)]">
        {t("Copy a prompt, try it, then grade it. No stars means it's untested.")}
      </p>
      {saveFailed ? (
        <p role="alert" className="text-xs text-[var(--console-warning)]">
          {t("This browser is blocking storage, so your stars won't be kept.")}
        </p>
      ) : null}
      {PLACES.map(({ id: place, title }) => (
        <section key={place} aria-labelledby={`prompts-${place}`} className="flex flex-col gap-3">
          <h2 id={`prompts-${place}`} className="text-sm font-semibold text-[var(--console-text)]">
            {t(title)}
          </h2>
          {PROMPT_LIBRARY.filter((prompt) => prompt.place === place).map((prompt) => (
            <CollapsibleCard
              key={prompt.id}
              id={`prompts.${prompt.id}`}
              title={t(prompt.title)}
              bodyClassName="flex flex-col gap-3 p-[18px] text-sm"
              meta={
                <StarRating
                  title={prompt.title}
                  value={ratings[prompt.id] ?? null}
                  onChange={(stars) => rate(prompt.id, stars)}
                />
              }
            >
              <p className="text-[var(--console-text)]">{t(prompt.description)}</p>
              <p className="text-xs text-[var(--console-text-secondary)]">
                <strong className="font-semibold">{t("How to use:")}</strong> {t(prompt.howTo)}
              </p>
              <CopyPromptButton prompt={prompt} />
              <pre
                tabIndex={0}
                aria-label={t("Prompt text: {0}", [prompt.title])}
                className={cn(
                  "console-mono max-h-72 overflow-y-auto rounded-lg border border-[var(--console-border)] bg-[var(--console-surface-muted)] p-3 text-xs leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap text-[var(--console-text)]",
                  FOCUS_CLASS,
                )}
              >
                {prompt.text}
              </pre>
            </CollapsibleCard>
          ))}
        </section>
      ))}
    </div>
  );
}
