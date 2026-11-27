const SYNC_SCROLL_SELECTOR = "[data-sync-scroll]";
const MIN_SCROLL_DELTA_PX = 1;

/** Spread onto each scrollable element whose position should follow its counterpart. */
export const syncScrollProps = { "data-sync-scroll": "" } as const;

function scrollableDistance(element: HTMLElement): number {
  return Math.max(0, element.scrollHeight - element.clientHeight);
}

function counterpartOf(source: HTMLElement, container: HTMLElement): HTMLElement | undefined {
  return Array.from(container.querySelectorAll<HTMLElement>(SYNC_SCROLL_SELECTOR)).find(element => element !== source);
}

/**
 * Scrolls the counterpart of `source` to the same relative position. Heights differ between the
 * rendered and Markdown views, so the position is matched by proportion, not by pixels.
 * Setting the counterpart fires its own scroll event, which finds the positions already equal and stops.
 */
export function syncScrollPosition(source: HTMLElement, container: HTMLElement): void {
  if (!source.matches(SYNC_SCROLL_SELECTOR)) return;

  const counterpart = counterpartOf(source, container);
  const sourceDistance = scrollableDistance(source);
  const counterpartDistance = counterpart ? scrollableDistance(counterpart) : 0;
  if (!counterpart || counterpartDistance === 0) return;

  const ratio = sourceDistance === 0 ? 0 : source.scrollTop / sourceDistance;
  const targetTop = ratio * counterpartDistance;
  if (Math.abs(counterpart.scrollTop - targetTop) >= MIN_SCROLL_DELTA_PX) counterpart.scrollTop = targetTop;
}
