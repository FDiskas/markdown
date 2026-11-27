export const SAMPLE_MARKDOWN = `# Warkdown

Edit **either side** — the other one updates *as you type*. Paste rich text from Google Docs, Word or a web page into the left pane to get Markdown instantly.

## Inline formatting

**bold**, *italic*, ***both***, ~~strikethrough~~, \`inline code\`, <mark>highlight</mark>, <u>underline</u>, H<sub>2</sub>O, x<sup>2</sup>, <kbd>Ctrl</kbd> + <kbd>V</kbd>

A [link with a title](https://bun.sh "Bun"), an autolink <https://example.com>, and an image:

![Placeholder](https://placehold.co/160x60/png "Placeholder image")

## Lists

- Unordered item
  - Nested item
    - Deeply nested
- Another item

1. First
2. Second
   1. Nested ordered
3. Third

- [x] Task done
- [ ] Task to do

## Quote

> Markdown is a text-to-HTML conversion tool.
>
> > Nested quotes work too.

## Code

\`\`\`ts
export function greet(name: string): string {
  return \`Hello, \${name}!\`;
}
\`\`\`

## Table

| Element | Supported | Notes          |
| :------ | :-------: | -------------: |
| Tables  |    yes    |      alignment |
| Lists   |    yes    |         nested |

---

## Details

<details>
<summary>Click to expand</summary>

Hidden **markdown** content.

</details>

Footnotes are supported too.[^1]

[^1]: Like this one.
`;
