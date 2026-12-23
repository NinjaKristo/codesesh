/**
 * How each agent uses tools: how many calls, how many per session, how often they fail and what
 * they are spent on. A row opens to the agent's own tool names.
 */
import { useState } from "react";
import type { DashboardAgentToolStat } from "@codesesh/contract";
import { t } from "../../i18n/translate";
import { findAgent, type AgentCatalog } from "../../lib/agents";
import { formatInt, formatShare } from "../../lib/format";
import { TOOL_KINDS, toolKind, type ToolKind } from "../../lib/tool-kinds";
import { AgentIcon } from "../AgentIcon";
import { Collapsible } from "../ui/collapsible";
import { ChevronDown } from "../ui/icons";

const TOOL_LIMIT = 12;
const COLUMN_CLASS =
  "grid grid-cols-[minmax(0,1fr)_3.5rem_5.5rem_3.5rem] items-center gap-x-3 sm:grid-cols-[minmax(0,11rem)_4rem_6rem_4rem_minmax(6rem,1fr)]";

/** Small averages keep a second decimal, and a tool that was used never reads as zero. */
function formatAverage(calls: number, sessions: number): string {
  const average = calls / sessions;
  if (average >= 1) return average.toFixed(1);
  return average < 0.01 ? "<0.01" : average.toFixed(2);
}

function kindTotals(stat: DashboardAgentToolStat): Map<ToolKind, number> {
  const totals = new Map<ToolKind, number>();
  for (const { tool, calls } of stat.tools) {
    const kind = toolKind(tool);
    totals.set(kind, (totals.get(kind) ?? 0) + calls);
  }
  return totals;
}

function ToolMix({ stat }: { stat: DashboardAgentToolStat }) {
  const totals = kindTotals(stat);
  const used = TOOL_KINDS.filter((kind) => (totals.get(kind.id) ?? 0) > 0);
  const label = used
    .map((kind) => `${t(kind.label)} ${formatShare(totals.get(kind.id)! / stat.calls)}`)
    .join(", ");
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className="col-span-4 mt-1.5 flex h-2.5 gap-0.5 sm:col-span-1 sm:mt-0"
    >
      {used.map((kind) => (
        <span
          key={kind.id}
          className="min-w-[2px] rounded-[2px]"
          style={{ flex: `${totals.get(kind.id)} 1 0`, background: kind.color }}
        />
      ))}
    </span>
  );
}

function AgentToolRow({
  stat,
  agentCatalog,
}: {
  stat: DashboardAgentToolStat;
  agentCatalog: AgentCatalog;
}) {
  const [open, setOpen] = useState(false);
  const agent = findAgent(agentCatalog, stat.agent);
  const name = agent?.displayName ?? stat.agent;
  const tools = stat.tools.slice(0, TOOL_LIMIT);
  const hidden = stat.tools.length - tools.length;
  return (
    <li data-testid="overview-tool-agent-row">
      <button
        type="button"
        aria-expanded={open}
        aria-label={t("{0}: {1} tool calls, {2} per session, {3} failed", [
          name,
          formatInt(stat.calls),
          formatAverage(stat.calls, stat.sessions),
          formatShare(stat.errors / stat.calls),
        ])}
        onClick={() => setOpen(!open)}
        className={`${COLUMN_CLASS} -mx-2 w-[calc(100%+1rem)] rounded-sm px-2 py-2.5 text-left text-xs motion-hover hover:bg-[var(--console-surface-muted)] focus-visible:ring-2 focus-visible:ring-[var(--brand)] focus-visible:outline-none`}
      >
        <span className="flex min-w-0 items-center gap-2 font-medium text-[var(--console-text)]">
          <ChevronDown
            aria-hidden="true"
            data-open={open || undefined}
            className="motion-chevron size-3 shrink-0 text-[var(--console-muted)]"
          />
          {agent?.icon ? (
            <AgentIcon
              icon={agent.icon}
              iconColored={agent.iconColored}
              alt=""
              className="size-3.5 shrink-0 object-contain"
            />
          ) : null}
          <span className="truncate">{name}</span>
        </span>
        <span className="console-mono text-right text-[var(--console-text)] tabular-nums">
          {formatInt(stat.calls)}
        </span>
        <span className="console-mono text-right text-[var(--console-text)] tabular-nums">
          {formatAverage(stat.calls, stat.sessions)}
        </span>
        <span className="console-mono text-right text-[var(--console-text)] tabular-nums">
          {formatShare(stat.errors / stat.calls)}
        </span>
        <ToolMix stat={stat} />
      </button>
      <Collapsible open={open}>
        {() => (
          <div className="pb-3 sm:pl-5">
            <table className="w-full table-fixed text-xs">
              <caption className="sr-only">{t("Tools used by {0}", [name])}</caption>
              <colgroup>
                <col />
                <col className="w-14" />
                <col className="w-24" />
                <col className="w-16" />
                <col className="w-16" />
              </colgroup>
              <thead>
                <tr className="text-[11px] text-[var(--console-muted)]">
                  <th scope="col" className="py-1 text-left font-normal">
                    {t("Tool")}
                  </th>
                  <th scope="col" className="py-1 text-right font-normal">
                    {t("Calls")}
                  </th>
                  <th scope="col" className="py-1 text-right font-normal">
                    {t("Avg / session")}
                  </th>
                  <th scope="col" className="py-1 text-right font-normal">
                    {t("Share")}
                  </th>
                  <th scope="col" className="py-1 text-right font-normal">
                    {t("Failed")}
                  </th>
                </tr>
              </thead>
              <tbody className="console-mono text-[var(--console-text)] tabular-nums">
                {tools.map((tool) => (
                  <tr key={tool.tool} className="border-t border-[var(--console-border)]">
                    <th
                      scope="row"
                      className="truncate py-1 text-left font-normal"
                      title={tool.tool}
                    >
                      {tool.tool}
                    </th>
                    <td className="py-1 text-right">{formatInt(tool.calls)}</td>
                    <td className="py-1 text-right">{formatAverage(tool.calls, stat.sessions)}</td>
                    <td className="py-1 text-right">{formatShare(tool.calls / stat.calls)}</td>
                    <td className="py-1 text-right">{formatShare(tool.errors / tool.calls)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {hidden > 0 ? (
              <p className="pt-1.5 text-[11px] text-[var(--console-muted)]">
                {t("{0} more tools", [formatInt(hidden)])}
              </p>
            ) : null}
          </div>
        )}
      </Collapsible>
    </li>
  );
}

export function OverviewToolCalls({
  stats,
  agentCatalog,
}: {
  stats: readonly DashboardAgentToolStat[];
  agentCatalog: AgentCatalog;
}) {
  const used = stats.filter((stat) => stat.calls > 0);
  const kinds = new Set(used.flatMap((stat) => stat.tools.map((tool) => toolKind(tool.tool))));
  return (
    <section
      aria-label={t("Tool calls by agent")}
      data-testid="overview-tool-calls"
      className="border-t border-[var(--console-border)] px-[18px] pt-3.5 pb-2"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h4 className="text-[13px] font-semibold text-[var(--console-text)]">{t("Tool calls")}</h4>
        <span className="text-xs text-[var(--console-muted)] tabular-nums">
          {t("{0} calls", [formatInt(used.reduce((sum, stat) => sum + stat.calls, 0))])}
        </span>
      </div>
      {used.length === 0 ? (
        <p className="py-6 text-center text-sm text-[var(--console-muted)]">{t("No tool calls")}</p>
      ) : (
        <>
          <div
            aria-hidden
            className={`${COLUMN_CLASS} mt-2.5 pb-1 text-[11px] text-[var(--console-muted)]`}
          >
            <span>{t("Agent")}</span>
            <span className="text-right">{t("Calls")}</span>
            <span className="text-right">{t("Avg / session")}</span>
            <span className="text-right">{t("Failed")}</span>
            <span className="hidden sm:block">{t("What they are for")}</span>
          </div>
          <ul className="divide-y divide-[var(--console-border)] border-t border-[var(--console-border)]">
            {used.map((stat) => (
              <AgentToolRow key={stat.agent} stat={stat} agentCatalog={agentCatalog} />
            ))}
          </ul>
          <ul
            aria-hidden
            className="flex flex-wrap gap-x-3.5 gap-y-1 py-2 text-[11px] text-[var(--console-muted)]"
          >
            {TOOL_KINDS.filter((kind) => kinds.has(kind.id)).map((kind) => (
              <li key={kind.id} className="flex items-center gap-1.5">
                <span className="size-2 rounded-[2px]" style={{ background: kind.color }} />
                {t(kind.label)}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
