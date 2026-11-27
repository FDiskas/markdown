import { closestToSelection } from "./selection";

const REFERENCE_SELECTOR = "a[data-footnote-ref]";
const SECTION_SELECTOR = "section[data-footnotes]";
const EDITABLE_SELECTOR = '[contenteditable="true"]';
const REFERENCE_HREF_PREFIX = "#footnote-";
const DEFINITION_ID_PREFIX = "footnote-";

function labelOfReference(reference: Element): string {
  return (reference.getAttribute("href") ?? "").replace(REFERENCE_HREF_PREFIX, "");
}

function referencesIn(editor: HTMLElement): HTMLElement[] {
  return Array.from(editor.querySelectorAll<HTMLElement>(REFERENCE_SELECTOR));
}

/** The smallest whole number that no footnote reference or definition in the editor uses yet. */
export function nextFootnoteLabel(editor: HTMLElement): string {
  const used = new Set<string>(referencesIn(editor).map(labelOfReference));
  for (const definition of editor.querySelectorAll(`${SECTION_SELECTOR} li`)) {
    used.add(definition.id.replace(DEFINITION_ID_PREFIX, ""));
  }

  let label = 1;
  while (used.has(String(label))) label += 1;
  return String(label);
}

function referenceHtml(label: string): string {
  return `<sup><a id="footnote-ref-${label}" href="#footnote-${label}" data-footnote-ref="" aria-describedby="footnote-label">${label}</a></sup>`;
}

function definitionList(editor: HTMLElement): HTMLOListElement {
  const existing = editor.querySelector<HTMLOListElement>(`${SECTION_SELECTOR} > ol`);
  if (existing) return existing;

  const section = document.createElement("section");
  section.className = "footnotes";
  section.setAttribute("data-footnotes", "");
  section.innerHTML = '<h2 id="footnote-label" class="sr-only">Footnotes</h2><ol></ol>';
  editor.append(section);
  return section.querySelector("ol") as HTMLOListElement;
}

function createDefinition(label: string): HTMLLIElement {
  const definition = document.createElement("li");
  definition.id = `${DEFINITION_ID_PREFIX}${label}`;
  definition.innerHTML = `<p><a href="#footnote-ref-${label}" data-footnote-backref="" aria-label="Back to reference ${label}">↩</a></p>`;
  return definition;
}

/** Numbers the references in reading order and lists the definitions in the same order, like the converter does. */
function arrangeFootnotes(editor: HTMLElement, list: HTMLOListElement): void {
  const references = referencesIn(editor);
  references.forEach((reference, index) => {
    reference.textContent = String(index + 1);
  });

  const rank = (definition: Element) => {
    const index = references.findIndex(reference => `${DEFINITION_ID_PREFIX}${labelOfReference(reference)}` === definition.id);
    return index === -1 ? references.length : index;
  };
  const current = Array.from(list.children);
  const sorted = [...current].sort((a, b) => rank(a) - rank(b));
  if (sorted.some((definition, index) => definition !== current[index])) list.append(...sorted);
}

/** Adds an empty definition for the label and returns the paragraph where its text is typed. */
export function addFootnoteDefinition(editor: HTMLElement, label: string): HTMLElement {
  const list = definitionList(editor);
  const definition = createDefinition(label);
  list.append(definition);
  arrangeFootnotes(editor, list);
  return definition.querySelector("p") as HTMLElement;
}

function placeCaretAtStart(element: HTMLElement): void {
  const range = document.createRange();
  range.setStart(element, 0);
  range.collapse(true);
  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
  element.scrollIntoView?.({ block: "nearest" });
}

/** Inserts a numbered reference at the caret, adds its definition at the bottom, and moves the caret there. */
export function insertFootnote(): void {
  const editor = closestToSelection(EDITABLE_SELECTOR);
  if (!editor || closestToSelection(SECTION_SELECTOR)) return;

  const label = nextFootnoteLabel(editor);
  document.execCommand("insertHTML", false, referenceHtml(label));
  placeCaretAtStart(addFootnoteDefinition(editor, label));
}
