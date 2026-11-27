import { describe, expect, test } from "bun:test";
import { syncScrollPosition, syncScrollProps } from "./scroll-sync";

interface Dimensions {
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
}

function createScrollable(dimensions: Dimensions, isSynced = true): HTMLElement {
  const element = document.createElement("div");
  if (isSynced) element.setAttribute("data-sync-scroll", syncScrollProps["data-sync-scroll"]);
  for (const [name, value] of Object.entries(dimensions)) {
    Object.defineProperty(element, name, { value, writable: true, configurable: true });
  }
  return element;
}

function createPanes(source: Dimensions, counterpart: Dimensions) {
  const container = document.createElement("main");
  const sourceElement = createScrollable(source);
  const counterpartElement = createScrollable(counterpart);
  container.append(sourceElement, counterpartElement);
  return { container, sourceElement, counterpartElement };
}

describe("syncScrollPosition", () => {
  test("matches the relative position of the counterpart", () => {
    const { container, sourceElement, counterpartElement } = createPanes(
      { scrollTop: 250, scrollHeight: 1000, clientHeight: 500 },
      { scrollTop: 0, scrollHeight: 2100, clientHeight: 100 },
    );
    syncScrollPosition(sourceElement, container);
    expect(counterpartElement.scrollTop).toBe(1000);
  });

  test("scrolling to the top moves the counterpart to the top", () => {
    const { container, sourceElement, counterpartElement } = createPanes(
      { scrollTop: 0, scrollHeight: 1000, clientHeight: 500 },
      { scrollTop: 700, scrollHeight: 2000, clientHeight: 500 },
    );
    syncScrollPosition(sourceElement, container);
    expect(counterpartElement.scrollTop).toBe(0);
  });

  test("scrolling to the bottom moves the counterpart to its bottom", () => {
    const { container, sourceElement, counterpartElement } = createPanes(
      { scrollTop: 500, scrollHeight: 1000, clientHeight: 500 },
      { scrollTop: 0, scrollHeight: 2000, clientHeight: 500 },
    );
    syncScrollPosition(sourceElement, container);
    expect(counterpartElement.scrollTop).toBe(1500);
  });

  test("leaves a counterpart that cannot scroll alone", () => {
    const { container, sourceElement, counterpartElement } = createPanes(
      { scrollTop: 250, scrollHeight: 1000, clientHeight: 500 },
      { scrollTop: 0, scrollHeight: 400, clientHeight: 500 },
    );
    syncScrollPosition(sourceElement, container);
    expect(counterpartElement.scrollTop).toBe(0);
  });

  test("moves the counterpart to the top when the source cannot scroll", () => {
    const { container, sourceElement, counterpartElement } = createPanes(
      { scrollTop: 0, scrollHeight: 400, clientHeight: 500 },
      { scrollTop: 300, scrollHeight: 2000, clientHeight: 500 },
    );
    syncScrollPosition(sourceElement, container);
    expect(counterpartElement.scrollTop).toBe(0);
  });

  test("does not touch a counterpart that is already within a pixel of the target", () => {
    const { container, sourceElement, counterpartElement } = createPanes(
      { scrollTop: 250, scrollHeight: 1000, clientHeight: 500 },
      { scrollTop: 750.4, scrollHeight: 2000, clientHeight: 500 },
    );
    syncScrollPosition(sourceElement, container);
    expect(counterpartElement.scrollTop).toBe(750.4);
  });

  test("ignores scrolling elements that are not marked for syncing", () => {
    const container = document.createElement("main");
    const unmarked = createScrollable({ scrollTop: 250, scrollHeight: 1000, clientHeight: 500 }, false);
    const marked = createScrollable({ scrollTop: 0, scrollHeight: 2000, clientHeight: 500 });
    container.append(unmarked, marked);
    syncScrollPosition(unmarked, container);
    expect(marked.scrollTop).toBe(0);
  });

  test("does nothing without a counterpart", () => {
    const container = document.createElement("main");
    const only = createScrollable({ scrollTop: 250, scrollHeight: 1000, clientHeight: 500 });
    container.append(only);
    expect(() => syncScrollPosition(only, container)).not.toThrow();
  });
});
