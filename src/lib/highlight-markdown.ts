import { escapeHtml } from "./escape-html";

const FENCE_OPENING = /^(\s*)(`{3,}|~{3,})/;
const HEADING = /^(#{1,6})( +)(.*)$/;
const HORIZONTAL_RULE = /^ {0,3}([-*_])( *\1){2,} *$/;
const BLOCKQUOTE = /^(\s*(?:> ?)+)(.*)$/;
const LIST_ITEM = /^(\s*)([-*+]|\d+[.)])( +)(\[[ xX]\] )?(.*)$/;
const TABLE_ROW = /^\s*\|.*\|\s*$/;
const TABLE_DIVIDER = /^[\s:|-]+$/;
const TABLE_PIPE = /((?<!\\)\|)/;
const FOOTNOTE_DEFINITION = /^(\[\^[^\]\s]+\]:)(.*)$/;

const INLINE_SYNTAX = new RegExp(
  [
    "(?<codeFence>`+)(?<code>.*?[^`])\\k<codeFence>(?!`)",
    "\\*\\*(?<bold>(?=\\S).*?\\S)\\*\\*",
    "__(?<boldUnderscore>(?=\\S).*?\\S)__",
    "\\*(?<italic>(?=\\S).*?\\S)\\*",
    "~~(?<strike>(?=\\S).*?\\S)~~",
    "(?<imageMark>!?)\\[(?<label>[^\\]]*)\\]\\((?<target>[^)\\s]*(?:\\s+\"[^\"]*\")?)\\)",
    "<(?<autolink>https?://[^>\\s]+)>",
    "(?<htmlTag></?[a-zA-Z][^>]*>)",
    "(?<footnote>\\[\\^[^\\]\\s]+\\])",
  ].join("|"),
  "g",
);

function span(className: string, html: string): string {
  return `<span class="${className}">${html}</span>`;
}

function marker(text: string): string {
  return span("md-marker", escapeHtml(text));
}

function wrapped(className: string, open: string, inner: string, close: string): string {
  return span(className, `${marker(open)}${inner}${marker(close)}`);
}

function renderInlineMatch(groups: Record<string, string | undefined>): string {
  const { code, codeFence, bold, boldUnderscore, italic, strike, label, imageMark, target, autolink, htmlTag, footnote } = groups;

  if (code !== undefined && codeFence !== undefined) return wrapped("md-code", codeFence, escapeHtml(code), codeFence);
  if (bold !== undefined) return wrapped("md-bold", "**", highlightInline(bold), "**");
  if (boldUnderscore !== undefined) return wrapped("md-bold", "__", highlightInline(boldUnderscore), "__");
  if (italic !== undefined) return wrapped("md-italic", "*", highlightInline(italic), "*");
  if (strike !== undefined) return wrapped("md-strike", "~~", highlightInline(strike), "~~");
  if (label !== undefined && target !== undefined) {
    const text = span("md-link-text", highlightInline(label));
    return `${marker(`${imageMark ?? ""}[`)}${text}${marker("](")}${span("md-link-target", escapeHtml(target))}${marker(")")}`;
  }
  if (autolink !== undefined) return `${marker("<")}${span("md-link-target", escapeHtml(autolink))}${marker(">")}`;
  if (htmlTag !== undefined) return span("md-html", escapeHtml(htmlTag));
  return span("md-footnote", escapeHtml(footnote ?? ""));
}

function highlightInline(text: string): string {
  let html = "";
  let cursor = 0;
  for (const match of text.matchAll(INLINE_SYNTAX)) {
    html += escapeHtml(text.slice(cursor, match.index));
    html += renderInlineMatch(match.groups ?? {});
    cursor = match.index + match[0].length;
  }
  return html + escapeHtml(text.slice(cursor));
}

function highlightTableRow(line: string): string {
  const isDivider = TABLE_DIVIDER.test(line) && line.includes("-");
  if (isDivider) return marker(line);
  return line
    .split(TABLE_PIPE)
    .map(part => (part === "|" ? marker(part) : highlightInline(part)))
    .join("");
}

function highlightLine(line: string): string {
  const heading = HEADING.exec(line);
  if (heading) return span("md-heading", `${marker(heading[1] ?? "")}${heading[2]}${highlightInline(heading[3] ?? "")}`);

  if (HORIZONTAL_RULE.test(line)) return marker(line);

  const quote = BLOCKQUOTE.exec(line);
  if (quote) return `${marker(quote[1] ?? "")}${span("md-quote", highlightInline(quote[2] ?? ""))}`;

  const item = LIST_ITEM.exec(line);
  if (item) {
    const [, indent, bullet, gap, task, content] = item;
    const taskHtml = task ? span("md-task", escapeHtml(task)) : "";
    return `${indent}${span("md-list", escapeHtml(bullet ?? ""))}${gap}${taskHtml}${highlightInline(content ?? "")}`;
  }

  if (TABLE_ROW.test(line)) return highlightTableRow(line);

  const footnote = FOOTNOTE_DEFINITION.exec(line);
  if (footnote) return `${span("md-footnote", escapeHtml(footnote[1] ?? ""))}${highlightInline(footnote[2] ?? "")}`;

  return highlightInline(line);
}

function closesFence(line: string, openingFence: string): boolean {
  const trimmed = line.trim();
  return trimmed.startsWith(openingFence) && trimmed === openingFence.charAt(0).repeat(trimmed.length);
}

/**
 * Turns Markdown into HTML that colours its syntax. The text is never changed, only wrapped in spans,
 * so the result lines up character by character with the source it was made from.
 */
export function highlightMarkdown(markdown: string): string {
  let openingFence: string | null = null;

  return markdown
    .split("\n")
    .map(line => {
      if (openingFence !== null) {
        const isClosing = closesFence(line, openingFence);
        if (isClosing) openingFence = null;
        return span(isClosing ? "md-marker" : "md-code-block", escapeHtml(line));
      }
      const fence = FENCE_OPENING.exec(line);
      if (fence) {
        openingFence = fence[2] ?? null;
        return span("md-marker", escapeHtml(line));
      }
      return highlightLine(line);
    })
    .join("\n");
}
