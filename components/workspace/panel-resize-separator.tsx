import type { ComponentProps } from "react";
import { ArrowLeftRight } from "lucide-react";
import { Separator } from "react-resizable-panels";
import { cn } from "@/lib/utils";

type Props = ComponentProps<typeof Separator> & {
  /**
   * `column` — vertical bar between side-by-side panels (drag left/right).
   * `row` — horizontal bar between stacked panels (drag up/down).
   */
  variant: "column" | "row";
};

export function PanelResizeSeparator({
  variant,
  className,
  ...rest
}: Props) {
  return (
    <Separator
      className={cn(
        /* Above panel siblings (z-auto), below dialogs/overlays (z-50 in this app) */
        "relative z-10 flex shrink-0 items-center justify-center overflow-visible bg-black",
        variant === "column" ? "w-1.5 cursor-col-resize" : "h-1.5 w-full cursor-row-resize",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400",
        className,
      )}
      {...rest}
    >
      <span
        className="pointer-events-none relative flex select-none items-center justify-center rounded-full border border-zinc-600 bg-zinc-900 px-2 py-1 text-zinc-100 shadow-md ring-1 ring-black/20"
        aria-hidden
      >
        <ArrowLeftRight
          className={cn(
            "size-3 shrink-0",
            variant === "row" && "rotate-90",
          )}
          strokeWidth={2}
          aria-hidden
        />
      </span>
    </Separator>
  );
}
