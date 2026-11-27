import { useMemo, useRef, type ChangeEvent, type ClipboardEvent, type KeyboardEvent, type UIEvent } from "react";
import { MarkdownToolbar, type MarkdownToolbarCommand } from "@/components/MarkdownToolbar";
import { isRichClipboard } from "@/lib/clipboard";
import { highlightMarkdown } from "@/lib/highlight-markdown";
import { htmlToMarkdown } from "@/lib/html-to-markdown";
import { markdownCommands, type MarkdownCommand, type TextEdit } from "@/lib/markdown-commands";
import { syncScrollProps } from "@/lib/scroll-sync";

const TAB_INDENT = "  ";
/** Gives the highlight layer a last line, so it is never shorter than a textarea that ends in a line break. */
const TRAILING_LINE = "\n ";

const SHORTCUT_COMMANDS: Record<string, MarkdownCommand> = {
  b: markdownCommands.bold,
  i: markdownCommands.italic,
  k: markdownCommands.link,
};

interface MarkdownEditorProps {
  markdown: string;
  onMarkdownChange: (markdown: string) => void;
}

/** Applies the edit through the browser so the change stays on the textarea's undo stack. */
function applyEdit(textarea: HTMLTextAreaElement, edit: TextEdit): void {
  textarea.setSelectionRange(edit.replaceFrom, edit.replaceTo);
  document.execCommand(edit.text === "" ? "delete" : "insertText", false, edit.text);
  textarea.setSelectionRange(edit.selectFrom, edit.selectTo);
}

export function MarkdownEditor({ markdown, onMarkdownChange }: MarkdownEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLPreElement>(null);
  const highlightedHtml = useMemo(() => highlightMarkdown(markdown) + TRAILING_LINE, [markdown]);

  function handleChange(event: ChangeEvent<HTMLTextAreaElement>) {
    onMarkdownChange(event.target.value);
  }

  function handleScroll(event: UIEvent<HTMLTextAreaElement>) {
    if (!highlightRef.current) return;
    highlightRef.current.scrollTop = event.currentTarget.scrollTop;
    highlightRef.current.scrollLeft = event.currentTarget.scrollLeft;
  }

  function applyCommand(command: MarkdownToolbarCommand) {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.focus();
    if (typeof command === "string") {
      document.execCommand(command);
      return;
    }
    const { value, selectionStart, selectionEnd } = textarea;
    applyEdit(textarea, command({ value, selectionStart, selectionEnd }));
  }

  function handlePaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const { clipboardData } = event;
    const html = clipboardData.getData("text/html");
    if (!isRichClipboard(clipboardData.types, html)) return;

    event.preventDefault();
    document.execCommand("insertText", false, htmlToMarkdown(html));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    const isShortcut = (event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey;
    const shortcutCommand = isShortcut ? SHORTCUT_COMMANDS[event.key.toLowerCase()] : undefined;
    if (shortcutCommand) {
      event.preventDefault();
      applyCommand(shortcutCommand);
      return;
    }

    if (event.key !== "Tab" || event.shiftKey) return;

    event.preventDefault();
    document.execCommand("insertText", false, TAB_INDENT);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <MarkdownToolbar onCommand={applyCommand} />
      <div className="relative min-h-0 flex-1">
        <pre ref={highlightRef} aria-hidden className="md-layer md-highlight" dangerouslySetInnerHTML={{ __html: highlightedHtml }} />
        <textarea
          ref={textareaRef}
          className="md-layer md-input resize-none bg-transparent outline-none"
          value={markdown}
          onChange={handleChange}
          onPaste={handlePaste}
          onKeyDown={handleKeyDown}
          onScroll={handleScroll}
          spellCheck={false}
          {...syncScrollProps}
          aria-label="Markdown editor"
          placeholder="Type or paste Markdown here…"
        />
      </div>
    </div>
  );
}
