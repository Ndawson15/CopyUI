"use client";

import { cn } from "@/lib/utils";

export type EditorFormat = "jsx" | "html";

type Props = {
  value: EditorFormat;
  onValueChange: (v: EditorFormat) => void;
  className?: string;
};

/** Segmented control (not nested `Tabs`) so it works inside the workspace tab strip without hydration issues. */
export function EditorFormatToggle({
  value,
  onValueChange,
  className,
}: Props) {
  return (
    <div
      className={cn(
        "flex h-8 w-fit shrink-0 items-center gap-0.5 rounded-lg bg-muted p-0.5",
        className,
      )}
      role="tablist"
      aria-label="Editor format"
    >
      <button
        type="button"
        role="tab"
        aria-selected={value === "jsx"}
        className={cn(
          "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
          value === "jsx"
            ? "bg-background text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground",
        )}
        onClick={() => onValueChange("jsx")}
      >
        JSX
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={value === "html"}
        className={cn(
          "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
          value === "html"
            ? "bg-background text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground",
        )}
        onClick={() => onValueChange("html")}
      >
        HTML
      </button>
    </div>
  );
}
