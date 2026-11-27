import {
  Asterisk,
  Bold,
  Code,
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
} from "lucide-react";
import { FormattingToolbar, type ToolbarItem } from "@/components/FormattingToolbar";
import { markdownCommands, type MarkdownCommand } from "@/lib/markdown-commands";

export type HistoryCommand = "undo" | "redo";
export type MarkdownToolbarCommand = MarkdownCommand | HistoryCommand;

const TOOLBAR_GROUPS: ToolbarItem<MarkdownToolbarCommand>[][] = [
  [
    { label: "Undo", icon: Undo2, command: "undo" },
    { label: "Redo", icon: Redo2, command: "redo" },
  ],
  [
    { label: "Heading 1", icon: Heading1, command: markdownCommands.heading1 },
    { label: "Heading 2", icon: Heading2, command: markdownCommands.heading2 },
    { label: "Heading 3", icon: Heading3, command: markdownCommands.heading3 },
  ],
  [
    { label: "Bold", icon: Bold, command: markdownCommands.bold },
    { label: "Italic", icon: Italic, command: markdownCommands.italic },
    { label: "Strikethrough", icon: Strikethrough, command: markdownCommands.strikethrough },
    { label: "Underline", icon: Underline, command: markdownCommands.underline },
    { label: "Highlight", icon: Highlighter, command: markdownCommands.highlight },
    { label: "Subscript", icon: Subscript, command: markdownCommands.subscript },
    { label: "Superscript", icon: Superscript, command: markdownCommands.superscript },
  ],
  [
    { label: "Bulleted list", icon: List, command: markdownCommands.bulletList },
    { label: "Numbered list", icon: ListOrdered, command: markdownCommands.numberedList },
    { label: "Task list", icon: ListChecks, command: markdownCommands.taskList },
    { label: "Quote", icon: Quote, command: markdownCommands.quote },
  ],
  [
    { label: "Inline code", icon: Code, command: markdownCommands.inlineCode },
    { label: "Code block", icon: SquareCode, command: markdownCommands.codeBlock },
    { label: "Link", icon: Link, command: markdownCommands.link },
    { label: "Image", icon: Image, command: markdownCommands.image },
    { label: "Table", icon: Table, command: markdownCommands.table },
    { label: "Footnote", icon: Asterisk, command: markdownCommands.footnote },
    { label: "Horizontal rule", icon: Minus, command: markdownCommands.horizontalRule },
  ],
];

interface MarkdownToolbarProps {
  onCommand: (command: MarkdownToolbarCommand) => void;
}

export function MarkdownToolbar({ onCommand }: MarkdownToolbarProps) {
  return <FormattingToolbar groups={TOOLBAR_GROUPS} onCommand={onCommand} />;
}
