const DEFAULT_TABLE_SIZE = { columns: 3, rows: 2 } as const;

export type EditorCommand = () => void;

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function selectedText(): string {
  return window.getSelection()?.toString() ?? "";
}

function insertHtml(html: string): void {
  document.execCommand("insertHTML", false, html);
}

function toggleBlock(tag: string): void {
  const isActive = document.queryCommandValue("formatBlock").toLowerCase() === tag;
  document.execCommand("formatBlock", false, isActive ? "p" : tag);
}

function tableHtml({ columns, rows }: typeof DEFAULT_TABLE_SIZE): string {
  const cells = (tag: "th" | "td", label: string) =>
    Array.from({ length: columns }, (_, column) => `<${tag}>${label} ${column + 1}</${tag}>`).join("");
  const bodyRows = Array.from({ length: rows }, () => `<tr>${cells("td", "Cell")}</tr>`).join("");
  return `<table><thead><tr>${cells("th", "Header")}</tr></thead><tbody>${bodyRows}</tbody></table><p><br></p>`;
}

export const editorCommands = {
  bold: () => document.execCommand("bold"),
  italic: () => document.execCommand("italic"),
  strikethrough: () => document.execCommand("strikeThrough"),
  underline: () => document.execCommand("underline"),
  subscript: () => document.execCommand("subscript"),
  superscript: () => document.execCommand("superscript"),
  highlight: () => insertHtml(`<mark>${escapeHtml(selectedText() || "highlight")}</mark>`),
  inlineCode: () => insertHtml(`<code>${escapeHtml(selectedText() || "code")}</code>`),
  codeBlock: () => insertHtml(`<pre><code>${escapeHtml(selectedText() || "code")}</code></pre><p><br></p>`),
  heading1: () => toggleBlock("h1"),
  heading2: () => toggleBlock("h2"),
  heading3: () => toggleBlock("h3"),
  quote: () => toggleBlock("blockquote"),
  bulletList: () => document.execCommand("insertUnorderedList"),
  numberedList: () => document.execCommand("insertOrderedList"),
  taskList: () => insertHtml('<ul><li><input type="checkbox"> task</li></ul>'),
  horizontalRule: () => document.execCommand("insertHorizontalRule"),
  table: () => insertHtml(tableHtml(DEFAULT_TABLE_SIZE)),
  link: () => {
    const url = window.prompt("Link URL");
    if (url) document.execCommand("createLink", false, url);
  },
  image: () => {
    const url = window.prompt("Image URL");
    if (url) insertHtml(`<img src="${escapeHtml(url)}" alt="">`);
  },
  undo: () => document.execCommand("undo"),
  redo: () => document.execCommand("redo"),
  clearFormatting: () => document.execCommand("removeFormat"),
} satisfies Record<string, EditorCommand>;
