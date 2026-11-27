---
name: prerender-then-hydrate
description: Build prerenders App to static HTML into dist/index.html; client hydrates with hydrateRoot
keywords: [build, prerender, hydrate, ssr, bun, dist, hydrateRoot]
source: user request, 2026-11-27
updated: 2026-11-27
---

### Rule / Fact
`build.ts` runs `Bun.build`, then `renderToString(<App />)` and injects it into `#root` of `dist/index.html`. No SSR at request time. `src/frontend.tsx` calls `hydrateRoot` when `#root` has children, `createRoot` otherwise (dev/HMR). `bun start` serves `dist/`.

### Why
The user wants static prerendered HTML that is hydrated on visit, not a rendering server.

### How to apply
- Keep `App` and its imports free of CSS imports and browser-only module-level code; CSS is imported only in `frontend.tsx`.
- Client-only state must start identical to the prerender and change in `useEffect` (see `useTheme`; the `dark` class comes from an inline script in `index.html`).
- The rich pane's initial HTML is a `useState` initialiser rendered via `dangerouslySetInnerHTML`; later updates go through a ref, never through React.

Related: [[dompurify-needs-jsdom]]
