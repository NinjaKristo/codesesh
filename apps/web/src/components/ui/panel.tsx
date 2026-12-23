/**
 * The redesign card shell. Every overview / timeline / reader card is a `Panel`
 * so the surface, hairline and elevation are declared exactly once.
 */
import type * as React from "react";

import { cn } from "../../lib/utils";

export function Panel({ className, children, ...rest }: React.ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "console-superellipse rounded-lg border border-[var(--console-border)] bg-[var(--console-surface)] shadow-[var(--shadow-raised)]",
        className,
      )}
      {...rest}
    >
      {children}
    </section>
  );
}
