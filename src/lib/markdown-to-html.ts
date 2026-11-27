import DOMPurify from "dompurify";
import { Marked } from "marked";
import markedFootnote from "marked-footnote";

const marked = new Marked({ gfm: true, breaks: false })
  .use(markedFootnote())
  .use({
    renderer: {
      checkbox: ({ checked }) => `<input ${checked ? 'checked="" ' : ""}type="checkbox"> `,
    },
  });

const ALLOWED_TAGS_IN_ADDITION_TO_DEFAULTS = ["input", "details", "summary"];
const ALLOWED_ATTRIBUTES_IN_ADDITION_TO_DEFAULTS = ["data-footnote-ref", "data-footnote-backref", "data-footnotes", "checked", "type", "open"];

/** Renders GitHub-flavoured Markdown (with footnotes and task lists) to sanitized HTML. */
export function markdownToHtml(markdown: string): string {
  return sanitizeHtml(marked.parse(markdown, { async: false }));
}

export function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ADD_TAGS: ALLOWED_TAGS_IN_ADDITION_TO_DEFAULTS,
    ADD_ATTR: ALLOWED_ATTRIBUTES_IN_ADDITION_TO_DEFAULTS,
  });
}
