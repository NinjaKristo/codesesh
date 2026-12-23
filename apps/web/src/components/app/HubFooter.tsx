import { useNodeClock, useNodes } from "../../hooks/useNodes";
import { t } from "../../i18n/translate";
import { cn } from "../../lib/utils";
import { summarizeHubNodes, type HubNodesHealth } from "../nodes/node-status";
import { OdometerNumber } from "../ui/animated-number";

const STATUS_DOT_CLASS: Record<HubNodesHealth, string> = {
  healthy:
    "bg-[var(--positive)] shadow-[0_0_0_3px_color-mix(in_srgb,var(--positive)_22%,transparent)]",
  degraded:
    "bg-[var(--console-warning)] shadow-[0_0_0_3px_color-mix(in_srgb,var(--console-warning)_25%,transparent)]",
  offline:
    "bg-[var(--console-error)] shadow-[0_0_0_3px_color-mix(in_srgb,var(--console-error)_25%,transparent)]",
  error:
    "bg-[var(--console-error)] shadow-[0_0_0_3px_color-mix(in_srgb,var(--console-error)_25%,transparent)]",
  loading: "bg-[var(--console-muted)]",
};

function StatusDot({ status }: { status: HubNodesHealth }) {
  return (
    <span
      aria-hidden="true"
      data-status={status}
      className={cn("size-2 shrink-0 rounded-full", STATUS_DOT_CLASS[status])}
    />
  );
}

function SessionRangeCount({
  template,
  count,
  disabled = false,
}: {
  template: string;
  count: number;
  disabled?: boolean;
}) {
  const [before = "", after = ""] = t(template, ["\0"]).split("\0");
  return (
    <>
      {before}
      <OdometerNumber value={count} disabled={disabled} />
      {after}
    </>
  );
}

export function NodeSummary({
  onManage,
  sessionCount,
}: {
  onManage: () => void;
  sessionCount?: number;
}) {
  const nodes = useNodes();
  const now = useNodeClock();
  const summary = summarizeHubNodes(nodes.data?.nodes, now, nodes.isError);
  const title =
    summary.health === "error"
      ? t("Node status unavailable")
      : t("Source nodes {0}/{1} online", [summary.onlineCount, summary.activeCount]);
  const showAttention = summary.attentionCount > 0;
  return (
    <>
      <div className="flex items-center gap-2">
        <StatusDot status={summary.health} />
        <span className="min-w-0 flex-1 truncate text-xs font-medium tabular-nums">{title}</span>
        <button
          type="button"
          onClick={onManage}
          aria-haspopup="dialog"
          className="motion-hover shrink-0 rounded-full bg-[var(--console-surface-muted)] px-2.5 py-0.5 text-xs font-medium hover:bg-[var(--console-sidebar-accent)] focus-visible:ring-2 focus-visible:ring-[var(--brand)] focus-visible:outline-none"
        >
          {t("Manage")}
        </button>
      </div>
      {showAttention ? (
        <p className="min-w-0 truncate text-[11px] leading-snug text-[var(--console-muted)] tabular-nums">
          {t("{0} need attention", [summary.attentionCount])}
        </p>
      ) : sessionCount !== undefined ? (
        <p className="min-w-0 truncate text-[11px] leading-snug text-[var(--console-muted)] tabular-nums">
          <SessionRangeCount template="{0} sessions in range" count={sessionCount} />
        </p>
      ) : null}
    </>
  );
}

/** Source machines of a Hub. Without a Hub the sidebar has no footer. */
export function HubFooter({
  sessionCount,
  onManage,
}: {
  sessionCount: number;
  onManage: () => void;
}) {
  return (
    <div className="mt-2 mr-2 flex shrink-0 flex-col gap-1.5 rounded-lg border border-[var(--console-border)] px-3 py-2.5">
      <NodeSummary onManage={onManage} sessionCount={sessionCount} />
    </div>
  );
}
