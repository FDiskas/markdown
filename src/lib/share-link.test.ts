import { describe, expect, test } from "bun:test";
import { createShareUrl, decodeMarkdown, encodeMarkdown, readSharedMarkdown, readSharePayload } from "./share-link";

const PAGE = "https://example.com/app/?x=1#old";

describe("share links", () => {
  test("round-trips Markdown, including unicode and large documents", async () => {
    for (const markdown of ["", "# Hello", "naïve — 日本語 🎉\n\n- [ ] task", "word ".repeat(200_000)]) {
      expect(await decodeMarkdown(await encodeMarkdown(markdown))).toBe(markdown);
    }
  });

  test("encodes to URL-safe characters and compresses repetitive text", async () => {
    const markdown = "# Title\n\n".repeat(500);
    const encoded = await encodeMarkdown(markdown);
    expect(encoded).toMatch(/^[A-Za-z0-9_-]*$/);
    expect(encoded.length).toBeLessThan(markdown.length / 10);
  });

  test("creates a URL that keeps the page path and query and replaces the fragment", async () => {
    const url = await createShareUrl("# Hi", PAGE);
    expect(url.startsWith("https://example.com/app/?x=1#doc=")).toBe(true);
    expect(await readSharedMarkdown(new URL(url).hash)).toBe("# Hi");
  });

  test("reads the payload only from the doc parameter", () => {
    expect(readSharePayload("")).toBeNull();
    expect(readSharePayload("#other=1")).toBeNull();
    expect(readSharePayload("#doc=")).toBeNull();
    expect(readSharePayload("#doc=abc&x=1")).toBe("abc");
  });

  test("treats a corrupt payload as no shared document", async () => {
    expect(await readSharedMarkdown("#doc=!!not-base64!!")).toBeNull();
    expect(await readSharedMarkdown("#doc=AAAA")).toBeNull();
  });

  test("refuses a payload that inflates beyond the size limit", async () => {
    const bomb = await encodeMarkdown("a".repeat(6 * 1024 * 1024));
    expect(await readSharedMarkdown(`#doc=${bomb}`)).toBeNull();
  });
});
