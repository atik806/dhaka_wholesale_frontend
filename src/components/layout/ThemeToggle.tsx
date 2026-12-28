"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/src/providers/ThemeProvider";

/** Light/dark switch. `withLabel` spells it out, for menus. */
export function ThemeToggle({ className, withLabel = false }: { className?: string; withLabel?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const dark = theme === "dark";
  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  const Icon = dark ? Sun : Moon;
  return (
    <button type="button" onClick={toggleTheme} suppressHydrationWarning aria-label={withLabel ? undefined : label} className={className}>
      <Icon key={theme} className="pop h-5 w-5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
      {withLabel && label}
    </button>
  );
}
