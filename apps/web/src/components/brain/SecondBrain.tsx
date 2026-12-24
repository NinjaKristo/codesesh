import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { t } from "../../i18n/translate";
import { brainApi } from "../../lib/api";
import type { BrainClient, BrainStatus } from "../../lib/brain-api";
import { formatInt } from "../../lib/format";
import { cn } from "../../lib/utils";
import { CollapsibleCard } from "../ui/collapsible-card";
import { BUTTON_PRIMARY_CLASS, INPUT_CLASS } from "../ui/dialog-styles";
import { ArchiveCard, ImportCard } from "./ArchiveCard";
import { AskCard } from "./AskCard";
import { Problem, ReferenceLink, ScopeSelect, scopeSources, type Scope } from "./BrainParts";

const TABS: { id: BrainClient; label: string }[] = [
  { id: "claude", label: "Claude" },
  { id: "chatgpt", label: "ChatGPT" },
];

function isBusy(status?: BrainStatus): boolean {
  if (!status) return false;
  const { progress, totals } = status;
  return (
    Boolean(progress.importing) ||
    progress.readingSessions ||
    (!progress.vectorError && totals.vectors < totals.chunks)
  );
}

function StatusLine({ status }: { status: BrainStatus }) {
  const { totals, progress } = status;
  const percent = totals.chunks ? Math.floor((totals.vectors / totals.chunks) * 100) : 100;
  return (
    <div className="flex flex-col gap-1.5 text-xs text-[var(--console-muted)]">
      <ul data-testid="brain-totals" className="flex flex-col gap-1.5">
        <li>
          {t("Coding sessions on this PC: {0}", [formatInt(totals.sessions)])}
          {totals.sessionsByAgent.length
            ? ` (${totals.sessionsByAgent
                .map(({ agent, sessions }) => `${agent} ${formatInt(sessions)}`)
                .join(", ")})`
            : null}
        </li>
        <li>{t("ChatGPT website chats: {0}", [formatInt(totals.chatgpt)])}</li>
        <li>
          {totals.claude
            ? t("Claude website chats: {0}", [formatInt(totals.claude)])
            : t("Claude website chats: none imported yet. Add them in the Claude tab below.")}
        </li>
      </ul>
      <p role="status">
        {progress.importing
          ? t("Importing {0}: {1} chats read", [progress.importing, formatInt(progress.imported)])
          : percent < 100
            ? t("Learning meaning: {0}% ({1} of {2} pieces)", [
                percent,
                formatInt(totals.vectors),
                formatInt(totals.chunks),
              ])
            : t("All {0} pieces can be searched by meaning", [formatInt(totals.chunks)])}
      </p>
      {progress.sessionError ? <Problem>{progress.sessionError}</Problem> : null}
      {progress.vectorError ? (
        <Problem>
          {progress.vectorError} {t("Word search still works.")}
        </Problem>
      ) : null}
    </div>
  );
}

function SearchCard({ status }: { status?: BrainStatus }) {
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<Scope>("all");
  const results = useQuery({
    queryKey: ["brain", "search", query, scope],
    queryFn: ({ signal }) => brainApi.search(query, scopeSources(scope), signal),
    enabled: query !== "",
  });
  return (
    <CollapsibleCard
      id="brain.search"
      title={t("Search everything")}
      bodyClassName="flex flex-col gap-3 p-[18px]"
    >
      {status ? <StatusLine status={status} /> : null}
      <form
        role="search"
        className="flex flex-wrap items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          setQuery(draft.trim());
        }}
      >
        <input
          type="search"
          aria-label={t("Search the 2nd brain")}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={t('Describe an idea, or use "exact words" and wild*')}
          className={`${INPUT_CLASS} min-w-0 flex-1 basis-56`}
        />
        <ScopeSelect value={scope} onChange={setScope} label={t("Search in")} />
        <button type="submit" disabled={!draft.trim()} className={BUTTON_PRIMARY_CLASS}>
          {t("Search")}
        </button>
      </form>
      {results.error ? <Problem>{results.error.message}</Problem> : null}
      {results.data ? (
        results.data.hits.length ? (
          <ol
            aria-label={t("Search results")}
            className="flex flex-col divide-y divide-[var(--console-border)]"
          >
            {results.data.hits.map((hit) => (
              <li key={hit.chunkId} className="min-w-0 py-2.5">
                <ReferenceLink reference={hit} />
                <p className="mt-1 line-clamp-3 text-xs [overflow-wrap:anywhere] whitespace-pre-line text-[var(--console-text-secondary)]">
                  {hit.text}
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-xs text-[var(--console-muted)]">{t("No matches")}</p>
        )
      ) : null}
    </CollapsibleCard>
  );
}

export function SecondBrain() {
  const [params, setParams] = useSearchParams();
  const tab: BrainClient = params.get("tab") === "chatgpt" ? "chatgpt" : "claude";
  const chatParam = Number(params.get("chat"));
  const chatId = Number.isInteger(chatParam) && chatParam > 0 ? chatParam : undefined;
  const queryClient = useQueryClient();
  const status = useQuery({
    queryKey: ["brain", "status"],
    queryFn: ({ signal }) => brainApi.status(signal),
    refetchInterval: (query) => (isBusy(query.state.data) ? 1500 : 30_000),
  });
  const importing = Boolean(status.data?.progress.importing);
  const saved = (status.data?.totals.claude ?? 0) + (status.data?.totals.chatgpt ?? 0);
  useEffect(() => {
    if (!importing) void queryClient.invalidateQueries({ queryKey: ["brain", "chats"] });
  }, [importing, saved, queryClient]);

  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const select = (id: BrainClient) => setParams({ tab: id });
  const onKeyDown = (event: KeyboardEvent, index: number) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const next = (index + 1) % TABS.length;
    tabs.current[next]?.focus();
    const target = TABS[next];
    if (target) select(target.id);
  };

  if (status.error) return <Problem>{status.error.message}</Problem>;
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4">
      <SearchCard status={status.data} />
      <div
        role="tablist"
        aria-label={t("Website chats")}
        className="flex gap-1 border-b border-[var(--console-border)]"
      >
        {TABS.map(({ id, label }, index) => (
          <button
            key={id}
            ref={(node) => {
              tabs.current[index] = node;
            }}
            type="button"
            role="tab"
            id={`brain-tab-${id}`}
            aria-selected={tab === id}
            aria-controls="brain-panel"
            tabIndex={tab === id ? 0 : -1}
            onClick={() => select(id)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              "-mb-px border-b-2 px-4 py-2 text-sm font-medium focus-visible:ring-2 focus-visible:ring-[var(--brand)] focus-visible:outline-none",
              tab === id
                ? "border-[var(--brand)] text-[var(--console-text)]"
                : "border-transparent text-[var(--console-muted)] hover:text-[var(--console-text)]",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <div
        key={tab}
        id="brain-panel"
        role="tabpanel"
        aria-labelledby={`brain-tab-${tab}`}
        className="flex flex-col gap-4"
      >
        {chatId === undefined ? (
          <>
            <AskCard client={tab} installed={status.data?.clients[tab] ?? true} />
            <ImportCard client={tab} progress={status.data?.progress} />
          </>
        ) : null}
        <ArchiveCard client={tab} chatId={chatId} />
      </div>
    </div>
  );
}
