import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface ToolbarItem<TCommand> {
  label: string;
  icon: LucideIcon;
  command: TCommand;
}

interface FormattingToolbarProps<TCommand> {
  groups: ToolbarItem<TCommand>[][];
  onCommand: (command: TCommand) => void;
}

export function FormattingToolbar<TCommand>({ groups, onCommand }: FormattingToolbarProps<TCommand>) {
  return (
    <div role="toolbar" aria-label="Formatting" className="flex flex-wrap items-center gap-x-1 gap-y-1 border-b px-2 py-1.5">
      {groups.map((group, groupIndex) => (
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
