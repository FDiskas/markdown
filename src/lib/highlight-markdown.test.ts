import { describe, expect, test } from "bun:test";
import { highlightMarkdown } from "./highlight-markdown";
import { SAMPLE_MARKDOWN } from "./sample-markdown";

function textOf(html: string): string {
  const container = document.createElement("div");
  container.innerHTML = html;
  return container.textContent ?? "";
}

function classesOf(markdown: string, text: string): string[] {
  const container = document.createElement("div");
  container.innerHTML = highlightMarkdown(markdown);
  return Array.from(container.querySelectorAll("span"))
    .filter(element => element.textContent === text)
    .map(element => element.className);
}

describe("highlightMarkdown keeps the text unchanged", () => {
  const cases: Record<string, string> = {
    "the sample document": SAMPLE_MARKDOWN,
    "empty text": "",
    "only line breaks": "\n\n",
    "html special characters": "a < b && c > d <script>alert(1)</script> \"q\"",
    "unclosed markers": "**bold *italic ~~strike `code [link](",
    "unclosed code fence": "```ts\nconst a = 1;\n**not bold**",
    "indented list and trailing spaces": "  - a  \n    1. b   \n",
    "table with escaped pipe": "| a \\| b | c |\n| --- | --- |",
  };

  for (const [name, markdown] of Object.entries(cases)) {
    test(name, () => {
      expect(textOf(highlightMarkdown(markdown))).toBe(markdown);
    });
  }
});

describe("highlightMarkdown block syntax", () => {
  test("heading", () => {
    expect(classesOf("# Title", "# Title")).toContain("md-heading");
  });

  test("heading marker is muted", () => {
    expect(classesOf("# Title", "#")).toEqual(["md-marker"]);
  });

  test("a hash without a space is not a heading", () => {
    expect(highlightMarkdown("#tag")).not.toContain("md-heading");
  });

  test("list bullet", () => {
    expect(classesOf("- item", "-")).toEqual(["md-list"]);
  });

  test("numbered list marker", () => {
    expect(classesOf("12. item", "12.")).toEqual(["md-list"]);
  });

  test("task checkbox", () => {
    expect(classesOf("- [x] done", "[x] ")).toEqual(["md-task"]);
  });

  test("blockquote text", () => {
    expect(classesOf("> quoted", "quoted")).toEqual(["md-quote"]);
  });

  test("horizontal rule", () => {
    expect(classesOf("---", "---")).toEqual(["md-marker"]);
  });

  test("bold at the start of a line is not a list", () => {
    expect(highlightMarkdown("**bold** text")).not.toContain("md-list");
  });

  test("table pipes are muted", () => {
    expect(classesOf("| a | b |", "|")).toEqual(["md-marker", "md-marker", "md-marker"]);
  });

  test("table divider row is muted as a whole", () => {
    expect(classesOf("| --- | :-: |", "| --- | :-: |")).toEqual(["md-marker"]);
  });

  test("footnote definition label", () => {
    expect(classesOf("[^1]: note", "[^1]:")).toEqual(["md-footnote"]);
  });
});

describe("highlightMarkdown code fences", () => {
  test("fence lines are muted", () => {
    expect(classesOf("```ts\ncode\n```", "```ts")).toEqual(["md-marker"]);
  });

  test("fenced code is not parsed as Markdown", () => {
    expect(classesOf("```\n# not a heading\n```", "# not a heading")).toEqual(["md-code-block"]);
  });

  test("text after the closing fence is parsed again", () => {
    expect(highlightMarkdown("```\ncode\n```\n# Title")).toContain("md-heading");
  });

  test("a longer closing fence ends the block", () => {
    expect(highlightMarkdown("```\ncode\n````\n# Title")).toContain("md-heading");
  });

  test("a different fence character does not end the block", () => {
    expect(highlightMarkdown("```\n~~~\n# Title")).not.toContain("md-heading");
  });
});

describe("highlightMarkdown inline syntax", () => {
  test("bold", () => {
    expect(classesOf("a **b** c", "**b**")).toEqual(["md-bold"]);
  });

  test("italic", () => {
    expect(classesOf("a *b* c", "*b*")).toEqual(["md-italic"]);
  });

  test("strikethrough", () => {
    expect(classesOf("~~gone~~", "~~gone~~")).toEqual(["md-strike"]);
  });

  test("inline code", () => {
    expect(classesOf("use `x` here", "`x`")).toEqual(["md-code"]);
  });

  test("markers inside inline code are not parsed", () => {
    expect(highlightMarkdown("`**not bold**`")).not.toContain("md-bold");
  });

  test("italic nested in bold", () => {
    expect(classesOf("**a *b* c**", "*b*")).toEqual(["md-italic"]);
  });

  test("link text and target", () => {
    expect(classesOf("[site](https://x.dev)", "site")).toEqual(["md-link-text"]);
  });

  test("link target", () => {
    expect(classesOf("[site](https://x.dev)", "https://x.dev")).toEqual(["md-link-target"]);
  });

  test("image uses the link colours", () => {
    expect(classesOf("![logo](a.png)", "logo")).toEqual(["md-link-text"]);
  });

  test("autolink", () => {
    expect(classesOf("<https://x.dev>", "https://x.dev")).toEqual(["md-link-target"]);
  });

  test("inline HTML tag", () => {
    expect(classesOf("<u>text</u>", "<u>")).toEqual(["md-html"]);
  });

  test("footnote reference", () => {
    expect(classesOf("see[^1]", "[^1]")).toEqual(["md-footnote"]);
  });

  test("a lone asterisk is plain text", () => {
    expect(highlightMarkdown("2 * 3 * 4")).not.toContain("md-italic");
  });

  test("html in the text is escaped", () => {
    expect(highlightMarkdown("<script>")).not.toContain("<script>");
  });
});
