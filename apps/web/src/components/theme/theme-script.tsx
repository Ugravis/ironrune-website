"use client";

import { THEME_SCRIPT } from "@/lib/theme";

/**
 * Inline, render-blocking script so the first paint already has the right theme.
 * Server HTML only: React would warn about a client-rendered <script>, and
 * hydration skips the extra tag in <head>.
 */
export function ThemeScript() {
  if (typeof window !== "undefined") return null;
  return <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />;
}
