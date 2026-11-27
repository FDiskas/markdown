import { serve } from "bun";
import path from "node:path";
import index from "./index.html";

const isProduction = process.env.NODE_ENV === "production";
const distDirectory = path.join(import.meta.dir, "..", "dist");

/** Serves the prerendered build output, falling back to index.html. */
async function serveBuiltFile(request: Request): Promise<Response> {
  const { pathname } = new URL(request.url);
  const requested = Bun.file(path.join(distDirectory, path.normalize(pathname)));
  const isInsideDist = requested.name?.startsWith(distDirectory);
  const file = isInsideDist && (await requested.exists()) && pathname !== "/" ? requested : Bun.file(path.join(distDirectory, "index.html"));
  return new Response(file);
}

const server = serve({
  routes: {
    "/*": isProduction ? serveBuiltFile : index,
  },

  development: !isProduction && {
    // Enable browser hot reloading in development
    hmr: true,

    // Echo console logs from the browser to the server
    console: true,
  },
});

console.log(`🚀 Server running at ${server.url}`);
