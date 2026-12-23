import { t } from "../../i18n/translate";
/**
 * Where the tokens went, by model and by agent. Each card pairs a ring of
 * token shares with the table it is drawn from.
 */
import type { ReactNode } from "react";
import type {
  DashboardAgentStat,
  DashboardTotals,
  ModelDistributionEntry,
} from "@codesesh/contract";
import { formatCompact, formatInt, formatShare } from "../../lib/format";
import { modelColor } from "../../lib/model-breakdown";
import { cn } from "../../lib/utils";
import { AgentIcon } from "../AgentIcon";
import { AnimatedMetricValue, compactUnitKey } from "../ui/animated-number";
import { CollapsibleCard } from "../ui/collapsible-card";
import { OverflowTooltip, OverflowTooltipGroup } from "../ui/overflow-tooltip";
import { SmartMiddleText } from "../ui/smart-middle-text";

const MODEL_LIMIT = 5;
const AGENT_LIMIT = 6;
const OTHER_COLOR = "var(--console-border-strong)";
const AGENT_COLORS = [
  "var(--brand)",
  "var(--console-text)",
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-4)",
  "var(--chart-3)",
];
const RING_GAP_DEGREES = 1.2;

interface BreakdownRow {
  key: string;
  label: string;
  mono?: boolean;
  sub?: string;
  icon?: ReactNode;
  color: string;
  tokens: number;
  active?: boolean;
  actionLabel?: string;
  onSelect?: () => void;
}

function conicGradient(values: readonly number[], colors: readonly string[]): string {
  const total = values.reduce((sum, value) => sum + Math.max(value, 0), 0);
  if (total <= 0) return "var(--console-surface-muted)";
  const gap = values.filter((value) => value > 0).length > 1 ? RING_GAP_DEGREES : 0;
  const stops: string[] = [];
  let angle = 0;
  values.forEach((value, index) => {
    if (value <= 0) return;
    const span = (value / total) * 360;
    const end = angle + Math.max(span - gap, Math.min(span, 0.8));
    stops.push(
      `${colors[index]} ${angle}deg ${end}deg`,
      `transparent ${end}deg ${angle + span}deg`,
    );
    angle += span;
  });
  return `conic-gradient(${stops.join(", ")})`;
}

function ringMask(thickness: number): string {
  return `radial-gradient(farthest-side, transparent calc(100% - ${thickness}px), #000 calc(100% - ${thickness - 0.5}px))`;
}

function UsageRing({
  rows,
  centerValue,
  centerLabel,
}: {
  rows: readonly BreakdownRow[];
  centerValue: ReactNode;
  centerLabel: string;
}) {
  const colors = rows.map((row) => row.color);
  const outer = ringMask(16);
  return (
    <div aria-hidden className="relative size-[148px] shrink-0">
      <span
        className="absolute inset-0 rounded-full"
        style={{
          background: conicGradient(
            rows.map((row) => row.tokens),
            colors,
          ),
          mask: outer,
          WebkitMask: outer,
        }}
      />
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="console-mono text-[17px] text-[var(--console-text)]">{centerValue}</span>
        <span className="text-[10px] text-[var(--console-muted)]">{centerLabel}</span>
      </span>
    </div>
  );
}

function BreakdownCard({
  id,
  title,
  meta,
  nameHeader,
  rows,
  centerValue,
  centerLabel,
  rowTestId,
  emptyText,
}: {
  id: string;
  title: string;
  meta: string;
  nameHeader: string;
  rows: readonly BreakdownRow[];
  centerValue: ReactNode;
  centerLabel: string;
  rowTestId?: string;
  emptyText: string;
}) {
  const totalTokens = rows.reduce((sum, row) => sum + row.tokens, 0);

  return (
    <CollapsibleCard
      id={id}
      title={title}
      meta={<span className="text-xs text-[var(--console-muted)]">{meta}</span>}
    >
      {rows.length === 0 ? (
        <p className="flex-1 px-[18px] py-10 text-center text-sm text-[var(--console-muted)]">
          {emptyText}
        </p>
      ) : (
        <div className="grid flex-1 items-start gap-6 p-[18px] sm:grid-cols-[148px_minmax(0,1fr)]">
          <div className="flex justify-center">
            <UsageRing rows={rows} centerValue={centerValue} centerLabel={centerLabel} />
          </div>
          <table className="w-full table-fixed text-xs">
            <caption className="sr-only">{title}</caption>
            <colgroup>
              <col />
              <col className="w-16" />
            </colgroup>
            <thead>
              <tr className="text-[11px] text-[var(--console-muted)]">
                <th scope="col" className="pb-1.5 text-left font-normal">
                  {nameHeader}
                </th>
                <th scope="col" className="pb-1.5 text-right font-normal">
                  {t("Tokens")}
                </th>
              </tr>
            </thead>
            <OverflowTooltipGroup>
              <tbody>
                {rows.map((row) => {
                  const labelContent = (
                    <>
                      <span
                        aria-hidden
                        className="size-2 shrink-0 rounded-[2px]"
                        style={{ background: row.color }}
                      />
                      {row.icon}
                      <span className="min-w-0 flex-1">
                        <OverflowTooltip text={row.label} className="block w-full">
                          {row.mono ? (
                            <SmartMiddleText
                              value={row.label}
                              mode="suffix"
                              className="console-mono font-medium text-[var(--console-text)]"
                            />
                          ) : (
                            <span className="block truncate font-medium text-[var(--console-text)]">
                              {row.label}
                            </span>
                          )}
                        </OverflowTooltip>
                        {row.sub ? (
                          <OverflowTooltip
                            text={row.sub}
                            bindFocusOwner={false}
                            className="block w-full"
                          >
                            <span className="block truncate text-[10px] text-[var(--console-muted)]">
                              {row.sub}
                            </span>
                          </OverflowTooltip>
                        ) : null}
                      </span>
                    </>
                  );
                  return (
                    <tr
                      key={row.key}
                      data-testid={rowTestId}
                      className={cn(
                        "border-t border-[var(--console-border)]",
                        row.onSelect
                          ? "cursor-pointer motion-hover hover:bg-[var(--console-surface-muted)]"
                          : null,
                        row.active ? "bg-[var(--brand-soft)]" : null,
                      )}
                      onClick={
                        row.onSelect
                          ? (event) => {
                              if (
                                event.target instanceof Element &&
                                event.target.closest("button")
                              ) {
                                return;
                              }
                              row.onSelect?.();
                            }
                          : undefined
                      }
                    >
                      <th scope="row" className="py-2 text-left font-normal">
                        {row.onSelect ? (
                          <button
                            type="button"
                            aria-pressed={row.active}
                            aria-label={row.actionLabel}
                            onClick={row.onSelect}
                            className="flex w-full min-w-0 items-center gap-2 rounded-sm text-left focus-visible:ring-2 focus-visible:ring-[var(--brand)] focus-visible:outline-none"
                          >
                            {labelContent}
                          </button>
                        ) : (
                          <span className="flex min-w-0 items-center gap-2">{labelContent}</span>
                        )}
                      </th>
                      <td className="console-mono py-2 text-right text-[var(--console-text)]">
                        {formatCompact(row.tokens)}
                        <span className="block text-[10px] text-[var(--console-muted)]">
                          {formatShare(row.tokens / totalTokens)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </OverflowTooltipGroup>
          </table>
        </div>
      )}
    </CollapsibleCard>
  );
}

export function OverviewModelBreakdown({
  models,
  totals,
  onSelectModel,
}: {
  models: readonly ModelDistributionEntry[];
  totals: DashboardTotals;
  onSelectModel?: (model: string) => void;
}) {
  const ranked = models.filter((entry) => entry.tokens > 0).toSorted((a, b) => b.tokens - a.tokens);
  const rows: BreakdownRow[] = ranked.slice(0, MODEL_LIMIT).map((entry) => ({
    key: entry.model,
    label: entry.model,
    mono: true,
    sub: t("{0} sessions", [formatInt(entry.sessions)]),
    color: modelColor(entry.model),
    tokens: entry.tokens,
    actionLabel: onSelectModel ? t("Search sessions using {0}", [entry.model]) : undefined,
    onSelect: onSelectModel ? () => onSelectModel(entry.model) : undefined,
  }));
  const rest = ranked.slice(MODEL_LIMIT);
  const otherTokens = Math.max(totals.tokens - rows.reduce((sum, row) => sum + row.tokens, 0), 0);
  if (otherTokens > 0) {
    rows.push({
      key: "__other",
      label: t("Other"),
      mono: false,
      sub: rest.length > 0 ? rest.map((entry) => entry.model).join(" · ") : undefined,
      color: OTHER_COLOR,
      tokens: otherTokens,
    });
  }

  return (
    <BreakdownCard
      id="by-model"
      title={t("By model")}
      meta={`${t("{0} models", [ranked.length])} · ${t("by tokens")}`}
      nameHeader={t("Model")}
      rows={rows}
      centerValue={
        <AnimatedMetricValue
          value={totals.tokens}
          format={formatCompact}
          unitKey={compactUnitKey(totals.tokens)}
        />
      }
      centerLabel={t("Tokens")}
      rowTestId="overview-model-row"
      emptyText={t("No model data")}
    />
  );
}

export function OverviewAgentBreakdown({
  perAgent,
  totals,
  activeAgent,
  onSelectAgent,
}: {
  perAgent: readonly DashboardAgentStat[];
  totals: DashboardTotals;
  activeAgent?: string;
  onSelectAgent?: (agent: string) => void;
}) {
  const ranked = perAgent.toSorted((a, b) => b.tokens - a.tokens || b.sessions - a.sessions);
  const rows: BreakdownRow[] = ranked.slice(0, AGENT_LIMIT).map((agent, index) => {
    const agentKey = agent.name.toLowerCase();
    return {
      key: agent.name,
      label: agent.displayName,
      sub: t("{0} sessions", [formatInt(agent.sessions)]),
      icon: (
        <AgentIcon
          icon={agent.icon}
          iconColored={agent.iconColored}
          alt={agent.displayName}
          className="size-3.5 shrink-0 text-[var(--console-text)]"
        />
      ),
      color: AGENT_COLORS[index] ?? OTHER_COLOR,
      tokens: agent.tokens,
      active: onSelectAgent ? activeAgent === agentKey : undefined,
      actionLabel: onSelectAgent ? t("Filter by {0}", [agent.displayName]) : undefined,
      onSelect: onSelectAgent ? () => onSelectAgent(agentKey) : undefined,
    };
  });
  const rest = ranked.slice(AGENT_LIMIT);
  if (rest.length > 0) {
    rows.push({
      key: "__other",
      label: t("Other"),
      sub: t("{0} sessions", [formatInt(rest.reduce((sum, agent) => sum + agent.sessions, 0))]),
      color: OTHER_COLOR,
      tokens: rest.reduce((sum, agent) => sum + agent.tokens, 0),
    });
  }

  return (
    <BreakdownCard
      id="by-agent"
      title={t("By agent")}
      meta={`${t("{0} agents", [perAgent.length])} · ${t("by tokens")}`}
      nameHeader={t("Agent")}
      rows={rows}
      centerValue={<AnimatedMetricValue value={totals.sessions} format={formatInt} />}
      centerLabel={t("Sessions")}
      rowTestId="overview-agent-row"
      emptyText={t("No data")}
    />
  );
}
