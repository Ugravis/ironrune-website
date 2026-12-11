"use client";

import { cn } from "@ironrune/ui/lib/utils";
import { Moon, Sun } from "lucide-react";
import { toggleTheme } from "@/lib/theme";

/** Icons swap through the `dark` class, so the server render never mismatches. */
export function ThemeToggle({ label, className }: { label: string; className?: string }) {
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={cn("grid size-9 place-items-center opacity-70 transition-opacity hover:opacity-100", className)}
    >
      <Moon className="size-4 dark:hidden" />
      <Sun className="hidden size-4 dark:block" />
    </button>
  );
}
