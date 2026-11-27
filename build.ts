import tailwind from "bun-plugin-tailwind";
import registerGlobalDom from "global-jsdom";
import { rm } from "node:fs/promises";
import path from "node:path";

const outdir = path.join(process.cwd(), "dist");
const ROOT_PLACEHOLDER = /<div id="?root"?><\/div>/;

await rm(outdir, { recursive: true, force: true });

const entrypoints = [...new Bun.Glob("src/**/*.html").scanSync()];

const result = await Bun.build({
  entrypoints,
  outdir,
  plugins: [tailwind],
  minify: true,
  target: "browser",
  sourcemap: "linked",
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
});

if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}

/**
 * Prerenders the app to static HTML at build time (no server rendering at
 * request time). The client bundle hydrates this markup on load.
 * The app's converters need a DOM, which jsdom provides during the build.
 */
async function renderAppToHtml(): Promise<string> {
  const unregisterGlobalDom = registerGlobalDom();
  try {
    const { createElement } = await import("react");
    const { renderToString } = await import("react-dom/server");
    const { App } = await import("./src/App");
    return renderToString(createElement(App));
  } finally {
    unregisterGlobalDom();
  }
}

const indexPath = path.join(outdir, "index.html");
const template = await Bun.file(indexPath).text();
if (!ROOT_PLACEHOLDER.test(template)) throw new Error("Could not find the #root element in the built index.html");

const appHtml = await renderAppToHtml();
await Bun.write(indexPath, template.replace(ROOT_PLACEHOLDER, () => `<div id="root">${appHtml}</div>`));

for (const output of result.outputs) {
  console.log(` ${path.relative(process.cwd(), output.path)}  ${(output.size / 1024).toFixed(1)} KB`);
}
console.log(` prerendered ${(appHtml.length / 1024).toFixed(1)} KB of HTML into dist/index.html`);
