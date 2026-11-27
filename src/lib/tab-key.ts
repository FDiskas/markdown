export interface TabKeyPress {
  shiftKey: boolean;
}

function enclosingElement(editor: HTMLElement, selector: string): HTMLElement | null {
  const anchor = window.getSelection()?.anchorNode;
  const origin = anchor instanceof Element ? anchor : anchor?.parentElement;
  const match = origin?.closest<HTMLElement>(selector) ?? null;
  return match && editor.contains(match) ? match : null;
}

function cellsOfTable(table: HTMLElement): HTMLTableCellElement[] {
  return Array.from(table.querySelectorAll<HTMLTableCellElement>("td, th")).filter(cell => cell.closest("table") === table);
}

function appendEmptyRowLike(row: HTMLTableRowElement): HTMLTableRowElement {
  const table = row.closest("table") as HTMLTableElement;
  const newRow = document.createElement("tr");
  for (let column = 0; column < row.cells.length; column += 1) {
    const cell = document.createElement("td");
    cell.append(document.createElement("br"));
    newRow.append(cell);
  }
  (table.tBodies[0] ?? table.createTBody()).append(newRow);
  return newRow;
}

function selectContentsOf(cell: HTMLElement): void {
  const range = document.createRange();
  range.selectNodeContents(cell);
  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
}

function moveBetweenCells(cell: HTMLElement, { shiftKey }: TabKeyPress): void {
  const table = cell.closest("table") as HTMLElement;
  const cells = cellsOfTable(table);
  const index = cells.indexOf(cell as HTMLTableCellElement);
  const isFirst = index === 0;
  const isLast = index === cells.length - 1;

  if (shiftKey) {
    if (!isFirst) selectContentsOf(cells[index - 1] as HTMLElement);
    return;
  }
  if (isLast) {
    const newRow = appendEmptyRowLike(cell.closest("tr") as HTMLTableRowElement);
    selectContentsOf(newRow.cells[0] as HTMLElement);
    return;
  }
  selectContentsOf(cells[index + 1] as HTMLElement);
}

/**
 * Makes Tab behave like Google Docs: it indents list items and moves between table cells.
 * Returns true when the key press was handled, so the caller must cancel the browser default.
 */
export function handleTabKey(press: TabKeyPress, editor: HTMLElement): boolean {
  if (enclosingElement(editor, "li")) {
    document.execCommand(press.shiftKey ? "outdent" : "indent");
    return true;
  }

  const cell = enclosingElement(editor, "td, th");
  if (cell) {
    moveBetweenCells(cell, press);
    return true;
  }
  return false;
}
