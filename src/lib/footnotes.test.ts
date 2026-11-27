import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { addFootnoteDefinition, insertFootnote, nextFootnoteLabel } from "./footnotes";
import { htmlToMarkdown } from "./html-to-markdown";
import { markdownToHtml } from "./markdown-to-html";

const originalExecCommand = document.execCommand;
let editor: HTMLElement;

function mountEditor(html: string): void {
  editor = document.createElement("div");
  editor.setAttribute("contenteditable", "true");
  editor.innerHTML = html;
  document.body.replaceChildren(editor);
}

function placeCaretAfter(text: string): void {
  const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const offset = (node.textContent ?? "").indexOf(text);
    if (offset === -1) continue;
    const range = document.createRange();
    range.setStart(node, offset + text.length);
    range.collapse(true);
    window.getSelection()?.removeAllRanges();
    window.getSelection()?.addRange(range);
    return;
  }
  throw new Error(`No text "${text}" in the editor`);
}

function stubInsertHtml(): void {
  document.execCommand = (_command, _showUi, html) => {
    const range = window.getSelection()?.getRangeAt(0);
    range?.insertNode(range.createContextualFragment(String(html)));
    return true;
  };
}

function mountEditorWithReferenceInsertedFirst(): void {
  mountEditor(markdownToHtml("a[^1] b[^2]\n\n[^1]: x\n\n[^2]: y"));
  const reference = '<sup><a id="footnote-ref-3" href="#footnote-3" data-footnote-ref="">3</a></sup>';
  editor.querySelector("p")?.insertAdjacentHTML("afterbegin", reference);
}

function referenceLabels(): string[] {
  return Array.from(editor.querySelectorAll("a[data-footnote-ref]"), reference => reference.textContent ?? "");
}

function definitionIds(): string[] {
  return Array.from(editor.querySelectorAll("section[data-footnotes] li"), definition => definition.id);
}

afterEach(() => {
  document.execCommand = originalExecCommand;
});

describe("nextFootnoteLabel", () => {
  test("starts at 1 in a document without footnotes", () => {
    mountEditor("<p>text</p>");
    expect(nextFootnoteLabel(editor)).toBe("1");
  });

  test("continues after the used numbers", () => {
    mountEditor(markdownToHtml("a[^1] b[^2]\n\n[^1]: x\n\n[^2]: y"));
    expect(nextFootnoteLabel(editor)).toBe("3");
  });

  test("fills a gap", () => {
    mountEditor(markdownToHtml("a[^2]\n\n[^2]: y"));
    expect(nextFootnoteLabel(editor)).toBe("1");
  });

  test("ignores named labels", () => {
    mountEditor(markdownToHtml("a[^note]\n\n[^note]: y"));
    expect(nextFootnoteLabel(editor)).toBe("1");
  });
});

describe("addFootnoteDefinition", () => {
  test("creates the footnotes section when there is none", () => {
    mountEditor("<p>text</p>");
    addFootnoteDefinition(editor, "1");
    expect(definitionIds()).toEqual(["footnote-1"]);
  });

  test("reuses the existing footnotes section", () => {
    mountEditor(markdownToHtml("a[^1]\n\n[^1]: x"));
    addFootnoteDefinition(editor, "2");
    expect(editor.querySelectorAll("section[data-footnotes]")).toHaveLength(1);
  });

  test("adds the new definition as the last one, even when its reference comes first", () => {
    mountEditorWithReferenceInsertedFirst();
    addFootnoteDefinition(editor, "3");
    expect(definitionIds()).toEqual(["footnote-1", "footnote-2", "footnote-3"]);
  });

  test("numbers each reference with the position of its definition", () => {
    mountEditorWithReferenceInsertedFirst();
    addFootnoteDefinition(editor, "3");
    expect(referenceLabels()).toEqual(["3", "1", "2"]);
  });

  test("returns the paragraph for the note text", () => {
    mountEditor("<p>text</p>");
    const paragraph = addFootnoteDefinition(editor, "1");
    expect(paragraph.closest("li")?.id).toBe("footnote-1");
  });
});

describe("insertFootnote", () => {
  beforeEach(() => {
    stubInsertHtml();
    mountEditor("<p>first second</p>");
    placeCaretAfter("first");
  });

  test("inserts a reference at the caret", () => {
    insertFootnote();
    expect(editor.querySelector("p")?.innerHTML).toStartWith('first<sup><a id="footnote-ref-1"');
  });

  test("adds a definition for the reference", () => {
    insertFootnote();
    expect(definitionIds()).toEqual(["footnote-1"]);
  });

  test("moves the caret into the new definition", () => {
    insertFootnote();
    const anchor = window.getSelection()?.anchorNode as Element;
    expect(anchor.closest("li")?.id).toBe("footnote-1");
  });

  test("does nothing while the caret is inside a footnote", () => {
    insertFootnote();
    const before = editor.innerHTML;
    insertFootnote();
    expect(editor.innerHTML).toBe(before);
  });

  test("does nothing when the selection is outside an editor", () => {
    const outside = document.createElement("p");
    outside.textContent = "outside";
    document.body.append(outside);
    placeCaretOutside(outside);
    insertFootnote();
    expect(editor.querySelector("a[data-footnote-ref]")).toBeNull();
  });

  test("the result converts to a reference and a definition in Markdown", () => {
    insertFootnote();
    const definition = editor.querySelector("li p") as HTMLElement;
    definition.prepend("My note");
    expect(htmlToMarkdown(editor.innerHTML)).toBe("first[^1] second\n\n[^1]: My note");
  });
});

function placeCaretOutside(element: HTMLElement): void {
  const range = document.createRange();
  range.selectNodeContents(element);
  range.collapse(true);
  window.getSelection()?.removeAllRanges();
  window.getSelection()?.addRange(range);
}
