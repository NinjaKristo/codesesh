import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { t } from "../../i18n/translate";
import { brainApi } from "../../lib/api";
import type { BrainClient, BrainStatus } from "../../lib/brain-api";
import { formatInt, formatMessageDateTime } from "../../lib/format";
import { CollapsibleCard } from "../ui/collapsible-card";
import { BUTTON_OUTLINE_CLASS, BUTTON_PRIMARY_CLASS, INPUT_CLASS } from "../ui/dialog-styles";
import { ChevronLeft } from "../ui/icons";
import { ChatMessages, Problem } from "./BrainParts";

const EXPORT_PAGES: Record<BrainClient, { url: string; steps: string }> = {
  claude: {
    url: "https://claude.ai/settings/data-privacy-controls",
    steps: "On the Claude website open Settings, then Privacy, and choose Export data.",
  },
  chatgpt: {
    url: "https://chatgpt.com/#settings/DataControls",
    steps: "On the ChatGPT website open Settings, then Data controls, and choose Export data.",
  },
};

export function ImportCard({
  client,
  progress,
}: {
  client: BrainClient;
  progress?: BrainStatus["progress"];
}) {
  const queryClient = useQueryClient();
  const [path, setPath] = useState("");
  const [problem, setProblem] = useState<string>();
  const waiting = useQuery({
    queryKey: ["brain", "exports"],
    queryFn: ({ signal }) => brainApi.exports(signal),
  });
  const start = async (file: string) => {
    setProblem(undefined);
    try {
      await brainApi.importExport(file);
      setPath("");
      await queryClient.invalidateQueries({ queryKey: ["brain", "status"] });
    } catch (error) {
      setProblem((error as Error).message);
    }
  };
  const busy = Boolean(progress?.importing);
  const { url, steps } = EXPORT_PAGES[client];

  return (
    <CollapsibleCard
      id="brain.import"
      title={t("Bring in website chats")}
      bodyClassName="flex flex-col gap-3 p-[18px] text-xs text-[var(--console-text-secondary)]"
    >
      <p>
        {t(steps)} {t("You get an email with a zip. Save it to Downloads and it appears below.")}{" "}
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="text-[var(--console-accent)] underline underline-offset-2"
        >
          {t("Open the export page")}
        </a>
      </p>
      {waiting.data?.exports.length ? (
        <ul className="divide-y divide-[var(--console-border)] rounded-lg border border-[var(--console-border)]">
          {waiting.data.exports.map((file) => (
            <li key={file.path} className="flex flex-wrap items-center gap-3 px-3 py-2">
              <span className="min-w-0 flex-1 truncate font-medium text-[var(--console-text)]">
                {file.name}
              </span>
              <span className="text-[var(--console-muted)]">
                {t("{0} MB", [formatInt(Math.max(1, Math.round(file.bytes / 1e6)))])} ·{" "}
                {formatMessageDateTime(file.modifiedAt)}
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() => void start(file.path)}
                className={BUTTON_PRIMARY_CLASS}
              >
                {t("Import")}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[var(--console-muted)]">
          {waiting.isPending
            ? t("Looking in Downloads...")
            : t("No export found in Downloads yet.")}{" "}
          <button type="button" onClick={() => void waiting.refetch()} className="underline">
            {t("Look again")}
          </button>
        </p>
      )}
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void start(path);
        }}
      >
        <input
          aria-label={t("Full path of another export zip")}
          value={path}
          onChange={(event) => setPath(event.target.value)}
          placeholder={t("Or paste the full path of the zip")}
          className={`${INPUT_CLASS} min-w-0 flex-1 basis-56`}
        />
        <button type="submit" disabled={busy || !path.trim()} className={BUTTON_OUTLINE_CLASS}>
          {t("Import")}
        </button>
      </form>
      {problem || progress?.importError ? (
        <Problem>{problem ?? progress?.importError}</Problem>
      ) : null}
    </CollapsibleCard>
  );
}

export function ArchiveCard({ client, chatId }: { client: BrainClient; chatId?: number }) {
  const list = useInfiniteQuery({
    queryKey: ["brain", "chats", client],
    queryFn: ({ pageParam, signal }) => brainApi.conversations(client, pageParam, signal),
    initialPageParam: 0,
    getNextPageParam: (page) => page.nextOffset,
    enabled: chatId === undefined,
  });
  const chat = useQuery({
    queryKey: ["brain", "chat", chatId],
    queryFn: ({ signal }) => brainApi.conversation(chatId ?? 0, signal),
    enabled: chatId !== undefined,
  });
  const chats = list.data?.pages.flatMap((page) => page.conversations) ?? [];
  const error = chatId === undefined ? list.error : chat.error;

  return (
    <CollapsibleCard
      id="brain.archive"
      title={t("Saved website chats")}
      bodyClassName="flex flex-col gap-4 p-[18px]"
    >
      {error ? <Problem>{error.message}</Problem> : null}
      {chatId !== undefined ? (
        <>
          <Link
            to={`/second-brain?tab=${client}`}
            className="inline-flex items-center gap-1 self-start text-xs font-medium text-[var(--console-text)] hover:underline"
          >
            <ChevronLeft aria-hidden="true" className="size-3.5" />
            {t("All chats")}
          </Link>
          {chat.data ? (
            <>
              <h4 className="text-base font-semibold">{chat.data.conversation.title}</h4>
              <ChatMessages messages={chat.data.messages} />
            </>
          ) : null}
        </>
      ) : chats.length > 0 ? (
        <>
          <ul className="flex flex-col">
            {chats.map((item) => (
              <li key={item.id}>
                <Link
                  to={`/second-brain?tab=${client}&chat=${item.id}`}
                  className="flex items-baseline gap-3 rounded-md px-2 py-1.5 text-[13px] hover:bg-[var(--console-surface-muted)] focus-visible:ring-2 focus-visible:ring-[var(--brand)] focus-visible:outline-none"
                >
                  <span className="min-w-0 flex-1 truncate">{item.title}</span>
                  <span className="shrink-0 text-[11px] text-[var(--console-muted)]">
                    {t("{0} messages", [formatInt(item.messageCount)])} ·{" "}
                    {formatMessageDateTime(item.updatedAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {list.hasNextPage ? (
            <button
              type="button"
              disabled={list.isFetchingNextPage}
              onClick={() => void list.fetchNextPage()}
              className={`${BUTTON_OUTLINE_CLASS} self-center`}
            >
              {t("Show more")}
            </button>
          ) : null}
        </>
      ) : list.isSuccess ? (
        <p className="text-xs text-[var(--console-muted)]">
          {t("Nothing imported yet. Use the card above.")}
        </p>
      ) : null}
    </CollapsibleCard>
  );
}
