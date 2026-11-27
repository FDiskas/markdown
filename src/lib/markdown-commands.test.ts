import { describe, expect, test } from "bun:test";
import { markdownCommands, type MarkdownCommand } from "./markdown-commands";

const SELECTION_START = "‹";
const SELECTION_END = "›";

/** Runs a command on text where ‹…› marks the selection, and returns the result in the same notation. */
function run(command: MarkdownCommand, marked: string): string {
  const selectionStart = marked.indexOf(SELECTION_START);
  const selectionEnd = marked.indexOf(SELECTION_END) - 1;
  const value = marked.replace(SELECTION_START, "").replace(SELECTION_END, "");

  const edit = command({ value, selectionStart, selectionEnd });
  const result = value.slice(0, edit.replaceFrom) + edit.text + value.slice(edit.replaceTo);
  return [
    result.slice(0, edit.selectFrom),
    SELECTION_START,
    result.slice(edit.selectFrom, edit.selectTo),
    SELECTION_END,
    result.slice(edit.selectTo),
  ].join("");
}

describe("inline formatting", () => {
  test("bold wraps the selection", () => {
    expect(run(markdownCommands.bold, "a ‹word› b")).toBe("a **‹word›** b");
  });

  test("bold wraps the word around the caret", () => {
    expect(run(markdownCommands.bold, "a wo‹›rd b")).toBe("a **‹word›** b");
  });

  test("bold at the very start of the text wraps the first word", () => {
    expect(run(markdownCommands.bold, "‹›word b")).toBe("**‹word›** b");
  });

  test("bold removes existing markers around the selection", () => {
    expect(run(markdownCommands.bold, "a **‹word›** b")).toBe("a ‹word› b");
  });

  test("bold removes existing markers around the word at the caret", () => {
    expect(run(markdownCommands.bold, "a **wo‹›rd** b")).toBe("a ‹word› b");
  });

  test("bold with the caret between spaces inserts an empty pair", () => {
    expect(run(markdownCommands.bold, "a ‹› b")).toBe("a **‹›** b");
  });

  test("italic wraps with a single asterisk", () => {
    expect(run(markdownCommands.italic, "‹word›")).toBe("*‹word›*");
  });

  test("italic inside bold adds markers instead of removing the bold ones", () => {
    expect(run(markdownCommands.italic, "**‹word›**")).toBe("***‹word›***");
  });

  test("strikethrough wraps with tildes", () => {
    expect(run(markdownCommands.strikethrough, "‹word›")).toBe("~~‹word›~~");
  });

  test("inline code wraps with backticks", () => {
    expect(run(markdownCommands.inlineCode, "‹word›")).toBe("`‹word›`");
  });

  test("underline wraps with HTML tags", () => {
    expect(run(markdownCommands.underline, "‹word›")).toBe("<u>‹word›</u>");
  });

  test("highlight removes existing HTML tags", () => {
    expect(run(markdownCommands.highlight, "<mark>‹word›</mark>")).toBe("‹word›");
  });

  test("words with accents and digits count as one word", () => {
    expect(run(markdownCommands.bold, "ąžuolas2‹›")).toBe("**‹ąžuolas2›**");
  });
});

describe("line prefixes", () => {
  test("heading prefixes the line", () => {
    expect(run(markdownCommands.heading2, "ti‹›tle")).toBe("‹## title›");
  });

  test("heading replaces another heading level", () => {
    expect(run(markdownCommands.heading2, "‹›# title")).toBe("‹## title›");
  });

  test("heading removes the same level", () => {
    expect(run(markdownCommands.heading2, "‹›## title")).toBe("‹title›");
  });

  test("heading works on the first line of the text", () => {
    expect(run(markdownCommands.heading1, "‹›title\nnext")).toBe("‹# title›\nnext");
  });

  test("bullet list prefixes every selected line", () => {
    expect(run(markdownCommands.bulletList, "x\n‹a\nb›\ny")).toBe("x\n‹- a\n- b›\ny");
  });

  test("bullet list leaves blank lines alone", () => {
    expect(run(markdownCommands.bulletList, "‹a\n\nb›")).toBe("‹- a\n\n- b›");
  });

  test("bullet list removes the prefix when every line has it", () => {
    expect(run(markdownCommands.bulletList, "‹- a\n- b›")).toBe("‹a\nb›");
  });

  test("bullet list converts a numbered list", () => {
    expect(run(markdownCommands.bulletList, "‹1. a\n2. b›")).toBe("‹- a\n- b›");
  });

  test("bullet list converts a task list", () => {
    expect(run(markdownCommands.bulletList, "‹- [ ] a›")).toBe("‹- a›");
  });

  test("numbered list counts the lines", () => {
    expect(run(markdownCommands.numberedList, "‹a\nb\nc›")).toBe("‹1. a\n2. b\n3. c›");
  });

  test("task list adds empty checkboxes", () => {
    expect(run(markdownCommands.taskList, "‹a›")).toBe("‹- [ ] a›");
  });

  test("task list removes checked boxes too", () => {
    expect(run(markdownCommands.taskList, "‹- [x] a›")).toBe("‹a›");
  });

  test("quote prefixes every selected line", () => {
    expect(run(markdownCommands.quote, "‹a\nb›")).toBe("‹> a\n> b›");
  });

  test("a selection that ends at the start of a line does not include that line", () => {
    expect(run(markdownCommands.quote, "‹a\n›b")).toBe("‹> a›\nb");
  });

  test("indentation is kept in front of the prefix", () => {
    expect(run(markdownCommands.bulletList, "‹  a›")).toBe("‹  - a›");
  });

  test("an empty line gets the prefix", () => {
    expect(run(markdownCommands.bulletList, "‹›")).toBe("‹- ›");
  });
});

describe("links and images", () => {
  test("link wraps the selection and selects the url placeholder", () => {
    expect(run(markdownCommands.link, "‹site›")).toBe("[site](‹url›)");
  });

  test("link with a selected url keeps it as the target and selects the label", () => {
    expect(run(markdownCommands.link, "‹https://x.dev›")).toBe("[‹link text›](https://x.dev)");
  });

  test("link without a word inserts placeholders", () => {
    expect(run(markdownCommands.link, "a ‹› b")).toBe("a [link text](‹url›) b");
  });

  test("image uses the selection as alt text", () => {
    expect(run(markdownCommands.image, "‹logo›")).toBe("![logo](‹url›)");
  });
});

describe("blocks", () => {
  test("code block fences the selection", () => {
    expect(run(markdownCommands.codeBlock, "‹a = 1›")).toBe("```\n‹a = 1›\n```\n");
  });

  test("code block without a selection inserts a placeholder", () => {
    expect(run(markdownCommands.codeBlock, "‹›")).toBe("```\n‹code›\n```\n");
  });

  test("code block is separated from the previous paragraph by a blank line", () => {
    expect(run(markdownCommands.codeBlock, "text‹›")).toBe("text\n\n```\n‹code›\n```\n");
  });

  test("horizontal rule is separated from its neighbours by blank lines", () => {
    expect(run(markdownCommands.horizontalRule, "a\n‹›\nb")).toBe("a\n\n---‹›\n\nb");
  });

  test("horizontal rule keeps the selected text", () => {
    expect(run(markdownCommands.horizontalRule, "‹a›")).toBe("a\n\n---‹›\n");
  });

  test("table has a header, a divider and two rows", () => {
    const table = [
      "| Header 1 | Header 2 | Header 3 |",
      "| --- | --- | --- |",
      "| Cell | Cell | Cell |",
      "| Cell | Cell | Cell |",
    ].join("\n");
    expect(run(markdownCommands.table, "‹›")).toBe(`${table}‹›\n`);
  });
});

describe("footnote", () => {
  test("adds a reference after the caret and a definition at the end", () => {
    expect(run(markdownCommands.footnote, "a‹› b")).toBe("a[^1] b\n\n[^1]: ‹›");
  });

  test("puts the reference after a selection", () => {
    expect(run(markdownCommands.footnote, "‹a› b")).toBe("a[^1] b\n\n[^1]: ‹›");
  });

  test("uses the next free number", () => {
    expect(run(markdownCommands.footnote, "a[^1] b‹›\n\n[^1]: one")).toBe("a[^1] b[^2]\n\n[^1]: one\n[^2]: ‹›");
  });

  test("fills a gap in the numbers", () => {
    expect(run(markdownCommands.footnote, "a[^2]‹›\n\n[^2]: two")).toBe("a[^2][^1]\n\n[^2]: two\n[^1]: ‹›");
  });

  test("named labels do not take a number", () => {
    expect(run(markdownCommands.footnote, "a[^note]‹›\n\n[^note]: n")).toBe("a[^note][^1]\n\n[^note]: n\n[^1]: ‹›");
  });

  test("a document that ends in other text gets a blank line before the definition", () => {
    expect(run(markdownCommands.footnote, "‹›a\n\nlast")).toBe("[^1]a\n\nlast\n\n[^1]: ‹›");
  });

  test("trailing blank lines are replaced by a single separator", () => {
    expect(run(markdownCommands.footnote, "a‹›\n\n\n")).toBe("a[^1]\n\n[^1]: ‹›");
  });

  test("works in an empty document", () => {
    expect(run(markdownCommands.footnote, "‹›")).toBe("[^1]\n\n[^1]: ‹›");
  });

  test("a caret in the trailing blank lines puts the reference after the last text", () => {
    expect(run(markdownCommands.footnote, "a\n\n‹›")).toBe("a[^1]\n\n[^1]: ‹›");
  });
});
