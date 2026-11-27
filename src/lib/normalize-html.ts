const BLOCK_TAGS = new Set(["P", "DIV", "LI", "TD", "TH", "BLOCKQUOTE", "H1", "H2", "H3", "H4", "H5", "H6"]);
const EMPHASIS_INSIDE_HEADING_SELECTOR = ["h1", "h2", "h3", "h4", "h5", "h6"]
  .flatMap(heading => [`${heading} strong`, `${heading} b`])
  .join(", ");
const BOLD_FONT_WEIGHT_THRESHOLD = 600;
const NORMAL_FONT_WEIGHT = new Set(["normal", "400"]);
const KEPT_ATTRIBUTES = new Set([
  "href",
  "src",
  "alt",
  "title",
  "start",
  "type",
  "checked",
  "align",
  "colspan",
  "rowspan",
  "open",
  "class",
]);
const KEPT_ATTRIBUTE_PREFIX = "data-footnote";
const LANGUAGE_CLASS = /^language-/;

type SemanticTag = "strong" | "em" | "del" | "u" | "sup" | "sub" | "code";

function isBoldWeight(fontWeight: string): boolean {
  return fontWeight === "bold" || fontWeight === "bolder" || Number(fontWeight) >= BOLD_FONT_WEIGHT_THRESHOLD;
}

function semanticTagsFromStyle(element: HTMLElement): SemanticTag[] {
  const { fontWeight, fontStyle, textDecoration, verticalAlign, fontFamily } = element.style;
  const decoration = textDecoration || element.style.getPropertyValue("text-decoration-line");
  const tags: SemanticTag[] = [];

  if (isBoldWeight(fontWeight)) tags.push("strong");
  if (fontStyle === "italic") tags.push("em");
  if (decoration.includes("line-through")) tags.push("del");
  if (decoration.includes("underline") && element.tagName !== "A") tags.push("u");
  if (verticalAlign === "super") tags.push("sup");
  if (verticalAlign === "sub") tags.push("sub");
  if (/monospace|consolas|courier/i.test(fontFamily) && !element.closest("pre")) tags.push("code");
  return tags;
}

function wrapChildren(element: HTMLElement, tagName: SemanticTag): void {
  const wrapper = element.ownerDocument.createElement(tagName);
  wrapper.append(...element.childNodes);
  element.append(wrapper);
}

function unwrap(element: Element): void {
  element.replaceWith(...element.childNodes);
}

function hasNormalFontWeight(element: HTMLElement): boolean {
  return NORMAL_FONT_WEIGHT.has(element.style.fontWeight);
}

function convertStyledSpansToSemanticTags(root: HTMLElement): void {
  for (const element of root.querySelectorAll<HTMLElement>("[style]")) {
    if (element.matches("b, strong") && hasNormalFontWeight(element)) {
      unwrap(element);
      continue;
    }
    for (const tag of semanticTagsFromStyle(element)) wrapChildren(element, tag);
  }
}

function removeEmphasisInsideHeadings(root: HTMLElement): void {
  for (const emphasis of root.querySelectorAll(EMPHASIS_INSIDE_HEADING_SELECTOR)) {
    unwrap(emphasis);
  }
}

function moveOrphanNestedListsIntoPreviousItem(root: HTMLElement): void {
  for (const nestedList of root.querySelectorAll("ul > ul, ul > ol, ol > ul, ol > ol")) {
    const previousItem = nestedList.previousElementSibling;
    if (previousItem?.tagName === "LI") previousItem.append(nestedList);
  }
}

function removePlaceholderLineBreaks(root: HTMLElement): void {
  for (const lineBreak of root.querySelectorAll("br")) {
    const parent = lineBreak.parentElement;
    const isTrailing = !lineBreak.nextSibling || lineBreak.nextSibling.textContent?.trim() === "";
    if (parent && BLOCK_TAGS.has(parent.tagName) && isTrailing) lineBreak.remove();
  }
}

function replaceNonBreakingSpaces(root: HTMLElement): void {
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.parentElement?.closest("pre")) continue;
    node.textContent = (node.textContent ?? "").replace(/ /g, " ");
  }
}

function stripPresentationAttributes(root: HTMLElement): void {
  for (const element of root.querySelectorAll("*")) {
    for (const attribute of [...element.attributes]) {
      const keep =
        attribute.name.startsWith(KEPT_ATTRIBUTE_PREFIX) ||
        (KEPT_ATTRIBUTES.has(attribute.name) && (attribute.name !== "class" || LANGUAGE_CLASS.test(attribute.value)));
      if (!keep) element.removeAttribute(attribute.name);
    }
  }
}

function removeNonContentNodes(root: HTMLElement): void {
  for (const node of root.querySelectorAll("style, script, meta, link, title, xml")) node.remove();
  for (const node of root.querySelectorAll("*")) {
    if (node.tagName.includes(":")) node.remove();
  }
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_COMMENT);
  const comments: Node[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) comments.push(node);
  for (const comment of comments) comment.parentNode?.removeChild(comment);
}

/**
 * Rewrites HTML produced by Google Docs, Word, Notion and browsers so that
 * formatting lives in semantic tags instead of inline styles.
 */
export function normalizeHtml(html: string): HTMLElement {
  const { body } = new DOMParser().parseFromString(html, "text/html");
  removeNonContentNodes(body);
  convertStyledSpansToSemanticTags(body);
  removeEmphasisInsideHeadings(body);
  moveOrphanNestedListsIntoPreviousItem(body);
  removePlaceholderLineBreaks(body);
  replaceNonBreakingSpaces(body);
  stripPresentationAttributes(body);
  return body;
}
