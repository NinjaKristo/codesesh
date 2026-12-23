/**
 * A card that folds down to its title bar. Whether each card is open is kept in this browser
 * under its `id`; a card with `remember={false}` starts from `defaultOpen` on every load.
 */
import { useId, useState, type ReactNode } from "react";

import { cn } from "../../lib/utils";
import { Collapsible } from "./collapsible";
import { ChevronDown } from "./icons";
import { Panel } from "./panel";

export const CARD_STATE_STORAGE_KEY = "codesesh.cards";

function readCardStates(): Record<string, unknown> {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(CARD_STATE_STORAGE_KEY) ?? "{}");
    return typeof stored === "object" && stored !== null && !Array.isArray(stored)
      ? { ...stored }
      : {};
  } catch {
    return {};
  }
}

function rememberCardState(id: string, open: boolean) {
  try {
    localStorage.setItem(
      CARD_STATE_STORAGE_KEY,
      JSON.stringify({ ...readCardStates(), [id]: open }),
    );
  } catch {
    // The card still folds when browser storage is blocked.
  }
}

export function CollapsibleCard({
  id,
  title,
  label = title,
  meta,
  defaultOpen = true,
  remember = true,
  className,
  bodyClassName,
  testId,
  children,
}: {
  id: string;
  title: string;
  /** Accessible name when it should say more than the title. */
  label?: string;
  /** Shown at the right of the title bar; pass a function to depend on the open state. */
  meta?: ReactNode | ((open: boolean) => ReactNode);
  defaultOpen?: boolean;
  remember?: boolean;
  className?: string;
  bodyClassName?: string;
  testId?: string;
  children: ReactNode;
}) {
  const titleId = useId();
  const [open, setOpen] = useState(() => {
    const stored = remember ? readCardStates()[id] : undefined;
    return typeof stored === "boolean" ? stored : defaultOpen;
  });
  const toggle = () => {
    setOpen(!open);
    if (remember) rememberCardState(id, !open);
  };

  return (
    <Panel
      role="region"
      aria-label={label}
      data-testid={testId}
      className={cn("flex min-w-0 flex-col", className)}
    >
      <div
        className={cn(
          "flex min-h-12 flex-wrap items-center gap-x-4 gap-y-1 px-[18px] py-2",
          open && "border-b border-[var(--console-border)]",
        )}
      >
        <h3 className="min-w-0 flex-1 text-sm font-semibold text-[var(--console-text)]">
          <button
            type="button"
            aria-expanded={open}
            aria-labelledby={titleId}
            onClick={toggle}
            className="-ml-1.5 flex min-h-8 w-full items-center gap-2 rounded-md px-1.5 text-left focus-visible:ring-2 focus-visible:ring-[var(--brand)] focus-visible:outline-none"
          >
            <ChevronDown
              aria-hidden="true"
              data-open={open || undefined}
              className="motion-chevron size-3.5 shrink-0 text-[var(--console-muted)]"
            />
            <span id={titleId} className="truncate">
              {title}
            </span>
          </button>
        </h3>
        {typeof meta === "function" ? meta(open) : meta}
      </div>
      <Collapsible open={open} className="motion-collapsible-card relative">
        {() => (bodyClassName ? <div className={bodyClassName}>{children}</div> : children)}
      </Collapsible>
    </Panel>
  );
}
