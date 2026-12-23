import { useContext } from "react";
import { ResolvedThemeContext } from "../../hooks/useTheme";
import type { Theme } from "../../hooks/useUiPreferences";
import { t } from "../../i18n/translate";
import { playSound } from "../../lib/sound";
import { cn } from "../../lib/utils";
import { Moon, Sun } from "../ui/icons";

/** One icon button that switches between light and dark. */
export function ThemeToggle({
  onChangeTheme,
  className,
}: {
  onChangeTheme: (theme: Theme) => void;
  className?: string;
}) {
  const next = useContext(ResolvedThemeContext) === "dark" ? "light" : "dark";
  const label = next === "dark" ? t("Switch to dark mode") : t("Switch to light mode");
  const Icon = next === "dark" ? Moon : Sun;
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => {
        onChangeTheme(next);
        playSound(next === "dark" ? "theme.dark" : "theme.light");
      }}
      className={cn(
        "inline-flex size-7 shrink-0 items-center justify-center rounded-md text-[var(--console-muted)] motion-hover hover:bg-[var(--console-sidebar-accent)] hover:text-[var(--console-text)] focus-visible:ring-2 focus-visible:ring-[var(--brand)] focus-visible:outline-none",
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-4" />
    </button>
  );
}
