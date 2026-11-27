/** The closest ancestor of the current selection (or the selected element itself) that matches the selector. */
export function closestToSelection(selector: string): HTMLElement | null {
  const anchor = window.getSelection()?.anchorNode;
  const origin = anchor instanceof Element ? anchor : anchor?.parentElement;
  return origin?.closest<HTMLElement>(selector) ?? null;
}
