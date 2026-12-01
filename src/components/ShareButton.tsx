import { Check, Link } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { copyText } from "@/lib/clipboard";
import { createShareUrl } from "@/lib/share-link";

const FEEDBACK_DURATION_MS = 2000;

type Status = "idle" | "copied" | "failed";

const LABELS: Record<Status, string> = { idle: "Share", copied: "Link copied", failed: "Copy failed" };

interface ShareButtonProps {
  markdown: string;
}

/** Copies a link that opens the app with the current document loaded. */
export function ShareButton({ markdown }: ShareButtonProps) {
  const [status, setStatus] = useState<Status>("idle");

  async function handleClick() {
    try {
      await copyText(await createShareUrl(markdown, location.href));
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
    setTimeout(() => setStatus("idle"), FEEDBACK_DURATION_MS);
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={markdown.trim() === ""}
      title="Copy a link that contains this document"
      onClick={handleClick}
    >
      {status === "copied" ? <Check /> : <Link />}
      <span aria-live="polite">{LABELS[status]}</span>
    </Button>
  );
}
