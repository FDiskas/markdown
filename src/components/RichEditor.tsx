import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent, type MouseEvent } from "react";
import { RichToolbar } from "@/components/RichToolbar";
import { clipboardHtmlToCleanHtml, plainTextToHtml } from "@/lib/clipboard";
import type { EditorCommand } from "@/lib/editor-commands";
import { htmlToMarkdown } from "@/lib/html-to-markdown";
import { markdownToHtml } from "@/lib/markdown-to-html";
import { syncScrollProps } from "@/lib/scroll-sync";
import { handleTabKey } from "@/lib/tab-key";

interface RichEditorProps {
  markdown: string;
  onMarkdownChange: (markdown: string) => void;
  isReadOnly: boolean;
}

/** Serializes the editor with live checkbox state turned into attributes, which the converter reads. */
function serializeEditor(editor: HTMLElement): string {
  const copy = editor.cloneNode(true) as HTMLElement;
  for (const checkbox of copy.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')) {
    checkbox.toggleAttribute("checked", checkbox.checked);
  }
  return copy.innerHTML;
}

function isCheckbox(target: EventTarget): boolean {
  return target instanceof HTMLInputElement && target.type === "checkbox";
}

export function RichEditor({ markdown, onMarkdownChange, isReadOnly }: RichEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const lastSyncedMarkdown = useRef(markdown);
  const [initialHtml] = useState(() => markdownToHtml(markdown));

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || markdown === lastSyncedMarkdown.current) return;
    editor.innerHTML = markdownToHtml(markdown);
    lastSyncedMarkdown.current = markdown;
  }, [markdown]);

  useEffect(() => {
    document.execCommand("defaultParagraphSeparator", false, "p");
  }, []);

  function emitMarkdown() {
    if (!editorRef.current) return;
    const converted = htmlToMarkdown(serializeEditor(editorRef.current));
    lastSyncedMarkdown.current = converted;
    onMarkdownChange(converted);
  }

  function applyCommand(command: EditorCommand) {
    editorRef.current?.focus();
    command();
    emitMarkdown();
  }

  function handlePaste(event: ClipboardEvent<HTMLDivElement>) {
    const html = event.clipboardData.getData("text/html");
    const text = event.clipboardData.getData("text/plain");
    if (!html && !text) return;

    event.preventDefault();
    document.execCommand("insertHTML", false, html ? clipboardHtmlToCleanHtml(html) : plainTextToHtml(text));
    emitMarkdown();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab" || !editorRef.current) return;
    if (!handleTabKey(event, editorRef.current)) return;

    event.preventDefault();
    emitMarkdown();
  }

  function handleClick(event: MouseEvent<HTMLDivElement>) {
    if (isCheckbox(event.target)) emitMarkdown();
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {!isReadOnly && <RichToolbar onCommand={applyCommand} />}
      <div
        ref={editorRef}
        className={`rich flex-1 overflow-auto p-4 outline-none ${isReadOnly ? "rich-readonly" : ""}`}
        contentEditable={!isReadOnly}
        suppressContentEditableWarning
        role={isReadOnly ? undefined : "textbox"}
        aria-multiline={isReadOnly ? undefined : true}
        aria-label={isReadOnly ? "Rich text preview" : "Rich text editor"}
        spellCheck
        {...syncScrollProps}
        onInput={emitMarkdown}
        onPaste={handlePaste}
        onKeyDown={handleKeyDown}
        onClick={handleClick}
        dangerouslySetInnerHTML={{ __html: initialHtml }}
      />
    </div>
  );
}
