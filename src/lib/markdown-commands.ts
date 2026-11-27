const WORD_CHARACTER = /[\p{L}\p{N}_]/u;
const URL_PATTERN = /^https?:\/\/\S+$/;
const BLOCK_PREFIX = /^(?:#{1,6} |> |[-*+] \[[ xX]\] |[-*+] |\d+[.)] )/;
const TASK_PREFIX = /^[-*+] \[[ xX]\] /;
const BULLET_PREFIX = /^[-*+] (?!\[[ xX]\] )/;
const NUMBERED_PREFIX = /^\d+[.)] /;
const QUOTE_PREFIX = /^> /;
const FOOTNOTE_LABEL = /\[\^([^\]\s]+)\]/g;
const FOOTNOTE_DEFINITION_LINE = /^\[\^[^\]\s]+\]:/;
const DEFAULT_TABLE_SIZE = { columns: 3, rows: 2 } as const;

export interface TextState {
  value: string;
  selectionStart: number;
  selectionEnd: number;
}

/** Replaces `replaceFrom..replaceTo` with `text`, then selects `selectFrom..selectTo` of the new value. */
export interface TextEdit {
  replaceFrom: number;
  replaceTo: number;
  text: string;
  selectFrom: number;
  selectTo: number;
}

export type MarkdownCommand = (state: TextState) => TextEdit;

interface Range {
  from: number;
  to: number;
}

interface LinePrefix {
  pattern: RegExp;
  build: (lineIndex: number) => string;
}

interface BlockContent {
  text: string;
  selectFrom: number;
  selectTo: number;
}

function edit(replace: Range, text: string, selection: Range): TextEdit {
  return { replaceFrom: replace.from, replaceTo: replace.to, text, selectFrom: selection.from, selectTo: selection.to };
}

/** The selection, or the word around the caret when nothing is selected. */
function selectionOrWord({ value, selectionStart, selectionEnd }: TextState): Range {
  if (selectionStart !== selectionEnd) return { from: selectionStart, to: selectionEnd };

  let from = selectionStart;
  let to = selectionEnd;
  while (from > 0 && WORD_CHARACTER.test(value[from - 1] ?? "")) from -= 1;
  while (to < value.length && WORD_CHARACTER.test(value[to] ?? "")) to += 1;
  return { from, to };
}

function isWrappedBy(value: string, range: Range, open: string, close: string): boolean {
  const hasOpen = range.from >= open.length && value.startsWith(open, range.from - open.length);
  const hasClose = value.startsWith(close, range.to);
  const continuesRun =
    open.length === 1 && (value[range.from - open.length - 1] === open || value[range.to + close.length] === close);
  return hasOpen && hasClose && !continuesRun;
}

function wrapInline(open: string, close: string = open): MarkdownCommand {
  return state => {
    const range = selectionOrWord(state);
    const inner = state.value.slice(range.from, range.to);

    if (isWrappedBy(state.value, range, open, close)) {
      const outerFrom = range.from - open.length;
      return edit({ from: outerFrom, to: range.to + close.length }, inner, { from: outerFrom, to: outerFrom + inner.length });
    }
    const innerFrom = range.from + open.length;
    return edit(range, `${open}${inner}${close}`, { from: innerFrom, to: innerFrom + inner.length });
  };
}

function lineRange({ value, selectionStart, selectionEnd }: TextState): Range {
  const from = selectionStart === 0 ? 0 : value.lastIndexOf("\n", selectionStart - 1) + 1;
  const endsAtLineStart = selectionEnd > selectionStart && value[selectionEnd - 1] === "\n";
  const lastSelected = endsAtLineStart ? selectionEnd - 1 : selectionEnd;
  const lineEnd = value.indexOf("\n", lastSelected);
  return { from, to: lineEnd === -1 ? value.length : lineEnd };
}

function splitIndent(line: string): { indent: string; content: string } {
  const indent = line.match(/^\s*/)?.[0] ?? "";
  return { indent, content: line.slice(indent.length) };
}

/** Adds the prefix to every selected line, or removes it when every line already has it. */
function toggleLinePrefix(prefix: LinePrefix): MarkdownCommand {
  return state => {
    const range = lineRange(state);
    const lines = state.value.slice(range.from, range.to).split("\n");
    const hasContent = lines.some(line => line.trim() !== "");
    const isTarget = (line: string) => !hasContent || line.trim() !== "";
    const isApplied = lines.filter(isTarget).every(line => prefix.pattern.test(splitIndent(line).content));

    let targetIndex = 0;
    const formatted = lines.map(line => {
      if (!isTarget(line)) return line;
      const { indent, content } = splitIndent(line);
      if (isApplied) return `${indent}${content.replace(prefix.pattern, "")}`;
      const built = prefix.build(targetIndex);
      targetIndex += 1;
      return `${indent}${built}${content.replace(BLOCK_PREFIX, "")}`;
    });

    const text = formatted.join("\n");
    return edit(range, text, { from: range.from, to: range.from + text.length });
  };
}

function blankLinesAround(before: string, after: string): { leading: string; trailing: string } {
  const leading = before === "" || before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
  const trailing = after.startsWith("\n\n") ? "" : after === "" || after.startsWith("\n") ? "\n" : "\n\n";
  return { leading, trailing };
}

/** Inserts a block that is separated from its neighbours by blank lines. */
function insertBlock(build: (selected: string) => BlockContent): MarkdownCommand {
  return ({ value, selectionStart, selectionEnd }) => {
    const { text, selectFrom, selectTo } = build(value.slice(selectionStart, selectionEnd));
    const { leading, trailing } = blankLinesAround(value.slice(0, selectionStart), value.slice(selectionEnd));
    const textStart = selectionStart + leading.length;
    return edit({ from: selectionStart, to: selectionEnd }, `${leading}${text}${trailing}`, {
      from: textStart + selectFrom,
      to: textStart + selectTo,
    });
  };
}

function atSelectionEnd(command: MarkdownCommand): MarkdownCommand {
  return state => command({ ...state, selectionStart: state.selectionEnd });
}

function heading(level: number): MarkdownCommand {
  return toggleLinePrefix({ pattern: new RegExp(`^#{${level}} `), build: () => `${"#".repeat(level)} ` });
}

function linkLike(marker: "" | "!", placeholder: string): MarkdownCommand {
  return state => {
    const range = selectionOrWord(state);
    const selected = state.value.slice(range.from, range.to);
    const isUrl = URL_PATTERN.test(selected);
    const label = isUrl || selected === "" ? placeholder : selected;
    const target = isUrl ? selected : "url";
    const text = `${marker}[${label}](${target})`;

    const labelFrom = range.from + marker.length + 1;
    const targetFrom = range.from + text.length - 1 - target.length;
    const selection = isUrl ? { from: labelFrom, to: labelFrom + label.length } : { from: targetFrom, to: targetFrom + target.length };
    return edit(range, text, selection);
  };
}

function fencedCodeBlock(selected: string): BlockContent {
  const code = selected || "code";
  const fence = "```";
  return { text: `${fence}\n${code}\n${fence}`, selectFrom: fence.length + 1, selectTo: fence.length + 1 + code.length };
}

function tableBlock(): BlockContent {
  const { columns, rows } = DEFAULT_TABLE_SIZE;
  const row = (cell: (column: number) => string) => `| ${Array.from({ length: columns }, (_, column) => cell(column)).join(" | ")} |`;
  const lines = [
    row(column => `Header ${column + 1}`),
    row(() => "---"),
    ...Array.from({ length: rows }, () => row(() => "Cell")),
  ];
  const text = lines.join("\n");
  return { text, selectFrom: text.length, selectTo: text.length };
}

function nextFootnoteLabel(markdown: string): string {
  const used = new Set(Array.from(markdown.matchAll(FOOTNOTE_LABEL), match => match[1]));
  let label = 1;
  while (used.has(String(label))) label += 1;
  return String(label);
}

/** Puts a reference after the selection, adds its definition at the end, and moves the caret there. */
const footnote: MarkdownCommand = ({ value, selectionEnd }) => {
  const label = nextFootnoteLabel(value);
  const body = value.trimEnd();
  const referenceAt = Math.min(selectionEnd, body.length);
  const lastLine = body.slice(body.lastIndexOf("\n") + 1);
  const separator = FOOTNOTE_DEFINITION_LINE.test(lastLine) ? "\n" : "\n\n";

  const text = `[^${label}]${body.slice(referenceAt)}${separator}[^${label}]: `;
  const caret = referenceAt + text.length;
  return edit({ from: referenceAt, to: value.length }, text, { from: caret, to: caret });
};

export const markdownCommands = {
  bold: wrapInline("**"),
  italic: wrapInline("*"),
  strikethrough: wrapInline("~~"),
  underline: wrapInline("<u>", "</u>"),
  highlight: wrapInline("<mark>", "</mark>"),
  subscript: wrapInline("<sub>", "</sub>"),
  superscript: wrapInline("<sup>", "</sup>"),
  inlineCode: wrapInline("`"),
  codeBlock: insertBlock(fencedCodeBlock),
  heading1: heading(1),
  heading2: heading(2),
  heading3: heading(3),
  quote: toggleLinePrefix({ pattern: QUOTE_PREFIX, build: () => "> " }),
  bulletList: toggleLinePrefix({ pattern: BULLET_PREFIX, build: () => "- " }),
  numberedList: toggleLinePrefix({ pattern: NUMBERED_PREFIX, build: lineIndex => `${lineIndex + 1}. ` }),
  taskList: toggleLinePrefix({ pattern: TASK_PREFIX, build: () => "- [ ] " }),
  horizontalRule: atSelectionEnd(insertBlock(() => ({ text: "---", selectFrom: 3, selectTo: 3 }))),
  table: atSelectionEnd(insertBlock(tableBlock)),
  link: linkLike("", "link text"),
  image: linkLike("!", "alt text"),
  footnote,
} satisfies Record<string, MarkdownCommand>;
