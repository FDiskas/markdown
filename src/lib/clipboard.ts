import { markdownToHtml, sanitizeHtml } from "./markdown-to-html";
import { normalizeHtml } from "./normalize-html";

const STRUCTURAL_HTML_TAGS = /<(h[1-6]|strong|b|em|i|ul|ol|li|table|a|blockquote|img|s|del|sup|sub)[\s>]/i;
const CODE_EDITOR_CLIPBOARD_TYPE = "vscode-editor-data";
const SINGLE_PARAGRAPH = /^<p>((?:(?!<p>)[\s\S])*)<\/p>\s*$/;

/** Code editors put syntax-highlighted HTML on the clipboard, which must not be mistaken for rich text. */
export function isRichClipboard(types: readonly string[], html: string): boolean {
  return !types.includes(CODE_EDITOR_CLIPBOARD_TYPE) && STRUCTURAL_HTML_TAGS.test(html);
}

/** Cleans clipboard HTML from Google Docs, Word or the web into safe, semantic HTML. */
export function clipboardHtmlToCleanHtml(html: string): string {
  return sanitizeHtml(normalizeHtml(html).innerHTML);
}

/** Renders pasted plain text as Markdown, keeping a single line inline. */
export function plainTextToHtml(text: string): string {
  const html = markdownToHtml(text);
  return SINGLE_PARAGRAPH.exec(html)?.[1] ?? html;
}

async function writeToClipboard(items: Record<string, string>): Promise<void> {
  const entries = Object.entries(items).map(([type, value]) => [type, new Blob([value], { type })] as const);
  await navigator.clipboard.write([new ClipboardItem(Object.fromEntries(entries))]);
}

export function copyText(text: string): Promise<void> {
  return navigator.clipboard.writeText(text);
}

export function copyRichText(html: string, plainText: string): Promise<void> {
  return writeToClipboard({ "text/html": html, "text/plain": plainText });
}
