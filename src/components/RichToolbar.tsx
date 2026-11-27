import {
  Bold,
  Code,
  Eraser,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  Image,
  Italic,
  Link,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  SquareCode,
  Strikethrough,
  Subscript,
  Superscript,
  Table,
  Underline,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { editorCommands, type EditorCommand } from "@/lib/editor-commands";

interface ToolbarItem {
  label: string;
  icon: LucideIcon;
  command: EditorCommand;
}

const TOOLBAR_GROUPS: ToolbarItem[][] = [
  [
    { label: "Undo", icon: Undo2, command: editorCommands.undo },
    { label: "Redo", icon: Redo2, command: editorCommands.redo },
  ],
  [
    { label: "Heading 1", icon: Heading1, command: editorCommands.heading1 },
    { label: "Heading 2", icon: Heading2, command: editorCommands.heading2 },
    { label: "Heading 3", icon: Heading3, command: editorCommands.heading3 },
  ],
  [
    { label: "Bold", icon: Bold, command: editorCommands.bold },
    { label: "Italic", icon: Italic, command: editorCommands.italic },
    { label: "Strikethrough", icon: Strikethrough, command: editorCommands.strikethrough },
    { label: "Underline", icon: Underline, command: editorCommands.underline },
    { label: "Highlight", icon: Highlighter, command: editorCommands.highlight },
    { label: "Subscript", icon: Subscript, command: editorCommands.subscript },
    { label: "Superscript", icon: Superscript, command: editorCommands.superscript },
    { label: "Clear formatting", icon: Eraser, command: editorCommands.clearFormatting },
  ],
  [
    { label: "Bulleted list", icon: List, command: editorCommands.bulletList },
    { label: "Numbered list", icon: ListOrdered, command: editorCommands.numberedList },
    { label: "Task list", icon: ListChecks, command: editorCommands.taskList },
    { label: "Quote", icon: Quote, command: editorCommands.quote },
  ],
  [
    { label: "Inline code", icon: Code, command: editorCommands.inlineCode },
    { label: "Code block", icon: SquareCode, command: editorCommands.codeBlock },
    { label: "Link", icon: Link, command: editorCommands.link },
    { label: "Image", icon: Image, command: editorCommands.image },
    { label: "Table", icon: Table, command: editorCommands.table },
    { label: "Horizontal rule", icon: Minus, command: editorCommands.horizontalRule },
  ],
];

interface RichToolbarProps {
  onCommand: (command: EditorCommand) => void;
}

export function RichToolbar({ onCommand }: RichToolbarProps) {
  return (
    <div role="toolbar" aria-label="Formatting" className="flex flex-wrap items-center gap-x-1 gap-y-1 border-b px-2 py-1.5">
      {TOOLBAR_GROUPS.map((group, groupIndex) => (
        <div key={groupIndex} className="flex items-center gap-0.5 [&:not(:last-child)]:border-r [&:not(:last-child)]:pr-1">
          {group.map(({ label, icon: Icon, command }) => (
            <Button
              key={label}
              type="button"
              variant="ghost"
              size="icon-sm"
              title={label}
              aria-label={label}
              onMouseDown={event => event.preventDefault()}
              onClick={() => onCommand(command)}
            >
              <Icon />
            </Button>
          ))}
        </div>
      ))}
    </div>
  );
}
