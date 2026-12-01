import { Code, Eye, FileText, Moon, Sun } from "lucide-react";
import { useRef, useState, type ReactNode, type UIEvent } from "react";
import { CopyButton } from "@/components/CopyButton";
import { MarkdownEditor } from "@/components/MarkdownEditor";
import { MarkdownPreview } from "@/components/MarkdownPreview";
import { RichEditor } from "@/components/RichEditor";
import { ShareButton } from "@/components/ShareButton";
import { Button } from "@/components/ui/button";
import { usePersistedMarkdown } from "@/hooks/usePersistedMarkdown";
import { useTheme } from "@/hooks/useTheme";
import { copyRichText, copyText } from "@/lib/clipboard";
import { markdownToHtml } from "@/lib/markdown-to-html";
import { syncScrollPosition } from "@/lib/scroll-sync";
import { SAMPLE_MARKDOWN } from "@/lib/sample-markdown";

const GITHUB_URL = "https://github.com/FDiskas/markdown";

function countWords(text: string): number {
  return text.trim() === "" ? 0 : text.trim().split(/\s+/).length;
}

interface PaneProps {
  title: string;
  hint: string;
  actions: ReactNode;
  children: ReactNode;
}

function Pane({ title, hint, actions, children }: PaneProps) {
  return (
    <section className="flex min-h-[60vh] min-w-0 flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs md:min-h-0">
      <header className="flex items-center gap-3 border-b py-1.5 pr-2 pl-4">
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{hint}</p>
        <div className="flex items-center">{actions}</div>
      </header>
      {children}
    </section>
  );
}

export function App() {
  const [markdown, setMarkdown] = usePersistedMarkdown(SAMPLE_MARKDOWN);
  const [isPreview, setIsPreview] = useState(false);
  const { isDark, toggleTheme } = useTheme();
  const panesRef = useRef<HTMLElement>(null);

  function handlePaneScroll(event: UIEvent<HTMLElement>) {
    if (panesRef.current) syncScrollPosition(event.target as HTMLElement, panesRef.current);
  }

  return (
    <div className="flex h-dvh flex-col gap-3 overflow-hidden p-3 md:p-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <FileText className="size-5" aria-hidden />
          Markdown
          <span className="hidden text-sm font-normal text-muted-foreground sm:inline">rich text ⇄ Markdown, live</span>
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => setMarkdown("")}>
            Clear
          </Button>
          <ShareButton markdown={markdown} />
          <Button type="button" variant={isPreview ? "default" : "outline"} size="sm" aria-pressed={isPreview} onClick={() => setIsPreview(!isPreview)}>
            <Eye />
            Preview
          </Button>
          <Button type="button" variant="ghost" size="icon-sm" onClick={toggleTheme} aria-label="Toggle dark mode" title="Toggle dark mode">
            {isDark ? <Sun /> : <Moon />}
          </Button>
        </div>
      </header>

      <main ref={panesRef} onScrollCapture={handlePaneScroll} className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto md:grid-cols-2 md:overflow-visible">
        <Pane
          title="Rich text"
          hint={isPreview ? "Preview — editing is off" : "Paste from Google Docs, Word or any web page"}
          actions={
            <>
              <CopyButton label="Copy rich text" onCopy={() => copyRichText(markdownToHtml(markdown), markdown)} />
              <CopyButton label="Copy HTML" icon={Code} onCopy={() => copyText(markdownToHtml(markdown))} />
            </>
          }
        >
          <RichEditor markdown={markdown} onMarkdownChange={setMarkdown} isReadOnly={isPreview} />
        </Pane>
        <Pane
          title={isPreview ? "Markdown preview" : "Markdown"}
          hint={isPreview ? "Rendered as HTML — editing is off" : "GitHub-flavoured, with footnotes"}
          actions={<CopyButton label="Copy Markdown" onCopy={() => copyText(markdown)} />}
        >
          {isPreview ? <MarkdownPreview markdown={markdown} /> : <MarkdownEditor markdown={markdown} onMarkdownChange={setMarkdown} />}
        </Pane>
      </main>

      <footer className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-xs text-muted-foreground">
        <p>
          Markdown converts rich text to Markdown and back as you type. Paste from Google Docs, Word or the web, or write
          Markdown. Everything runs in your browser and is saved only in its local storage. Share links hold the document in the link itself, so nothing is uploaded.{" "}
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-foreground">
            View on GitHub
          </a>
        </p>
        <p className="shrink-0">
          {countWords(markdown)} words · {markdown.length} characters
        </p>
      </footer>
    </div>
  );
}

export default App;
