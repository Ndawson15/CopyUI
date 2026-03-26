"use client";

import { useCallback, useEffect, useRef } from "react";

type JsxPreviewFrameProps = {
  preparedCode: string;
  /** Increment to re-send the same code (refresh preview). */
  refreshNonce?: number;
  onError: (message: string | null) => void;
  onSuccess: (payload: { html: string }) => void;
};

export function JsxPreviewFrame({
  preparedCode,
  refreshNonce = 0,
  onError,
  onSuccess,
}: JsxPreviewFrameProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const send = useCallback((payload: string) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage({ type: "COPYUI_RENDER", code: payload }, "*");
  }, []);

  useEffect(() => {
    function onMessage(ev: MessageEvent) {
      if (ev.source !== iframeRef.current?.contentWindow) return;
      const d = ev.data;
      if (!d || typeof d.type !== "string") return;
      if (d.type === "COPYUI_ERROR") {
        onError(typeof d.message === "string" ? d.message : "Preview error");
      }
      if (d.type === "COPYUI_SUCCESS") {
        onError(null);
        onSuccess({
          html: typeof d.html === "string" ? d.html : "",
        });
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onError, onSuccess]);

  useEffect(() => {
    const t = window.setTimeout(() => send(preparedCode), 80);
    return () => window.clearTimeout(t);
  }, [preparedCode, refreshNonce, send]);

  return (
    <iframe
      ref={iframeRef}
      title="Component preview"
      className="h-full min-h-[280px] w-full flex-1 rounded-md border border-border bg-background"
      sandbox="allow-scripts allow-same-origin"
      src="/copyui-preview.html"
      onLoad={() => send(preparedCode)}
    />
  );
}
