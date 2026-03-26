"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PasteWorkspace } from "@/components/workspace/paste-workspace";
import { RecentsDialog } from "@/components/workspace/recents-dialog";
import { UrlWorkspace } from "@/components/workspace/url-workspace";

export function Workspace() {
  const [tab, setTab] = useState("paste");

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Tabs
        value={tab}
        onValueChange={setTab}
        className="flex min-h-0 flex-1 flex-col gap-0"
      >
        <div className="flex shrink-0 flex-col gap-2 border-b border-border px-4 py-2 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <TabsList className="grid w-full max-w-md grid-cols-2 sm:w-auto">
            <TabsTrigger
              value="paste"
              title="Paste React or JSX and preview it in a sandboxed iframe."
            >
              Paste code
            </TabsTrigger>
            <TabsTrigger
              value="url"
              title="Load a page snapshot, hover to outline blocks, click to extract HTML as JSX."
            >
              Extract from URL
            </TabsTrigger>
          </TabsList>
          <div className="flex justify-end sm:justify-start">
            <RecentsDialog onSwitchTab={setTab} />
          </div>
        </div>
        <TabsContent
          value="paste"
          className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden data-[state=inactive]:hidden"
        >
          <PasteWorkspace />
        </TabsContent>
        <TabsContent
          value="url"
          className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden data-[state=inactive]:hidden"
        >
          <UrlWorkspace />
        </TabsContent>
      </Tabs>
    </div>
  );
}
