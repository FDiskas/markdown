---
name: dompurify-needs-jsdom
description: DOMPurify silently misbehaves under happy-dom; build prerender and tests must use jsdom
keywords: [dompurify, happy-dom, jsdom, sanitize, tests, prerender, global-jsdom]
updated: 2026-11-27
---

### Rule / Fact
Register `global-jsdom` (not happy-dom) wherever `src/lib` runs outside a browser: `test-setup.ts` (bun test preload) and `build.ts` (prerender).

### Why
Under happy-dom, DOMPurify drops the first element of the input (`<h1>` becomes bare text) and stops sanitizing the rest (`<script>`, `onerror` survive). Tests still passed because they started with the element that got dropped.

### How to apply
- Sanitization tests must put the dangerous node after other content, not first.
- Prerendered HTML is not repaired by hydration (`dangerouslySetInnerHTML` mismatches are ignored in production), so a wrong build-time DOM ships wrong HTML.

Related: [[prerender-then-hydrate]]
