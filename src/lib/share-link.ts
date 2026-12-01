/**
 * Share links carry the whole document in the URL fragment: `#doc=<deflated, base64url Markdown>`.
 * Fragments never reach a server, so a shared document stays between the people holding the link.
 */

const SHARE_PARAM = "doc";
/** Guards against a crafted link that inflates into something large enough to freeze the tab. */
const MAX_DECODED_BYTES = 5 * 1024 * 1024;

async function collect(stream: ReadableStream<Uint8Array>, maxBytes: number): Promise<Uint8Array> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > maxBytes) {
      await reader.cancel();
      throw new Error("Shared document is too large");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return bytes;
}

async function transform(bytes: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream, maxBytes: number) {
  const writer = stream.writable.getWriter();
  // Not awaited: the writer only settles once the readable side is consumed.
  writer.write(bytes).catch(() => {});
  writer.close().catch(() => {});
  return collect(stream.readable, maxBytes);
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const binary = atob(text.replaceAll("-", "+").replaceAll("_", "/"));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

export async function encodeMarkdown(markdown: string): Promise<string> {
  const compressed = await transform(new TextEncoder().encode(markdown), new CompressionStream("deflate-raw"), Infinity);
  return toBase64Url(compressed);
}

export async function decodeMarkdown(encoded: string): Promise<string> {
  const bytes = await transform(fromBase64Url(encoded), new DecompressionStream("deflate-raw"), MAX_DECODED_BYTES);
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

/** The encoded document in a URL fragment such as `#doc=...`, or null when the fragment carries none. */
export function readSharePayload(hash: string): string | null {
  return new URLSearchParams(hash.replace(/^#/, "")).get(SHARE_PARAM) || null;
}

/** The Markdown shared by a URL fragment, or null when there is none or it cannot be decoded. */
export async function readSharedMarkdown(hash: string): Promise<string | null> {
  const payload = readSharePayload(hash);
  if (payload === null) return null;
  try {
    return await decodeMarkdown(payload);
  } catch {
    return null;
  }
}

/** A link to `pageUrl` that opens with `markdown` loaded. */
export async function createShareUrl(markdown: string, pageUrl: string): Promise<string> {
  const url = new URL(pageUrl);
  url.hash = `${SHARE_PARAM}=${await encodeMarkdown(markdown)}`;
  return url.toString();
}
