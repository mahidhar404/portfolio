import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/cn";
import { applyTheme, readStoredTheme, type Theme } from "@/lib/theme";

const OPTIONS: Theme[] = ["light", "system", "dark"];

/** Narrow screens get a glyph; the accessible name still comes from aria-label. */
const GLYPH: Record<Theme, string> = { light: "☀", system: "◐", dark: "☾" };

export function ThemeToggle() {
  const { t } = useTranslation();
  const [theme, setTheme] = useState<Theme>(() => readStoredTheme());

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  return (
    <div
      role="radiogroup"
      aria-label={t("theme.label")}
      className="no-print flex rounded-lg border border-rule p-0.5"
    >
      {OPTIONS.map((option) => (
        <button
          key={option}
          type="button"
          role="radio"
          aria-checked={theme === option}
          onClick={() => setTheme(option)}
          title={t(`theme.${option}`)}
          className={cn(
            "rounded-md px-2.5 py-1 cursor-pointer font-display text-sm font-medium transition-colors",
            theme === option ? "bg-raised text-ink" : "text-muted hover:text-ink",
          )}
        >
          <span className="sr-only">{t(`theme.${option}`)}</span>
          <span aria-hidden="true">{GLYPH[option]}</span>
        </button>
      ))}
    </div>
  );
}
