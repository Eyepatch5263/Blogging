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
    className={`theme-toggle inline-flex h-11 w-11 shrink-0 appearance-none items-center justify-center border-0 bg-transparent p-0 text-[var(--muted)] transition-colors hover:bg-transparent hover:text-[var(--ink)] ${className}`}
  >
    {theme === "dark" ? <Sun size={17}/> : <Moon size={17}/>}
    <span className="sr-only">Switch to {next} theme</span>
  </button>;
}
