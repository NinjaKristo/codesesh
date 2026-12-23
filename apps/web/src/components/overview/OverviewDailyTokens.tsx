import { t } from "../../i18n/translate";
/**
 * Tokens per calendar day, stacked by kind. The card starts closed on every load.
 */
import { useMemo, useRef, useState } from "react";
import type { DashboardDailyBucket } from "@codesesh/contract";
import { niceMax } from "../../lib/chart-scale";
import { formatCompact, formatInt, formatMonthDay } from "../../lib/format";
import { TOKEN_KINDS, bucketTokens } from "../../lib/token-usage";
import { cn } from "../../lib/utils";
import { ChartKeyboardList } from "../ui/chart-keyboard-list";
import { ChartTooltip, type ChartTooltipPointer } from "../ui/chart-tooltip";
import { EmptyState } from "../ui/empty-state";
import { ActiveCalendarIllustration } from "../ui/tactile-icons";
import { CollapsibleCard } from "../ui/collapsible-card";

const PLOT_HEIGHT = 240;
const TICKS = [1, 0.75, 0.5, 0.25, 0];
/** Above this many days the per-bar labels and weekday names collide. */
const LABELLED_DAYS = 14;
const MAX_DATE_TICKS = 7;

function calendarDay(date: string): Date {
  const [year, month, day] = date.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(year!, month! - 1, day!));
}

/** Day index → tick order. Narrow screens show every other tick. */
function dateTicks(count: number): Map<number, number> {
  const indexes =
    count <= LABELLED_DAYS
      ? Array.from({ length: count }, (_, index) => index)
      : Array.from({ length: MAX_DATE_TICKS }, (_, index) =>
          Math.round((index * (count - 1)) / (MAX_DATE_TICKS - 1)),
        );
  return new Map(indexes.map((index, order) => [index, order]));
}

export function OverviewDailyTokens({
  daily,
  onSelectDay,
}: {
  daily: readonly DashboardDailyBucket[];
  onSelectDay?: (date: string) => void;
}) {
  const hasActivity = (bucket: DashboardDailyBucket) =>
    bucket.sessions > 0 ||
    bucket.messages > 0 ||
    bucket.input + bucket.output + bucket.cache_read + bucket.cache_create > 0;
  const [active, setActive] = useState<number | null>(null);
  const [pointer, setPointer] = useState<ChartTooltipPointer | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const chart = useMemo(() => {
    const totals = daily.map((bucket) => bucketTokens(bucket));
    const tokenMax = niceMax(Math.max(0, ...totals));
    const average = totals.length
      ? totals.reduce((sum, value) => sum + value, 0) / totals.length
      : 0;
    const weekday = new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" });
    const days = daily.map((bucket) => {
      const date = calendarDay(bucket.date);
      return {
        label: formatMonthDay(bucket.date),
        weekday: weekday.format(date),
        weekend: date.getUTCDay() === 0 || date.getUTCDay() === 6,
      };
    });
    const itemLabels = daily.map((bucket, index) =>
      t("{0}: {1} tokens, {2} sessions", [
        days[index]!.label,
        formatCompact(totals[index]!),
        formatInt(bucket.sessions),
      ]),
    );
    return { totals, tokenMax, average, days, itemLabels };
  }, [daily]);

  const count = daily.length;
  const labelled = count <= LABELLED_DAYS;
  const ticks = dateTicks(count);
  const hovered = active === null ? undefined : daily[active];
  const minChartWidth =
    count > LABELLED_DAYS
      ? Math.min(Math.max(count * 10 + 120, 480), 960)
      : count > 7
        ? 380
        : undefined;

  return (
    <CollapsibleCard
      id="daily-tokens"
      title={t("Daily tokens")}
      defaultOpen={false}
      remember={false}
      meta={(open) =>
        open ? (
          <ul className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] text-[var(--console-muted)]">
            {TOKEN_KINDS.map((kind) => (
              <li key={kind.key} className="flex items-center gap-1.5">
                <span aria-hidden className={cn("size-2 rounded-[2px]", kind.swatch)} />
                {t(kind.label)}
              </li>
            ))}
          </ul>
        ) : null
      }
    >
      <div className="px-[18px] pb-[18px]">
        {count === 0 ? (
          <div className="py-6">
            <EmptyState
              illustration={<ActiveCalendarIllustration />}
              title={t("No usage data")}
              className="mx-auto max-w-sm"
            />
          </div>
        ) : (
          <div
            ref={scrollContainerRef}
            onScroll={() => {
              if (pointer !== null) {
                setPointer(null);
                setActive(null);
              }
            }}
            className="overflow-x-auto pt-6 pb-1"
          >
            <div
              className="grid grid-cols-[44px_minmax(0,1fr)] gap-x-2.5"
              style={minChartWidth ? { minWidth: minChartWidth } : undefined}
            >
              <div
                aria-hidden
                className="console-mono -mt-1.5 flex h-[252px] flex-col items-end justify-between text-[10px] leading-3 text-[var(--console-muted)]"
              >
                {TICKS.map((ratio) => (
                  <span key={ratio}>{formatCompact(chart.tokenMax * ratio)}</span>
                ))}
              </div>

              <div
                className="relative border-b border-[var(--console-border-strong)]"
                style={{
                  height: PLOT_HEIGHT,
                  backgroundImage: "linear-gradient(var(--console-border) 1px, transparent 1px)",
                  backgroundSize: `100% ${PLOT_HEIGHT / (TICKS.length - 1)}px`,
                }}
                onPointerMove={(event) => {
                  if (event.pointerType !== "mouse") return;
                  const rect = event.currentTarget.getBoundingClientRect();
                  if (rect.width <= 0 || rect.height <= 0) return;
                  const scrollRect = scrollContainerRef.current?.getBoundingClientRect();
                  const visibleLeft = scrollRect ? Math.max(0, scrollRect.left - rect.left) : 0;
                  const visibleRight = scrollRect
                    ? Math.min(rect.width, scrollRect.right - rect.left)
                    : rect.width;
                  setPointer({
                    x: event.clientX - rect.left,
                    y: event.clientY - rect.top,
                    plotWidth: rect.width,
                    plotHeight: rect.height,
                    visibleLeft,
                    visibleRight,
                  });
                }}
                onPointerLeave={(event) => {
                  if (event.pointerType === "mouse") {
                    setPointer(null);
                  }
                }}
              >
                <div className="absolute inset-0 flex">
                  {daily.map((bucket, index) => (
                    <div
                      key={bucket.date}
                      data-testid="overview-daily-column"
                      className={cn(
                        "flex min-w-0 flex-1 flex-col items-center justify-end gap-0.5",
                        onSelectDay && hasActivity(bucket) ? "cursor-pointer" : null,
                        active === index
                          ? "bg-[var(--brand-soft)]"
                          : chart.days[index]!.weekend && count <= 31
                            ? "bg-[var(--console-surface-muted)]"
                            : null,
                      )}
                      onPointerEnter={(event) => {
                        if (event.pointerType === "mouse") setActive(index);
                      }}
                      onPointerMove={(event) => {
                        if (event.pointerType === "mouse") {
                          setActive((current) => (current === index ? current : index));
                        }
                      }}
                      onPointerLeave={(event) => {
                        if (event.pointerType === "mouse") setActive(null);
                      }}
                      onClick={
                        onSelectDay && hasActivity(bucket)
                          ? () => onSelectDay(bucket.date.slice(0, 10))
                          : undefined
                      }
                    >
                      {labelled && chart.totals[index]! > 0 ? (
                        <span className="console-mono text-[11px] leading-none font-medium text-[var(--console-text-secondary)] max-sm:hidden">
                          {formatCompact(chart.totals[index]!)}
                        </span>
                      ) : null}
                      <div
                        className={cn(
                          "flex flex-col-reverse gap-px",
                          labelled ? "w-[44%] max-w-[60px]" : "w-[70%]",
                        )}
                      >
                        {TOKEN_KINDS.map((kind) =>
                          bucket[kind.key] > 0 ? (
                            <span
                              key={kind.key}
                              className={cn(
                                "block rounded-[2px] last:rounded-t-[6px]",
                                kind.swatch,
                              )}
                              style={{
                                height: Math.max(
                                  (bucket[kind.key] / chart.tokenMax) * PLOT_HEIGHT,
                                  1.5,
                                ),
                              }}
                            />
                          ) : null,
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {chart.average > 0 ? (
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-x-0 border-t border-dashed border-[var(--console-text)]/40"
                    style={{ bottom: (chart.average / chart.tokenMax) * PLOT_HEIGHT }}
                  >
                    <span className="console-mono absolute bottom-1 left-1.5 rounded-full bg-[var(--console-surface)] px-1.5 text-[10px] text-[var(--console-text-secondary)] shadow-[inset_0_0_0_1px_var(--console-border)]">
                      {t("Daily average {0}", [formatCompact(chart.average)])}
                    </span>
                  </div>
                ) : null}

                <ChartKeyboardList
                  label={t("Daily tokens chart")}
                  itemLabels={chart.itemLabels}
                  activeIndex={active}
                  onActiveIndexChange={(next) => {
                    setPointer(null);
                    setActive(next);
                  }}
                  onActivate={
                    onSelectDay
                      ? (index) => {
                          const bucket = daily[index]!;
                          if (hasActivity(bucket)) onSelectDay(bucket.date.slice(0, 10));
                        }
                      : undefined
                  }
                  layout="columns"
                />

                {hovered && active !== null ? (
                  <ChartTooltip index={active} count={count} pointer={pointer}>
                    <div className="flex justify-between gap-6 font-semibold">
                      <span>
                        {chart.days[active]!.label} {chart.days[active]!.weekday}
                      </span>
                      <span className="font-normal text-[var(--console-muted)]">
                        {t("{0} sessions", [formatInt(hovered.sessions)])}
                      </span>
                    </div>
                    {TOKEN_KINDS.map((kind) => (
                      <div key={kind.key} className="mt-1 flex items-center gap-2">
                        <span aria-hidden className={cn("size-2 rounded-[2px]", kind.swatch)} />
                        {t(kind.label)}
                        <span className="ml-auto">{formatCompact(hovered[kind.key])}</span>
                      </div>
                    ))}
                  </ChartTooltip>
                ) : null}
              </div>

              <div aria-hidden className="col-start-2 flex pt-2 text-center">
                {chart.days.map((day, index) => (
                  <span
                    key={daily[index]!.date}
                    className={cn(
                      "flex min-w-0 flex-1 flex-col items-center",
                      ticks.size > 4 && (ticks.get(index) ?? 0) % 2 === 1
                        ? "max-sm:invisible"
                        : null,
                    )}
                  >
                    {ticks.has(index) ? (
                      <>
                        <span className="console-mono block text-[11px] font-medium whitespace-nowrap text-[var(--console-text)]">
                          {day.label}
                        </span>
                        {labelled ? (
                          <span className="block text-[10px] text-[var(--console-muted)]">
                            {day.weekday}
                          </span>
                        ) : null}
                      </>
                    ) : null}
                  </span>
                ))}
              </div>

              <div className="sr-only">
                <table>
                  <caption>{t("Daily tokens data")}</caption>
                  <thead>
                    <tr>
                      <th scope="col">{t("Date")}</th>
                      {TOKEN_KINDS.map((kind) => (
                        <th key={kind.key} scope="col">
                          {t(kind.label)}
                        </th>
                      ))}
                      <th scope="col">{t("Sessions")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {daily.map((bucket) => (
                      <tr key={bucket.date}>
                        <th scope="row">{formatMonthDay(bucket.date)}</th>
                        {TOKEN_KINDS.map((kind) => (
                          <td key={kind.key}>{formatInt(bucket[kind.key])}</td>
                        ))}
                        <td>{formatInt(bucket.sessions)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </CollapsibleCard>
  );
}
