"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Save,
} from "lucide-react";
import { Group, Panel } from "react-resizable-panels";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { CopyFormatDropdown } from "@/components/workspace/copy-format-dropdown";
import { HtmlPreviewFrame } from "@/components/preview/html-preview-frame";
import { JsxPreviewFrame } from "@/components/preview/jsx-preview-frame";
import { CodeEditor } from "@/components/workspace/code-editor";
import { EditorFormatToggle } from "@/components/workspace/editor-format-toggle";
import { formatJsx } from "@/lib/format-copy";
import { applyPreviewImgPlaceholders } from "@/lib/preview-img-placeholder";
import { preparePasteCode } from "@/lib/paste-code";
import { pushRecent, snippetLabelFromCode } from "@/lib/recents";
import { buildSnapshotSrcdoc } from "@/lib/snapshot-srcdoc";
import { PanelResizeSeparator } from "@/components/workspace/panel-resize-separator";
import { buildCssClipboard } from "@/lib/build-css-clipboard";
import { suggestComponentName } from "@/lib/suggest-component-name";
import { useDebouncedValue } from "@/lib/use-debounced-value";

export function UrlWorkspace() {
  const [urlInput, setUrlInput] = useState("example.com");
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [snapshotHtml, setSnapshotHtml] = useState<string | null>(null);
  const [finalUrl, setFinalUrl] = useState("");
  const [pageTitle, setPageTitle] = useState("");

  const [componentName, setComponentName] = useState("Sample");

  const [extractedCode, setExtractedCode] = useState("");
  const [extractError, setExtractError] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);

  const [lastHtml, setLastHtml] = useState("");
  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const [copyHint, setCopyHint] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  /** Bumps when a new snapshot loads so the iframe remounts (fixes stale srcDoc). */
  const [snapshotGeneration, setSnapshotGeneration] = useState(0);
  const [editorFormat, setEditorFormat] = useState<"jsx" | "html">("jsx");
  const debouncedHtml = useDebouncedValue(lastHtml, 250);

  const snapshotIframeRef = useRef<HTMLIFrameElement>(null);
  const htmlMirrorDirtyRef = useRef(false);
  /** After API extract, keep cleaned HTML until user edits JSX (iframe success would differ). */
  const lockCleanedHtmlRef = useRef(false);

  useEffect(() => {
    function onLoad(e: Event) {
      const detail = (e as CustomEvent<string>).detail;
      if (typeof detail === "string") {
        htmlMirrorDirtyRef.current = false;
        setExtractedCode(detail);
      }
    }
    window.addEventListener("copyui-load-url-code", onLoad);
    return () => window.removeEventListener("copyui-load-url-code", onLoad);
  }, []);

  const handleSelectHtml = useCallback(
    async (html: string) => {
      setExtracting(true);
      setExtractError(null);
      try {
        const res = await fetch("/api/html-to-jsx", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ html, componentName }),
        });
        const data = (await res.json()) as {
          jsx?: string;
          cleanedHtml?: string;
          error?: string;
        };
        if (!res.ok) {
          throw new Error(data.error ?? "Extraction failed");
        }
        if (!data.jsx) {
          throw new Error("No JSX returned");
        }
        htmlMirrorDirtyRef.current = false;
        lockCleanedHtmlRef.current = true;
        setExtractedCode(data.jsx);
        setLastHtml(data.cleanedHtml ?? "");
        setComponentName((prev) => {
          const suggested = suggestComponentName(
            data.cleanedHtml ?? "",
            pageTitle,
          );
          if (
            prev === "Sample" ||
            prev === "Extracted" ||
            prev === "UiBlock" ||
            !prev.trim()
          ) {
            return suggested;
          }
          return prev;
        });
        setEditorFormat("jsx");
        setRefreshTick((n) => n + 1);
      } catch (e) {
        setExtractError(e instanceof Error ? e.message : String(e));
      } finally {
        setExtracting(false);
      }
    },
    [componentName, pageTitle],
  );

  const { previewPreparedCode, prepError } = useMemo(() => {
    if (!extractedCode.trim()) {
      return {
        previewPreparedCode: "",
        prepError: null as string | null,
      };
    }
    try {
      return {
        previewPreparedCode: preparePasteCode(
          applyPreviewImgPlaceholders(extractedCode),
        ),
        prepError: null as string | null,
      };
    } catch (e) {
      return {
        previewPreparedCode: "",
        prepError: e instanceof Error ? e.message : String(e),
      };
    }
  }, [extractedCode]);

  const setExtractedCodeFromJsx = useCallback((next: string) => {
    htmlMirrorDirtyRef.current = false;
    lockCleanedHtmlRef.current = false;
    setExtractedCode(next);
  }, []);

  const setLastHtmlFromEditor = useCallback((next: string) => {
    htmlMirrorDirtyRef.current = true;
    setLastHtml(next);
  }, []);

  const handlePreviewHtmlCapture = useCallback(
    (payload: { html: string }) => {
      if (lockCleanedHtmlRef.current) return;
      if (!htmlMirrorDirtyRef.current) {
        setLastHtml(payload.html);
      }
    },
    [],
  );

  const srcdoc = useMemo(() => {
    if (!snapshotHtml || !finalUrl) return "";
    const base =
      finalUrl.endsWith("/") || finalUrl.endsWith("?") || finalUrl.endsWith("#")
        ? finalUrl
        : new URL("./", finalUrl).href;
    return buildSnapshotSrcdoc(snapshotHtml, base);
  }, [snapshotHtml, finalUrl]);

  useEffect(() => {
    function onMessage(ev: MessageEvent) {
      if (ev.source !== snapshotIframeRef.current?.contentWindow) return;
      if (!ev.data || ev.data.type !== "COPYUI_SNAPSHOT") return;
      const outerHTML =
        typeof ev.data.outerHTML === "string" ? ev.data.outerHTML : "";
      if (!outerHTML.trim()) return;
      void handleSelectHtml(outerHTML);
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [handleSelectHtml]);

  const loadPage = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    setSnapshotHtml(null);
    setFinalUrl("");
    setPageTitle("");
    setExtractedCode("");
    setExtractError(null);
    lockCleanedHtmlRef.current = false;
    setLastHtml("");
    setRuntimeError(null);
    setCopyHint(null);
    setRefreshTick((n) => n + 1);
    setEditorFormat("jsx");
    try {
      const res = await fetch("/api/fetch-page", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlInput.trim() }),
      });
      const data = (await res.json()) as {
        html?: string;
        title?: string;
        finalUrl?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error ?? "Request failed");
      }
      if (!data.html || !data.finalUrl) {
        throw new Error("Invalid response");
      }
      setSnapshotHtml(data.html);
      setFinalUrl(data.finalUrl);
      setPageTitle(data.title ?? "");
      setSnapshotGeneration((g) => g + 1);
    } catch (e) {
      setFetchError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [urlInput]);

  const handleCopyJsx = useCallback(async () => {
    if (!extractedCode.trim()) {
      setCopyHint("Extract JSX first by clicking a block in the snapshot.");
      window.setTimeout(() => setCopyHint(null), 2500);
      return;
    }
    try {
      const out = await formatJsx(extractedCode);
      await navigator.clipboard.writeText(out);
      pushRecent({
        mode: "url",
        code: out,
        label: snippetLabelFromCode(extractedCode),
        componentName: componentName.trim() || undefined,
        sourceUrl: finalUrl || undefined,
      });
      setCopyHint("Copied JSX to clipboard.");
      window.setTimeout(() => setCopyHint(null), 2500);
    } catch {
      await navigator.clipboard.writeText(extractedCode);
      pushRecent({
        mode: "url",
        code: extractedCode,
        label: snippetLabelFromCode(extractedCode),
        componentName: componentName.trim() || undefined,
        sourceUrl: finalUrl || undefined,
      });
      setCopyHint("Copied (unformatted).");
      window.setTimeout(() => setCopyHint(null), 2500);
    }
  }, [extractedCode, finalUrl, componentName]);

  const handleSaveToRecents = useCallback(async () => {
    if (!extractedCode.trim()) {
      setCopyHint("Nothing to save — extract JSX first.");
      window.setTimeout(() => setCopyHint(null), 2500);
      return;
    }
    try {
      const out = await formatJsx(extractedCode);
      pushRecent({
        mode: "url",
        code: out,
        label: snippetLabelFromCode(extractedCode),
        componentName: componentName.trim() || undefined,
        sourceUrl: finalUrl || undefined,
      });
      setCopyHint("Saved to Recents.");
      window.setTimeout(() => setCopyHint(null), 2500);
    } catch {
      pushRecent({
        mode: "url",
        code: extractedCode,
        label: snippetLabelFromCode(extractedCode),
        componentName: componentName.trim() || undefined,
        sourceUrl: finalUrl || undefined,
      });
      setCopyHint("Saved to Recents.");
      window.setTimeout(() => setCopyHint(null), 2500);
    }
  }, [extractedCode, finalUrl, componentName]);

  const handleCopyHtml = useCallback(async () => {
    if (!lastHtml) {
      setCopyHint("Nothing to copy yet — wait for preview.");
      window.setTimeout(() => setCopyHint(null), 2500);
      return;
    }
    await navigator.clipboard.writeText(lastHtml);
    setCopyHint("Copied HTML from preview.");
    window.setTimeout(() => setCopyHint(null), 2500);
  }, [lastHtml]);

  const handleCopyCss = useCallback(async () => {
    if (!extractedCode.trim() && !lastHtml.trim()) {
      setCopyHint("Extract JSX or open HTML to copy classes.");
      window.setTimeout(() => setCopyHint(null), 2500);
      return;
    }
    const text = buildCssClipboard(extractedCode, lastHtml);
    await navigator.clipboard.writeText(text);
    setCopyHint("Copied CSS class summary.");
    window.setTimeout(() => setCopyHint(null), 2500);
  }, [extractedCode, lastHtml]);

  return (
    <Group
      id="copyui-url-main"
      orientation="horizontal"
      className="min-h-[calc(100vh-8.5rem)] min-h-0 w-full flex-1"
      style={{ overflow: "visible" }}
    >
      <Panel
        id="url-snapshot"
        defaultSize="48%"
        minSize="18%"
        className="min-h-0 min-w-0"
      >
        <div className="flex h-full min-h-0 flex-col border-b border-border lg:border-b-0 lg:border-r">
          <div className="shrink-0 space-y-2 border-b border-border p-3">
            <form
              className="flex flex-col gap-1.5"
              onSubmit={(e) => {
                e.preventDefault();
                if (!loading) void loadPage();
              }}
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="min-w-0 flex-1 space-y-1">
                  <label
                    htmlFor="copyui-page-url"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Page URL
                  </label>
                  <Input
                    id="copyui-page-url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="noahdawson.com, www.example.com, or https://…"
                    autoComplete="url"
                    enterKeyHint="go"
                  />
                </div>
                <div className="flex w-full flex-col gap-1 sm:w-44">
                  <div className="flex items-center gap-1">
                    <label
                      htmlFor="copyui-component-name"
                      className="text-xs font-medium text-muted-foreground"
                    >
                      Component name
                    </label>
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <button
                            type="button"
                            className={cn(
                              "inline-flex size-4 shrink-0 items-center justify-center rounded-full",
                              "border border-muted-foreground/25 bg-muted/40 text-[10px] font-semibold leading-none text-muted-foreground",
                              "hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:outline-none",
                            )}
                            aria-label="About component name"
                          >
                            ?
                          </button>
                        }
                      />
                      <TooltipContent side="top" className="max-w-[min(18rem,calc(100vw-2rem))]">
                        Suggested from the page heading or title after each
                        extract. Change it anytime.
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <Input
                    id="copyui-component-name"
                    value={componentName}
                    onChange={(e) => setComponentName(e.target.value)}
                    placeholder="HeroBlock"
                    autoComplete="off"
                    className={cn(
                      "placeholder:text-muted-foreground/45",
                      componentName === "Sample" &&
                        "text-muted-foreground/70",
                    )}
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full sm:mb-0 sm:w-auto"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />
                      Scanning…
                    </>
                  ) : (
                    "Scan page"
                  )}
                </Button>
              </div>
            </form>
            {pageTitle ? (
              <p
                className="truncate text-xs text-muted-foreground"
                title={pageTitle}
              >
                {pageTitle}
              </p>
            ) : null}
            {fetchError ? (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertTitle>Could not load page</AlertTitle>
                <AlertDescription>{fetchError}</AlertDescription>
              </Alert>
            ) : null}
            <p className="text-[11px] leading-snug text-muted-foreground">
              Hover the snapshot, then click a block to extract it. Use{" "}
              <span className="font-medium text-foreground">Select main component</span>{" "}
              on the outline or{" "}
              <span className="font-medium text-foreground">Shift+click</span>.
            </p>
          </div>
          <div className="min-h-0 flex-1 p-3">
            {loading ? (
              <div className="space-y-2">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-[320px] w-full" />
              </div>
            ) : srcdoc ? (
              <iframe
                key={`snapshot-${snapshotGeneration}-${finalUrl}`}
                ref={snapshotIframeRef}
                title="Page snapshot"
                className="h-full min-h-[200px] w-full rounded-md border border-border bg-background"
                sandbox="allow-scripts allow-same-origin"
                srcDoc={srcdoc}
              />
            ) : (
              <div className="flex h-full min-h-[200px] items-center justify-center rounded-md border border-dashed border-border bg-muted/20 p-6 text-center text-sm text-muted-foreground">
                Enter a URL and scan the page. When the snapshot loads, hover and
                click blocks to extract JSX.
              </div>
            )}
          </div>
        </div>
      </Panel>
      <PanelResizeSeparator
        variant="column"
        aria-label="Resize snapshot and extraction panels"
      />
      <Panel
        id="url-right"
        defaultSize="52%"
        minSize="25%"
        className="min-h-0 min-w-0"
      >
        <div className="flex h-full min-h-0 flex-col">
          <div className="flex shrink-0 flex-col gap-2 border-b border-border px-3 py-2">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Extracted component
                </p>
                <span className="block truncate text-sm font-semibold text-foreground">
                  {componentName.trim() || "—"}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <CopyFormatDropdown
                  jsxBusy={extracting}
                  canCopyJsx={!!extractedCode.trim()}
                  canCopyHtml={!!lastHtml.trim()}
                  canCopyCss={!!extractedCode.trim() || !!lastHtml.trim()}
                  onCopyJsx={() => void handleCopyJsx()}
                  onCopyHtml={() => void handleCopyHtml()}
                  onCopyCss={() => void handleCopyCss()}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void handleSaveToRecents()}
                  disabled={extracting || !extractedCode.trim()}
                >
                  <Save className="mr-1.5 size-3.5" aria-hidden />
                  Save
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setRefreshTick((n) => n + 1)}
                >
                  <RefreshCw className="mr-1.5 size-3.5" aria-hidden />
                  Refresh preview
                </Button>
              </div>
            </div>
            {extractedCode.trim() && !extractError ? (
              <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50/90 px-3 py-2 text-sm text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-50">
                <CheckCircle2
                  className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-hidden
                />
                <span className="font-medium">Cleaned + ready to copy</span>
              </div>
            ) : null}
          </div>
          {extracting ? (
            <div className="flex items-center gap-2 border-b border-border px-3 py-2 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
              Converting selection to JSX…
            </div>
          ) : null}
          {extractError ? (
            <div className="border-b border-border px-3 py-2">
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertTitle>Extraction</AlertTitle>
                <AlertDescription>{extractError}</AlertDescription>
              </Alert>
            </div>
          ) : null}
          {copyHint ? (
            <p className="border-b border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              {copyHint}
            </p>
          ) : null}
          <Group
            id="copyui-url-editor-preview"
            orientation="vertical"
            className="min-h-0 flex-1"
            style={{ overflow: "visible" }}
          >
            <Panel
              id="url-editor"
              defaultSize="52%"
              minSize="18%"
              className="min-h-0"
            >
              <div className="flex h-full min-h-0 flex-col border-b border-border">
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
                            ? "copyui-url.html"
                            : "copyui-url.tsx"
                        }
                        language={
                          editorFormat === "html" ? "html" : "typescript"
                        }
                        value={
                          editorFormat === "html"
                            ? lastHtml ||
                              "<!-- Pick a block in the page preview to fill this. -->"
                            : extractedCode
                        }
                        onChange={
                          editorFormat === "html"
                            ? setLastHtmlFromEditor
                            : setExtractedCodeFromJsx
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>
            </Panel>
            <PanelResizeSeparator
              variant="row"
              aria-label="Resize editor and preview"
            />
            <Panel
              id="url-preview-inner"
              defaultSize="48%"
              minSize="20%"
              className="min-h-0"
            >
              <div className="flex h-full min-h-0 flex-col gap-2 p-3">
                <div className="text-xs font-medium text-muted-foreground">
                  Preview
                </div>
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
            </Panel>
          </Group>
        </div>
      </Panel>
    </Group>
  );
}
