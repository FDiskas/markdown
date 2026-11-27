import { useEffect, useState } from "react";

const MARKDOWN_STORAGE_KEY = "markdown-markdown";

function readStoredMarkdown(): string | null {
  try {
    return localStorage.getItem(MARKDOWN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function storeMarkdown(markdown: string): void {
  try {
    localStorage.setItem(MARKDOWN_STORAGE_KEY, markdown);
  } catch {
    // Storage can be full or unavailable (private mode); the content then lasts for the session only.
  }
}

/**
 * Holds the document, starting from `initialMarkdown` so the first client render matches the
 * prerendered HTML, then restoring the last saved document after mount. Nothing saved, or an
 * empty saved document, keeps `initialMarkdown`.
 */
export function usePersistedMarkdown(initialMarkdown: string) {
  const [markdown, setMarkdown] = useState(initialMarkdown);
  const [isRestored, setIsRestored] = useState(false);

  useEffect(() => {
    const stored = readStoredMarkdown();
    if (stored) setMarkdown(stored);
    setIsRestored(true);
  }, []);

  useEffect(() => {
    if (isRestored) storeMarkdown(markdown);
  }, [markdown, isRestored]);

  return [markdown, setMarkdown] as const;
}
