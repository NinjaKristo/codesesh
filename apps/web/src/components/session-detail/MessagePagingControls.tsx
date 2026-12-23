import { useEffect, useState } from "react";
import type { SessionMessagePaging } from "../../hooks/useSessionDetail";
import { t } from "../../i18n/translate";
import { BusyButtonLabel } from "../ui/stable-button-label";

const BUTTON_CLASS =
  "rounded-sm border border-[var(--console-border)] px-3 py-1.5 text-[var(--console-text)] hover:bg-[var(--console-surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)] disabled:opacity-50";

export function MessagePagingControls({
  loaded,
  total,
  paging: { loading, failed, loadMore },
  searchMatchPending = false,
  showLoadAll = false,
}: {
  loaded: number;
  total: number;
  paging: SessionMessagePaging;
  searchMatchPending?: boolean;
  showLoadAll?: boolean;
}) {
  const [loadAll, setLoadAll] = useState(false);
  if (loadAll && failed) setLoadAll(false);
  useEffect(() => {
    if (loadAll && !loading && !failed) loadMore();
  }, [loadAll, loading, failed, loadMore, loaded]);

  return (
    <div className="rounded-lg border border-[var(--console-border)] bg-[var(--console-surface)] p-4 text-xs leading-5 text-[var(--console-muted)]">
      <p role="status" className="tabular-nums">
        {t("Loaded {0} of {1} messages", [loaded, total])}
        {searchMatchPending && !failed ? ` · ${t("Loading search match…")}` : ""}
      </p>
      <p
        className={failed ? "text-[var(--console-error)]" : undefined}
        role={failed ? "alert" : undefined}
      >
        {failed
          ? t("Couldn’t load more messages. Try again.")
          : t("Filters and navigation apply to loaded messages.")}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" disabled={loading} onClick={loadMore} className={BUTTON_CLASS}>
          <BusyButtonLabel busy={loading} busyLabel={t("Loading…")}>
            {t("Load more messages")}
          </BusyButtonLabel>
        </button>
        {showLoadAll && (
          <button
            type="button"
            disabled={loading || loadAll}
            onClick={() => {
              setLoadAll(true);
              if (failed) loadMore();
            }}
            className={BUTTON_CLASS}
          >
            <BusyButtonLabel busy={loadAll} busyLabel={t("Loading all messages…")}>
              {t("Load all messages")}
            </BusyButtonLabel>
          </button>
        )}
      </div>
    </div>
  );
}
