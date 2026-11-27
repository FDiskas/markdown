import { useEffect, useState } from "react";

const THEME_STORAGE_KEY = "warkdown-theme";

function storeTheme(theme: "dark" | "light"): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage can be unavailable (private mode); the theme then lasts for the session only.
  }
}

/** Mirrors the `dark` class that the inline script in index.html sets before first paint. */
export function useTheme() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggleTheme() {
    const next = !isDark;
    document.documentElement.classList.toggle("dark", next);
    storeTheme(next ? "dark" : "light");
    setIsDark(next);
  }

  return { isDark, toggleTheme };
}
