import type { ChangeEvent, ClipboardEvent, KeyboardEvent } from "react";
import { isRichClipboard } from "@/lib/clipboard";
import { htmlToMarkdown } from "@/lib/html-to-markdown";
import { syncScrollProps } from "@/lib/scroll-sync";

const TAB_INDENT = "  ";

interface MarkdownEditorProps {
  markdown: string;
  onMarkdownChange: (markdown: string) => void;
}

export function MarkdownEditor({ markdown, onMarkdownChange }: MarkdownEditorProps) {
  function handleChange(event: ChangeEvent<HTMLTextAreaElement>) {
    onMarkdownChange(event.target.value);
  }

  function handlePaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const { clipboardData } = event;
    const html = clipboardData.getData("text/html");
    if (!isRichClipboard(clipboardData.types, html)) return;

    event.preventDefault();
    document.execCommand("insertText", false, htmlToMarkdown(html));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Tab" || event.shiftKey) return;

    event.preventDefault();
    document.execCommand("insertText", false, TAB_INDENT);
  }

  return (
    <textarea
      className="min-h-0 flex-1 resize-none bg-transparent p-4 font-mono text-sm leading-relaxed outline-none"
      value={markdown}
      onChange={handleChange}
      onPaste={handlePaste}
      onKeyDown={handleKeyDown}
      spellCheck={false}
      {...syncScrollProps}
      aria-label="Markdown editor"
      placeholder="Type or paste Markdown here…"
    />
  );
}
