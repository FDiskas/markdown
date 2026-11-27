import { useMemo } from "react";
import { markdownToHtml } from "@/lib/markdown-to-html";
import { syncScrollProps } from "@/lib/scroll-sync";

interface MarkdownPreviewProps {
  markdown: string;
}

export function MarkdownPreview({ markdown }: MarkdownPreviewProps) {
  const html = useMemo(() => markdownToHtml(markdown), [markdown]);

  return <div className="rich rich-readonly min-h-0 flex-1 overflow-auto p-4" aria-label="Markdown preview" {...syncScrollProps} dangerouslySetInnerHTML={{ __html: html }} />;
}
