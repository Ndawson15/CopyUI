"use client";

import { useCallback, useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  deleteRecent,
  loadRecents,
  snippetDisplayName,
  type RecentSnippet,
} from "@/lib/recents";

type RecentsDialogProps = {
  onSwitchTab: (tab: string) => void;
};

export function RecentsDialog({ onSwitchTab }: RecentsDialogProps) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<RecentSnippet[]>([]);

  const refresh = useCallback(() => {
    setItems(loadRecents());
  }, []);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) refresh();
      }}
    >
      <DialogTrigger
        render={<Button type="button" variant="outline" size="sm" />}
      >
        Recents
      </DialogTrigger>
      <DialogContent className="max-w-lg sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Recent snippets</DialogTitle>
          <DialogDescription>
            Stored in this browser only. Load into the editor or remove from the
            list.
          </DialogDescription>
        </DialogHeader>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nothing saved yet. Use Save or Copy (JSX / HTML / CSS) in Playground
            or Extract from URL to add an entry.
          </p>
        ) : (
          <ScrollArea className="max-h-[min(60vh,420px)] pr-3">
            <ul className="space-y-2">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-2 rounded-lg border border-border p-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="truncate text-sm font-medium">
                      {snippetDisplayName(item)}
                    </p>
                    <p
                      className="truncate text-xs text-muted-foreground"
                      title={
                        item.mode === "url" && item.sourceUrl
                          ? item.sourceUrl
                          :                         item.mode === "paste"
                            ? "Playground"
                            : undefined
                      }
                    >
                      {item.mode === "url" && item.sourceUrl
                        ? item.sourceUrl
                        : item.mode === "url"
                          ? "From URL"
                          : "Playground"}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center justify-end gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        if (item.mode === "paste") {
                          onSwitchTab("paste");
                          window.dispatchEvent(
                            new CustomEvent("copyui-load-paste", {
                              detail: item.code,
                            }),
                          );
                        } else {
                          onSwitchTab("url");
                          window.dispatchEvent(
                            new CustomEvent("copyui-load-url-code", {
                              detail: item.code,
                            }),
                          );
                        }
                        setOpen(false);
                      }}
                    >
                      Load
                    </Button>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      className="text-muted-foreground"
                      onClick={() => {
                        deleteRecent(item.id);
                        refresh();
                      }}
                      aria-label="Delete snippet"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </ScrollArea>
        )}
      </DialogContent>
    </Dialog>
  );
}
