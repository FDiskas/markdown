import { Check, Copy, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

const FEEDBACK_DURATION_MS = 1500;

interface CopyButtonProps {
  label: string;
  onCopy: () => Promise<void>;
  icon?: LucideIcon;
}

export function CopyButton({ label, onCopy, icon: Icon = Copy }: CopyButtonProps) {
  const [hasCopied, setHasCopied] = useState(false);

  async function handleClick() {
    try {
      await onCopy();
    } catch {
      return;
    }
    setHasCopied(true);
    setTimeout(() => setHasCopied(false), FEEDBACK_DURATION_MS);
  }

  return (
    <Button type="button" variant="ghost" size="icon-sm" title={label} aria-label={label} onClick={handleClick}>
      {hasCopied ? <Check /> : <Icon />}
    </Button>
  );
}
