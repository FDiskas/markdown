import { describe, expect, test } from "bun:test";
import { htmlToMarkdown } from "./html-to-markdown";
import { markdownToHtml } from "./markdown-to-html";
import { SAMPLE_MARKDOWN } from "./sample-markdown";

describe("htmlToMarkdown", () => {
  test("headings", () => {
    expect(htmlToMarkdown("<h1>One</h1><h3>Three</h3>")).toBe("# One\n\n### Three");
  });

  test("bold, italic and strikethrough", () => {
    expect(htmlToMarkdown("<p><b>a</b> <i>b</i> <s>c</s></p>")).toBe("**a** *b* ~~c~~");
  });

  test("links with title", () => {
    expect(htmlToMarkdown('<a href="https://x.dev" title="X">x</a>')).toBe('[x](https://x.dev "X")');
  });

  test("autolinks", () => {
    expect(htmlToMarkdown('<a href="https://x.dev">https://x.dev</a>')).toBe("<https://x.dev>");
  });

  test("images", () => {
    expect(htmlToMarkdown('<img src="a.png" alt="alt">')).toBe("![alt](a.png)");
  });

  test("nested unordered list", () => {
    expect(htmlToMarkdown("<ul><li>a<ul><li>b</li></ul></li><li>c</li></ul>")).toBe("- a\n  - b\n- c");
  });

  test("ordered list honours start", () => {
    expect(htmlToMarkdown('<ol start="3"><li>a</li><li>b</li></ol>')).toBe("3. a\n4. b");
  });

  test("task list", () => {
    const html = '<ul><li><input type="checkbox" checked> done</li><li><input type="checkbox"> todo</li></ul>';
    expect(htmlToMarkdown(html)).toBe("- [x] done\n- [ ] todo");
  });

  test("fenced code keeps language", () => {
    expect(htmlToMarkdown('<pre><code class="language-ts">let a = 1;</code></pre>')).toBe("```ts\nlet a = 1;\n```");
  });

  test("blockquote", () => {
    expect(htmlToMarkdown("<blockquote><p>q</p></blockquote>")).toBe("> q");
  });

  test("table with alignment", () => {
    const html = '<table><tr><th align="right">A</th><th>B</th></tr><tr><td>1</td><td>2</td></tr></table>';
    expect(htmlToMarkdown(html)).toBe("| A | B |\n| ---: | --- |\n| 1 | 2 |");
  });

  test("table without header row promotes first row", () => {
    expect(htmlToMarkdown("<table><tr><td>1</td><td>2</td></tr></table>")).toBe("| 1 | 2 |\n| --- | --- |");
  });

  test("pipes in table cells are escaped", () => {
    expect(htmlToMarkdown("<table><tr><td>a|b</td></tr></table>")).toContain("a\\|b");
  });

  test("inline HTML is preserved for sub, sup, mark and kbd", () => {
    expect(htmlToMarkdown("<p>H<sub>2</sub>O <mark>m</mark></p>")).toBe("H<sub>2</sub>O <mark>m</mark>");
  });

  test("Google Docs styled spans become Markdown", () => {
    const html =
      '<b style="font-weight:normal" id="docs-internal-guid-1"><p><span style="font-weight:700">bold</span> <span style="font-style:italic">it</span></p></b>';
    expect(htmlToMarkdown(html)).toBe("**bold** *it*");
  });

  test("bold inside headings is dropped", () => {
    expect(htmlToMarkdown('<h2><span style="font-weight:700">Title</span></h2>')).toBe("## Title");
  });

  test("empty paragraphs from contenteditable are dropped", () => {
    expect(htmlToMarkdown("<div>a</div><div><br></div><div>b</div>")).toBe("a\n\nb");
  });

  test("non-breaking spaces become spaces", () => {
    expect(htmlToMarkdown("<p>a&nbsp;b</p>")).toBe("a b");
  });

  test("empty input", () => {
    expect(htmlToMarkdown("")).toBe("");
  });
});

describe("markdownToHtml", () => {
  test("renders task list checkboxes without disabled", () => {
    expect(markdownToHtml("- [x] a")).toContain('<input checked="" type="checkbox">');
  });

  test("renders footnotes", () => {
    expect(markdownToHtml("a[^1]\n\n[^1]: n")).toContain("data-footnotes");
  });

  test("strips scripts", () => {
    expect(markdownToHtml("text\n\n<script>alert(1)</script>")).not.toContain("script");
  });

  test("strips event handler attributes", () => {
    expect(markdownToHtml('text\n\n<img src="x" onerror="alert(1)">')).not.toContain("onerror");
  });

  test("keeps a leading heading", () => {
    expect(markdownToHtml("# Title\n\ntext")).toContain("<h1>Title</h1>");
  });

  test("keeps details and mark", () => {
    expect(markdownToHtml("<details><summary>s</summary>\n\nb\n\n</details>")).toContain("<details>");
  });
});

describe("round trip", () => {
  test("sample markdown is stable after the first round trip", () => {
    const once = htmlToMarkdown(markdownToHtml(SAMPLE_MARKDOWN));
    expect(htmlToMarkdown(markdownToHtml(once))).toBe(once);
  });

  test("sample markdown keeps footnote, task, table and details", () => {
    const result = htmlToMarkdown(markdownToHtml(SAMPLE_MARKDOWN));
    expect(result).toContain("[^1]: Like this one.");
    expect(result).toContain("- [x] Task done");
    expect(result).toContain("| :--- | :---: | ---: |");
    expect(result).toContain("<summary>Click to expand</summary>");
  });
});
