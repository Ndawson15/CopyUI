"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, RefreshCw, Save } from "lucide-react";
import { Group, Panel } from "react-resizable-panels";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { HtmlPreviewFrame } from "@/components/preview/html-preview-frame";
import { JsxPreviewFrame } from "@/components/preview/jsx-preview-frame";
import { CodeEditor } from "@/components/workspace/code-editor";
import { EditorFormatToggle } from "@/components/workspace/editor-format-toggle";
import { formatJsx } from "@/lib/format-copy";
import { applyPreviewImgPlaceholders } from "@/lib/preview-img-placeholder";
import { preparePasteCode } from "@/lib/paste-code";
import {
  defaultExportNameFromCode,
  pushRecent,
  snippetLabelFromCode,
} from "@/lib/recents";
import { CopyFormatDropdown } from "@/components/workspace/copy-format-dropdown";
import { PanelResizeSeparator } from "@/components/workspace/panel-resize-separator";
import { buildCssClipboard } from "@/lib/build-css-clipboard";
import { useDebouncedValue } from "@/lib/use-debounced-value";

const DEFAULT_CODE = `export default function Card() {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-gray-900">Title</h3>
      <p className="text-sm text-gray-500">Description text</p>
      <button
        type="button"
        className="mt-4 rounded-md bg-black px-4 py-2 text-sm text-white"
      >
        Get started
      </button>
    </div>
  );
}
`;

export function PasteWorkspace() {
  const [code, setCode] = useState(DEFAULT_CODE);
  const debounced = useDebouncedValue(code, 400);

  const htmlMirrorDirtyRef = useRef(false);

  useEffect(() => {
    function onLoad(e: Event) {
      const detail = (e as CustomEvent<string>).detail;
      if (typeof detail === "string") {
        htmlMirrorDirtyRef.current = false;
        setCode(detail);
      }
    }
    window.addEventListener("copyui-load-paste", onLoad);
    return () => window.removeEventListener("copyui-load-paste", onLoad);
  }, []);
  const [lastHtml, setLastHtml] = useState("");
  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const [copyHint, setCopyHint] = useState<string | null>(null);

  const { previewPreparedCode, prepError } = useMemo(() => {
    try {
      return {
        previewPreparedCode: preparePasteCode(
          applyPreviewImgPlaceholders(debounced),
        ),
        prepError: null as string | null,
      };
    } catch (e) {
      return {
        previewPreparedCode: "",
        prepError: e instanceof Error ? e.message : String(e),
      };
    }
  }, [debounced]);

  const setCodeFromJsx = useCallback((next: string) => {
    htmlMirrorDirtyRef.current = false;
    setCode(next);
  }, []);

  const setLastHtmlFromEditor = useCallback((next: string) => {
    htmlMirrorDirtyRef.current = true;
    setLastHtml(next);
  }, []);

  const handlePreviewHtmlCapture = useCallback(
    (payload: { html: string }) => {
      if (!htmlMirrorDirtyRef.current) {
        setLastHtml(payload.html);
      }
    },
    [],
  );

  const handleCopyJsx = useCallback(async () => {
    try {
      const out = await formatJsx(code);
      await navigator.clipboard.writeText(out);
      pushRecent({
        mode: "paste",
        code: out,
        label: snippetLabelFromCode(code),
        componentName: defaultExportNameFromCode(code) ?? undefined,
      });
      setCopyHint("Copied JSX to clipboard.");
      window.setTimeout(() => setCopyHint(null), 2500);
    } catch {
      await navigator.clipboard.writeText(code);
      pushRecent({
        mode: "paste",
        code,
        label: snippetLabelFromCode(code),
        componentName: defaultExportNameFromCode(code) ?? undefined,
      });
      setCopyHint("Copied (unformatted).");
      window.setTimeout(() => setCopyHint(null), 2500);
    }
  }, [code]);

  const handleSaveToRecents = useCallback(async () => {
    if (!code.trim()) {
      setCopyHint("Nothing to save.");
      window.setTimeout(() => setCopyHint(null), 2500);
      return;
    }
    try {
      const out = await formatJsx(code);
      pushRecent({
        mode: "paste",
        code: out,
        label: snippetLabelFromCode(code),
        componentName: defaultExportNameFromCode(code) ?? undefined,
      });
      setCopyHint("Saved to Recents.");
      window.setTimeout(() => setCopyHint(null), 2500);
    } catch {
      pushRecent({
        mode: "paste",
        code,
        label: snippetLabelFromCode(code),
        componentName: defaultExportNameFromCode(code) ?? undefined,
      });
      setCopyHint("Saved to Recents.");
      window.setTimeout(() => setCopyHint(null), 2500);
    }
  }, [code]);

  const handleCopyHtml = useCallback(async () => {
    if (!lastHtml) {
      setCopyHint("Nothing to copy yet — fix errors and wait for preview.");
      window.setTimeout(() => setCopyHint(null), 2500);
      return;
    }
    await navigator.clipboard.writeText(lastHtml);
    setCopyHint("Copied HTML from preview.");
    window.setTimeout(() => setCopyHint(null), 2500);
  }, [lastHtml]);

  const handleCopyCss = useCallback(async () => {
    if (!code.trim() && !lastHtml.trim()) {
      setCopyHint("Add JSX or HTML to copy classes.");
      window.setTimeout(() => setCopyHint(null), 2500);
      return;
    }
    const text = buildCssClipboard(code, lastHtml);
    await navigator.clipboard.writeText(text);
    setCopyHint("Copied CSS class summary.");
    window.setTimeout(() => setCopyHint(null), 2500);
  }, [code, lastHtml]);

  const [refreshTick, setRefreshTick] = useState(0);
  const [editorFormat, setEditorFormat] = useState<"jsx" | "html">("jsx");
  const debouncedHtml = useDebouncedValue(lastHtml, 250);

  return (
    <Group
      id="copyui-paste-main"
      orientation="horizontal"
      className="min-h-[calc(100vh-8.5rem)] min-h-0 w-full flex-1"
      style={{ overflow: "visible" }}
    >
      <Panel
        id="paste-editor"
        defaultSize="52%"
        minSize="22%"
        className="min-h-0 min-w-0"
      >
        <div className="flex h-full min-h-0 flex-col border-b border-border lg:border-b-0 lg:border-r">
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-3 py-2">
            <span className="text-xs font-medium text-muted-foreground">
              Editor
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <CopyFormatDropdown
                canCopyJsx={!!code.trim()}
                canCopyHtml={!!lastHtml.trim()}
                canCopyCss={!!code.trim() || !!lastHtml.trim()}
                onCopyJsx={handleCopyJsx}
                onCopyHtml={handleCopyHtml}
                onCopyCss={handleCopyCss}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleSaveToRecents}
                disabled={!code.trim()}
              >
                <Save className="mr-1.5 size-3.5" aria-hidden />
                Save
              </Button>
            </div>
          </div>
          <div className="flex min-h-0 flex-1 flex-col gap-0">
            <EditorFormatToggle
              value={editorFormat}
              onValueChange={setEditorFormat}
              className="mx-3 mt-2 shrink-0"
            />
            <div className="flex min-h-0 flex-1 flex-col px-3 pb-3 pt-2">
              <div className="h-full min-h-0 w-full flex-1 overflow-hidden">
                <CodeEditor
                  key={editorFormat}
                  path={
                    editorFormat === "html"
                      ? "copyui-paste.html"
                      : "copyui-paste.tsx"
                  }
                  language={
                    editorFormat === "html" ? "html" : "typescript"
                  }
                  value={
                    editorFormat === "html"
                      ? lastHtml ||
                        "<!-- Preview once to capture rendered HTML. -->"
                      : code
                  }
                  onChange={
                    editorFormat === "html"
                      ? setLastHtmlFromEditor
                      : setCodeFromJsx
                  }
                />
              </div>
            </div>
          </div>
          {copyHint ? (
            <p className="border-t border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              {copyHint}
            </p>
          ) : null}
        </div>
      </Panel>
      <PanelResizeSeparator
        variant="column"
        aria-label="Resize editor and preview"
      />
      <Panel
        id="paste-preview"
        defaultSize="48%"
        minSize="22%"
        className="min-h-0 min-w-0"
      >
        <div className="flex h-full min-h-0 flex-col">
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-3 py-2">
            <span className="text-xs font-medium text-muted-foreground">
              Preview
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setRefreshTick((n) => n + 1)}
            >
              <RefreshCw className="mr-1.5 size-3.5" aria-hidden />
              Refresh
            </Button>
          </div>
          <div className="flex min-h-0 flex-1 flex-col gap-3 p-3">
            {prepError && editorFormat === "jsx" ? (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertTitle>Code</AlertTitle>
                <AlertDescription>{prepError}</AlertDescription>
              </Alert>
            ) : null}
            {runtimeError && !prepError && editorFormat === "jsx" ? (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertTitle>Preview</AlertTitle>
                <AlertDescription>{runtimeError}</AlertDescription>
              </Alert>
            ) : null}
            <div className="min-h-0 flex-1">
              {editorFormat === "html" ? (
                <HtmlPreviewFrame
                  html={debouncedHtml}
                  refreshNonce={refreshTick}
                />
              ) : (
                <JsxPreviewFrame
                  preparedCode={previewPreparedCode}
                  refreshNonce={refreshTick}
                  onError={(msg) => setRuntimeError(msg)}
                  onSuccess={handlePreviewHtmlCapture}
                />
              )}
            </div>
          </div>
        </div>
      </Panel>
    </Group>
  );
}
