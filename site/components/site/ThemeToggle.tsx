"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import {
  applyTheme,
  isThemeMode,
  nextTheme,
  resolveTheme,
  THEME_KEY,
  type ResolvedTheme,
  type ThemeMode,
} from "@/lib/theme";

const icons = { system: Monitor, light: Sun, dark: Moon };
const names: Record<ThemeMode, string> = {
  system: "System",
  light: "Light",
  dark: "Dark",
};

export function ThemeToggle() {
  const [mode, setMode] = useState<ThemeMode>("system");
  const [resolved, setResolved] = useState<ResolvedTheme>("light");

  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const stored = localStorage.getItem(THEME_KEY);
    const initial = isThemeMode(stored) ? stored : "system";
    setMode(initial);
    setResolved(resolveTheme(initial, query.matches));
  }, []);

  useEffect(() => {
    if (mode !== "system") return;
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      applyTheme("system");
      setResolved(query.matches ? "dark" : "light");
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [mode]);

  function cycle() {
    const target = nextTheme(mode, resolved);
    setMode(target);
    if (target === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, target);
    applyTheme(target);
    setResolved(
      resolveTheme(
        target,
        window.matchMedia("(prefers-color-scheme: dark)").matches,
      ),
    );
  }

  const Icon = icons[mode];
  const upcoming = names[nextTheme(mode, resolved)].toLowerCase();

  return (
    <button
      type="button"
      className="nav-theme"
      onClick={cycle}
      aria-label={`Theme: ${names[mode]}. Switch to ${upcoming}.`}
      title={`Theme: ${names[mode]}`}
    >
      <Icon size={16} aria-hidden="true" />
    </button>
  );
}
