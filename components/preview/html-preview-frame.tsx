"use client";

import { useMemo } from "react";
import { buildHtmlPreviewSrcdoc } from "@/lib/html-preview-srcdoc";

type HtmlPreviewFrameProps = {
  html: string;
  /** Increment to force iframe remount (refresh). */
  refreshNonce?: number;
};

export function HtmlPreviewFrame({
  html,
  refreshNonce = 0,
}: HtmlPreviewFrameProps) {
  const srcdoc = useMemo(() => buildHtmlPreviewSrcdoc(html), [html]);

  return (
    <iframe
      key={refreshNonce}
      title="HTML preview"
      className="h-full min-h-[280px] w-full flex-1 rounded-md border border-border bg-background"
      sandbox="allow-scripts allow-same-origin"
      srcDoc={srcdoc}
    />
  );
}
