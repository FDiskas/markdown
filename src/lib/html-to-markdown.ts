import TurndownService from "turndown";
import { normalizeHtml } from "./normalize-html";

const KEPT_AS_HTML = ["u", "ins", "sub", "sup", "mark", "kbd", "abbr", "small", "dl"] as const;
const STRIKETHROUGH_NODE_NAMES = new Set(["DEL", "S", "STRIKE"]);
const LIST_INDENT_FOR_BULLET = 2;
const FOOTNOTE_REFERENCE_HREF_PREFIX = "#footnote-";
const FOOTNOTE_BACKREF_HREF_PREFIX = "#footnote-ref-";

type Alignment = "left" | "center" | "right" | null;

const service = new TurndownService({
  headingStyle: "atx",
  codeBlockStyle: "fenced",
  bulletListMarker: "-",
  emDelimiter: "*",
  strongDelimiter: "**",
  hr: "---",
  br: "\\",
});

function isCheckbox(node: Element | null): node is HTMLInputElement {
  return node?.nodeName === "INPUT" && node.getAttribute("type") === "checkbox";
}

function findTaskCheckbox(listItem: HTMLElement): HTMLInputElement | null {
  const first = listItem.firstElementChild;
  if (isCheckbox(first)) return first;
  const nested = first?.tagName === "P" ? first.firstElementChild : null;
  return isCheckbox(nested) ? nested : null;
}

function isFootnoteReference(node: HTMLElement): boolean {
  return node.nodeName === "SUP" && node.querySelector("a[data-footnote-ref]") !== null;
}

function labelFromHref(href: string | null, prefix: string): string {
  return (href ?? "").replace(prefix, "");
}

function cellAlignment(cell: HTMLElement): Alignment {
  const value = cell.getAttribute("align") ?? cell.style.textAlign;
  return value === "left" || value === "center" || value === "right" ? value : null;
}

function alignmentDivider(alignment: Alignment): string {
  if (alignment === "left") return ":---";
  if (alignment === "center") return ":---:";
  if (alignment === "right") return "---:";
  return "---";
}

function cellMarkdown(cell: HTMLElement): string {
  return service
    .turndown(cell.innerHTML)
    .trim()
    .replace(/\n+/g, "<br>")
    .replace(/\|/g, "\\|");
}

function rowsOfTable(table: HTMLElement): HTMLTableRowElement[] {
  return Array.from(table.querySelectorAll("tr")).filter(row => row.closest("table") === table);
}

function cellsOfRow(row: HTMLTableRowElement): HTMLElement[] {
  return Array.from(row.children).filter((child): child is HTMLElement => child.matches("td, th"));
}

function formatTableRow(cells: string[]): string {
  return `| ${cells.join(" | ")} |`;
}

function tableToMarkdown(table: HTMLElement): string {
  const rows = rowsOfTable(table).map(cellsOfRow);
  const columnCount = Math.max(0, ...rows.map(cells => cells.length));
  if (columnCount === 0) return "";

  const pad = (cells: string[]) => [...cells, ...Array<string>(columnCount - cells.length).fill("")];
  const [header = [], ...body] = rows;
  const dividers = Array.from({ length: columnCount }, (_, index) => alignmentDivider(header[index] ? cellAlignment(header[index]) : null));

  const lines = [
    formatTableRow(pad(header.map(cellMarkdown))),
    formatTableRow(dividers),
    ...body.map(cells => formatTableRow(pad(cells.map(cellMarkdown)))),
  ];
  return `\n\n${lines.join("\n")}\n\n`;
}

function listItemPrefix(listItem: HTMLElement, bulletMarker: string): string {
  const list = listItem.parentElement;
  const checkbox = findTaskCheckbox(listItem);
  const taskBox = checkbox ? `[${checkbox.hasAttribute("checked") ? "x" : " "}] ` : "";
  if (list?.nodeName !== "OL") return `${bulletMarker} ${taskBox}`;

  const start = Number(list.getAttribute("start") ?? 1);
  return `${start + Array.from(list.children).indexOf(listItem)}. ${taskBox}`;
}

service.keep([...KEPT_AS_HTML]);

service.addRule("strikethrough", {
  filter: node => STRIKETHROUGH_NODE_NAMES.has(node.nodeName),
  replacement: content => `~~${content}~~`,
});

service.addRule("taskCheckbox", {
  filter: node => isCheckbox(node),
  replacement: () => "",
});

service.addRule("listItem", {
  filter: "li",
  replacement(content, node, options) {
    const listItem = node as HTMLElement;
    const prefix = listItemPrefix(listItem, options.bulletListMarker ?? "-");
    const indent = " ".repeat(prefix.startsWith(options.bulletListMarker ?? "-") ? LIST_INDENT_FOR_BULLET : prefix.indexOf(".") + 2);
    const body = content.replace(/^\s+/, "").replace(/\n+$/, "").replace(/\n/g, `\n${indent}`);
    return `${prefix}${body}${listItem.nextElementSibling ? "\n" : ""}`;
  },
});

service.addRule("table", {
  filter: "table",
  replacement: (_content, node) => tableToMarkdown(node as HTMLElement),
});

service.addRule("preformattedWithoutCode", {
  filter: node => node.nodeName === "PRE" && !node.querySelector("code"),
  replacement: (_content, node) => `\n\n\`\`\`\n${(node.textContent ?? "").replace(/\n$/, "")}\n\`\`\`\n\n`,
});

service.addRule("autolink", {
  filter: node => node.nodeName === "A" && node.getAttribute("href") !== null && node.getAttribute("href") === node.textContent,
  replacement: (_content, node) => `<${node.getAttribute("href")}>`,
});

service.addRule("details", {
  filter: "details",
  replacement: content => `\n\n<details>\n${content.trim()}\n\n</details>\n\n`,
});

service.addRule("summary", {
  filter: "summary",
  replacement: content => `<summary>${content.trim()}</summary>\n\n`,
});

service.addRule("footnoteReference", {
  filter: node => isFootnoteReference(node as HTMLElement),
  replacement: (_content, node) => {
    const link = (node as HTMLElement).querySelector("a");
    return `[^${labelFromHref(link?.getAttribute("href") ?? null, FOOTNOTE_REFERENCE_HREF_PREFIX)}]`;
  },
});

service.addRule("footnoteSection", {
  filter: node => node.nodeName === "SECTION" && node.hasAttribute("data-footnotes"),
  replacement: (_content, node) => {
    const definitions = Array.from((node as HTMLElement).querySelectorAll("li")).map(item => {
      const backref = item.querySelector("a[data-footnote-backref]");
      const label = labelFromHref(backref?.getAttribute("href") ?? null, FOOTNOTE_BACKREF_HREF_PREFIX);
      backref?.remove();
      return `[^${label}]: ${service.turndown(item.innerHTML).trim().replace(/\n/g, "\n    ")}`;
    });
    return `\n\n${definitions.join("\n")}\n\n`;
  },
});

/** Converts rich HTML (including pasted HTML from Google Docs or Word) to Markdown. */
export function htmlToMarkdown(html: string): string {
  return service.turndown(normalizeHtml(html)).trim();
}
