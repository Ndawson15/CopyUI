"use client";

import { ChevronDown } from "lucide-react";
import { Menu } from "@base-ui/react/menu";
import { cn } from "@/lib/utils";

export type CopyFormat = "jsx" | "html" | "css";

type Props = {
  disabled?: boolean;
  canCopyJsx: boolean;
  canCopyHtml: boolean;
  canCopyCss: boolean;
  onCopyJsx: () => void | Promise<void>;
  onCopyHtml: () => void | Promise<void>;
  onCopyCss: () => void | Promise<void>;
  /** e.g. disable JSX row while extracting */
  jsxBusy?: boolean;
};

export function CopyFormatDropdown({
  disabled,
  canCopyJsx,
  canCopyHtml,
  canCopyCss,
  onCopyJsx,
  onCopyHtml,
  onCopyCss,
  jsxBusy,
}: Props) {
  const run = (fn: () => void | Promise<void>) => {
    void Promise.resolve(fn()).catch(() => {});
  };

  return (
    <Menu.Root>
      <Menu.Trigger
        disabled={disabled}
        className={cn(
          "inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-transparent bg-secondary px-2.5 text-sm font-medium text-secondary-foreground",
          "hover:bg-secondary/80 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
          "disabled:pointer-events-none disabled:opacity-50",
          "data-[popup-open]:bg-secondary",
        )}
      >
        Copy
        <ChevronDown className="size-3.5 opacity-70" aria-hidden />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="bottom" align="end" sideOffset={4} className="z-50">
          <Menu.Popup
            className={cn(
              "min-w-[10rem] overflow-hidden rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md",
              "data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95",
              "data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            )}
          >
            <Menu.Item
              disabled={!canCopyJsx || jsxBusy}
              onClick={() => run(onCopyJsx)}
              className={cn(
                "cursor-pointer rounded-md px-2.5 py-1.5 text-sm outline-none select-none",
                "data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground",
                "data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
              )}
            >
              JSX
            </Menu.Item>
            <Menu.Item
              disabled={!canCopyHtml}
              onClick={() => run(onCopyHtml)}
              className={cn(
                "cursor-pointer rounded-md px-2.5 py-1.5 text-sm outline-none select-none",
                "data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground",
                "data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
              )}
            >
              HTML
            </Menu.Item>
            <Menu.Item
              disabled={!canCopyCss}
              onClick={() => run(onCopyCss)}
              className={cn(
                "cursor-pointer rounded-md px-2.5 py-1.5 text-sm outline-none select-none",
                "data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground",
                "data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
              )}
            >
              CSS (classes)
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
