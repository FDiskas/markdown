import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { handleTabKey } from "./tab-key";

const TAB = { shiftKey: false };
const SHIFT_TAB = { shiftKey: true };

let editor: HTMLElement;

function mountEditor(html: string): void {
  editor = document.createElement("div");
  editor.innerHTML = html;
  document.body.replaceChildren(editor);
}

function placeCaretIn(element: Element): void {
  const range = document.createRange();
  range.selectNodeContents(element);
  range.collapse(true);
  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
}

function selectedCell(): HTMLElement | null | undefined {
  const anchor = window.getSelection()?.anchorNode;
  const origin = anchor instanceof Element ? anchor : anchor?.parentElement;
  return origin?.closest<HTMLElement>("td, th");
}

function cell(text: string): HTMLElement {
  const match = Array.from(editor.querySelectorAll<HTMLElement>("td, th")).find(candidate => candidate.textContent === text);
  if (!match) throw new Error(`No cell with text "${text}"`);
  return match;
}

describe("handleTabKey in a table", () => {
  beforeEach(() => {
    mountEditor("<table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>C</td><td>D</td></tr></tbody></table>");
  });

  test("Tab moves to the next cell", () => {
    placeCaretIn(cell("A"));
    handleTabKey(TAB, editor);
    expect(selectedCell()).toBe(cell("B"));
  });

  test("Tab wraps to the first cell of the next row", () => {
    placeCaretIn(cell("B"));
    handleTabKey(TAB, editor);
    expect(selectedCell()).toBe(cell("C"));
  });

  test("Shift+Tab moves to the previous cell", () => {
    placeCaretIn(cell("C"));
    handleTabKey(SHIFT_TAB, editor);
    expect(selectedCell()).toBe(cell("B"));
  });

  test("Tab in the last cell adds a row with the same number of cells", () => {
    placeCaretIn(cell("D"));
    handleTabKey(TAB, editor);
    expect(editor.querySelectorAll("tbody tr")).toHaveLength(2);
    expect(editor.querySelectorAll("tbody tr:last-child td")).toHaveLength(2);
  });

  test("Tab in the last cell selects the first cell of the new row", () => {
    placeCaretIn(cell("D"));
    handleTabKey(TAB, editor);
    expect(selectedCell()).toBe(editor.querySelector("tbody tr:last-child td"));
  });

  test("Shift+Tab in the first cell keeps the selection and the table", () => {
    placeCaretIn(cell("A"));
    handleTabKey(SHIFT_TAB, editor);
    expect(selectedCell()).toBe(cell("A"));
  });

  test("handles the key so the browser does not move focus", () => {
    placeCaretIn(cell("A"));
    expect(handleTabKey(TAB, editor)).toBe(true);
  });
});

describe("handleTabKey outside lists and tables", () => {
  test("leaves a plain paragraph to the browser", () => {
    mountEditor("<p>text</p>");
    placeCaretIn(editor.querySelector("p") as HTMLElement);
    expect(handleTabKey(TAB, editor)).toBe(false);
  });

  test("ignores a selection outside the editor", () => {
    mountEditor("<p>text</p>");
    const outside = document.createElement("table");
    outside.innerHTML = "<tbody><tr><td>x</td></tr></tbody>";
    document.body.append(outside);
    placeCaretIn(outside.querySelector("td") as HTMLElement);
    expect(handleTabKey(TAB, editor)).toBe(false);
  });
});

describe("handleTabKey in a list", () => {
  const originalExecCommand = document.execCommand;
  let commands: string[];

  beforeEach(() => {
    commands = [];
    document.execCommand = command => !!commands.push(command);
    mountEditor("<ul><li>a</li><li>b</li></ul>");
    placeCaretIn(editor.querySelectorAll("li")[1] as HTMLElement);
  });

  afterEach(() => {
    document.execCommand = originalExecCommand;
  });

  test("handles the key so the browser does not move focus", () => {
    expect(handleTabKey(TAB, editor)).toBe(true);
  });

  test("Tab indents", () => {
    handleTabKey(TAB, editor);
    expect(commands).toEqual(["indent"]);
  });

  test("Shift+Tab outdents", () => {
    handleTabKey(SHIFT_TAB, editor);
    expect(commands).toEqual(["outdent"]);
  });
});
