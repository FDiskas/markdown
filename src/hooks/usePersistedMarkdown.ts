import { useCallback, useEffect, useState } from "react";
import { readSharedMarkdown, readSharePayload } from "@/lib/share-link";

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

/** Drops the share fragment once it no longer describes the document. */
function clearShareFragment(): void {
  if (readSharePayload(location.hash) !== null) history.replaceState(null, "", location.pathname + location.search);
}

/**
 * Holds the document, starting from `initialMarkdown` so the first client render matches the
 * prerendered HTML, then loading, after mount, a document shared through the URL fragment or else the
 * last saved one. Nothing saved, or an empty saved document, keeps `initialMarkdown`.
 *
 * A shared document is not saved until it is edited, so opening a link never overwrites the
 * reader's own document.
 */
export function usePersistedMarkdown(initialMarkdown: string) {
  const [markdown, setMarkdownState] = useState(initialMarkdown);
  const [isRestored, setIsRestored] = useState(false);
  const [isUnsavedShare, setIsUnsavedShare] = useState(false);

  useEffect(() => {
    let isCurrent = true;

    async function loadShared(): Promise<boolean> {
      const shared = await readSharedMarkdown(location.hash);
      if (!isCurrent || shared === null) return false;
      setMarkdownState(shared);
      setIsUnsavedShare(true);
      return true;
    }

    async function restore() {
      if (!(await loadShared())) {
        const stored = readStoredMarkdown();
        if (isCurrent && stored) setMarkdownState(stored);
      }
      if (isCurrent) setIsRestored(true);
    }

    // Pasting a share link into a tab that already shows the app only changes the fragment.
    const handleHashChange = () => void loadShared();
    void restore();
    window.addEventListener("hashchange", handleHashChange);
    return () => {
      isCurrent = false;
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, []);

  useEffect(() => {
    if (isRestored && !isUnsavedShare) storeMarkdown(markdown);
  }, [markdown, isRestored, isUnsavedShare]);

  const setMarkdown = useCallback((next: string) => {
    clearShareFragment();
    setIsUnsavedShare(false);
    setMarkdownState(next);
  }, []);

  return [markdown, setMarkdown] as const;
}
