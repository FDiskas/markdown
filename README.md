# Markdown

Paste rich text, get Markdown. Type Markdown, get rich text. Both panes update live as you type.

## Supported elements

Headings, bold, italic, strikethrough, inline code, fenced code blocks (with language), blockquotes (nested),
bulleted / numbered / nested / task lists, links (with titles and autolinks), images, tables (with alignment),
horizontal rules, footnotes, line breaks, and inline HTML for `<mark>`, `<u>`, `<sub>`, `<sup>`, `<kbd>` and `<details>`.

Pasting from Google Docs, Word or web pages is cleaned up first (styled spans become real bold/italic, empty
paragraphs and non-breaking spaces are dropped). Pasting rich text into the Markdown pane converts it too.

## Sharing

**Share** copies a link with the whole document compressed into the URL fragment (`#doc=…`). Fragments are never
sent to a server, so nothing is uploaded. Opening a link loads that document without overwriting the reader's saved
one; it is saved only once they edit it. Very long documents make very long links, which some chat apps truncate.

## Commands

```bash
bun install
bun dev        # dev server with HMR
bun run build  # bundle + prerender the app into dist/index.html
bun start      # serve dist/ (run the build first)
bun test       # converter tests
bun check      # type check
```

## Build: prerendered, then hydrated

`bun run build` bundles the client and then renders `<App />` to static HTML at build time (no server rendering at
request time), writing it into `#root` of `dist/index.html`. On load, `src/frontend.tsx` hydrates that markup
with `hydrateRoot`; in dev `#root` is empty and the app is rendered with `createRoot`.

The converters need a DOM, so the build and the tests register jsdom globally (`global-jsdom`).
