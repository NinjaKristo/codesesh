/** Lists every tool call of a session, whether or not its messages are loaded. */
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  formatSessionReference,
  type SessionDetail,
  type SessionReference,
  type SessionToolCall,
} from "@codesesh/contract";
import { t } from "../../i18n/translate";
import { fetchSessionToolCalls, saveToolCallFile } from "../../lib/api";
import { formatInt } from "../../lib/format";
import { cn } from "../../lib/utils";
import { CollapsibleCard } from "../ui/collapsible-card";
import { BUTTON_OUTLINE_CLASS, INPUT_CLASS } from "../ui/dialog-styles";
import { NativeSelect } from "../ui/native-select";
import { BusyButtonLabel } from "../ui/stable-button-label";
import { normalizeToolState } from "./tool-normalize";
import { getToolDisplayStrategy } from "./tool-strategy";

const PAGE_SIZE = 200;

export function useSessionToolCalls(session: SessionDetail): SessionToolCall[] | undefined {
  const { reference } = session;
  const sessionKey = formatSessionReference(reference);
  const { data } = useQuery({
    queryKey: [
      "session-tool-calls",
      sessionKey,
      session.message_total ?? session.messages.length,
      session.time_updated ?? 0,
    ],
    queryFn: async ({ signal }) => ({
      sessionKey,
      calls: (await fetchSessionToolCalls(reference, { signal })).calls,
    }),
    placeholderData: keepPreviousData,
  });
  return data?.sessionKey === sessionKey ? data.calls : undefined;
}

type SaveResult = { message: string; failed: boolean };

function useSaveFile(reference: SessionReference) {
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<SaveResult | null>(null);
  const save = async () => {
    setSaving(true);
    setResult(null);
    try {
      const { path, questions, calls, hidden } = await saveToolCallFile(reference);
      const saved = t("Saved {0} questions and {1} tool calls to {2}", [
        formatInt(questions),
        formatInt(calls),
        path,
      ]);
      const note = hidden
        ? ` ${t("{0} values that look like passwords or keys were hidden.", [formatInt(hidden)])}`
        : "";
      setResult({ message: saved + note, failed: false });
    } catch (error) {
      setResult({
        message: error instanceof Error ? error.message : t("Couldn't save the file."),
        failed: true,
      });
    }
    setSaving(false);
  };
  return { saving, result, save };
}

export function SessionToolCallsCard({
  reference,
  calls,
  agentName,
  baseDirectory,
  pendingCall,
  onSelect,
}: {
  reference: SessionReference;
  calls: SessionToolCall[];
  agentName: string;
  baseDirectory?: string;
  /** The call that is still being opened because its messages have to load first. */
  pendingCall: SessionToolCall | null;
  onSelect: (call: SessionToolCall) => void;
}) {
  const { saving, result, save } = useSaveFile(reference);
  const [text, setText] = useState("");
  const [toolName, setToolName] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const rows = useMemo(
    () =>
      calls.map((call, index) => {
        const { tool, title, input, metadata, status } = call;
        const part = { type: "tool" as const, tool, title, state: { status, input, metadata } };
        const strategy = getToolDisplayStrategy(
          agentName,
          part,
          normalizeToolState(part),
          baseDirectory,
          { includeOutput: false },
        );
        const detail = strategy.secondaryText ?? "";
        const inputText = typeof input === "string" ? input : JSON.stringify(input ?? "");
        return {
          call,
          number: index + 1,
          title: strategy.title,
          detail,
          searchText: `${tool} ${strategy.title} ${detail} ${inputText}`.toLowerCase(),
        };
      }),
    [agentName, baseDirectory, calls],
  );
  const toolCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { tool } of calls) counts.set(tool, (counts.get(tool) ?? 0) + 1);
    return [...counts].toSorted((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [calls]);
  const needle = text.trim().toLowerCase();
  const matches = rows.filter(
    (row) => (!toolName || row.call.tool === toolName) && row.searchText.includes(needle),
  );
  const pendingNumber = pendingCall
    ? rows.find(
        ({ call }) =>
          call.messageIndex === pendingCall.messageIndex &&
          call.partIndex === pendingCall.partIndex,
      )?.number
    : undefined;

  return (
    <CollapsibleCard
      id="session-tool-calls"
      title={t("Tool calls")}
      className="overflow-hidden"
      meta={
        <span className="console-mono text-xs text-[var(--console-muted)]">
          {matches.length === calls.length
            ? formatInt(calls.length)
            : t("{0} of {1}", [formatInt(matches.length), formatInt(calls.length)])}
        </span>
      }
    >
      <div className="flex flex-wrap gap-2 px-[18px] py-3">
        <input
          type="search"
          aria-label={t("Find a tool call")}
          placeholder={t("Find a command, file or tool")}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setVisibleCount(PAGE_SIZE);
          }}
          className={`${INPUT_CLASS} min-w-0 flex-1 basis-56`}
        />
        <NativeSelect
          aria-label={t("Tool")}
          value={toolName}
          onChange={(event) => {
            setToolName(event.target.value);
            setVisibleCount(PAGE_SIZE);
          }}
          className="h-8 max-w-full rounded-lg py-0 text-xs"
        >
          <option value="">{t("All tools")}</option>
          {toolCounts.map(([name, count]) => (
            <option key={name} value={name}>
              {name} ({formatInt(count)})
            </option>
          ))}
        </NativeSelect>
        <button
          type="button"
          disabled={saving}
          title={t("Saves every question and its tool code in this session's folder")}
          onClick={() => void save()}
          className={BUTTON_OUTLINE_CLASS}
        >
          <BusyButtonLabel busy={saving} busyLabel={t("Saving…")}>
            {t("Save TOOLCALL.md")}
          </BusyButtonLabel>
        </button>
        {result ? (
          <p
            role={result.failed ? "alert" : "status"}
            className={cn(
              "basis-full text-xs [overflow-wrap:anywhere]",
              result.failed
                ? "text-[var(--console-error)]"
                : "text-[var(--console-text-secondary)]",
            )}
          >
            {result.message}
          </p>
        ) : null}
      </div>
      {matches.length === 0 ? (
        <p className="px-[18px] pb-4 text-xs text-[var(--console-muted)]">
          {t("No tool calls match.")}
        </p>
      ) : (
        <div className="max-h-80 overflow-y-auto border-t border-[var(--console-border)]">
          <ol aria-label={t("Tool calls")} className="py-1">
            {matches.slice(0, visibleCount).map(({ call, number, title, detail }) => (
              <li key={number}>
                <button
                  type="button"
                  title={detail || undefined}
                  onClick={() => onSelect(call)}
                  className="motion-hover flex min-h-8 w-full items-center gap-3 px-[18px] py-1 text-left text-xs hover:bg-[var(--console-surface-muted)] focus-visible:ring-2 focus-visible:ring-[var(--brand)] focus-visible:outline-none focus-visible:ring-inset"
                >
                  <span className="console-mono w-9 shrink-0 text-right text-[var(--console-muted)]">
                    {number}
                  </span>
                  <span
                    className={cn(
                      "console-mono min-w-0 truncate font-medium text-[var(--console-text)]",
                      detail ? "max-w-[45%] shrink-0" : "flex-1",
                    )}
                  >
                    {title}
                  </span>
                  {detail ? (
                    <span className="console-mono min-w-0 flex-1 truncate text-[var(--console-muted)]">
                      {detail}
                    </span>
                  ) : null}
                  {number === pendingNumber ? (
                    <span role="status" className="shrink-0 text-[var(--console-muted)]">
                      {t("Opening…")}
                    </span>
                  ) : call.status === "error" ? (
                    <span className="shrink-0 text-[var(--console-error)]">{t("Failed")}</span>
                  ) : null}
                </button>
              </li>
            ))}
          </ol>
          {matches.length > visibleCount ? (
            <button
              type="button"
              onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
              className="w-full border-t border-[var(--console-border)] px-[18px] py-2 text-xs font-medium text-[var(--console-text)] hover:bg-[var(--console-surface-muted)] focus-visible:ring-2 focus-visible:ring-[var(--brand)] focus-visible:outline-none focus-visible:ring-inset"
            >
              {t("Show {0} more", [formatInt(Math.min(PAGE_SIZE, matches.length - visibleCount))])}
            </button>
          ) : null}
        </div>
      )}
    </CollapsibleCard>
  );
}
