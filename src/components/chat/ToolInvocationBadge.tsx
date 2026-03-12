"use client";
import { Loader2 } from "lucide-react";
import type { ToolInvocation } from "ai";

export function getToolLabel(toolName: string, args: Record<string, unknown>): string {
  const filename = typeof args.path === "string" ? args.path.split("/").pop() ?? args.path : undefined;
  const command = args.command as string | undefined;

  if (toolName === "str_replace_editor") {
    if (!filename) return toolName;
    if (command === "create") return `Creating ${filename}`;
    if (command === "str_replace" || command === "insert" || command === "undo_edit") return `Editing ${filename}`;
    if (command === "view") return `Viewing ${filename}`;
    return toolName;
  }

  if (toolName === "file_manager") {
    if (!filename) return toolName;
    if (command === "rename") return `Renaming ${filename}`;
    if (command === "delete") return `Deleting ${filename}`;
    return toolName;
  }

  return toolName;
}

export function ToolInvocationBadge({ toolInvocation }: { toolInvocation: ToolInvocation }) {
  const label = getToolLabel(toolInvocation.toolName, toolInvocation.args as Record<string, unknown>);
  const done = toolInvocation.state === "result" && toolInvocation.result;
  return (
    <div className="inline-flex items-center gap-2 mt-2 px-3 py-1.5 bg-neutral-50 rounded-lg text-xs font-mono border border-neutral-200">
      {done ? (
        <div className="w-2 h-2 rounded-full bg-emerald-500" />
      ) : (
        <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
      )}
      <span className="text-neutral-700">{label}</span>
    </div>
  );
}
