/** Storage key for the chosen theme ("light" | "dark"); unset means dark, the default. */
export const THEME_KEY = "theme";

/** Inline before first paint: dark unless the visitor picked light. */
export const THEME_SCRIPT = `(()=>{try{document.documentElement.classList.toggle("dark",localStorage.getItem("${THEME_KEY}")!=="light")}catch(e){}})()`;

/** Same rule as `THEME_SCRIPT`, for when React rebuilds <html> on the client. */
export function applyTheme() {
  try {
    document.documentElement.classList.toggle("dark", localStorage.getItem(THEME_KEY) !== "light");
  } catch {
    document.documentElement.classList.add("dark");
  }
}

/** Flips the theme and remembers the choice. */
export function toggleTheme() {
  const dark = document.documentElement.classList.toggle("dark");
  try {
    localStorage.setItem(THEME_KEY, dark ? "dark" : "light");
  } catch {
    // Private mode: the choice lasts for this page only.
  }
}
