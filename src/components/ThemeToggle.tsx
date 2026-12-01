"use client";

import { Moon, Sun } from "runeicons-react";
import { useTheme } from "@/app/providers";

export default function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  return <button
    type="button"
    onClick={toggleTheme}
    aria-label={`Switch to ${next} theme`}
    title={`Switch to ${next} theme`}
    className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-transparent bg-transparent text-[var(--muted)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--terracotta)] ${className}`}
  >
    {theme === "dark" ? <Sun size={17}/> : <Moon size={17}/>}
    <span className="sr-only">Switch to {next} theme</span>
  </button>;
}
