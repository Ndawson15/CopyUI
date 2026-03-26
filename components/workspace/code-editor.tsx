"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { loader } from "@monaco-editor/react";
import type { Monaco, OnMount } from "@monaco-editor/react";
import { configureMonacoTypescript } from "@/lib/monaco-config";

const Monaco = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[12rem] w-full items-center justify-center bg-muted/30 p-8 text-sm text-muted-foreground">
      Loading editor…
    </div>
  ),
});

type CodeEditorProps = {
  value: string;
  onChange: (value: string) => void;
  path?: string;
  /** Default `typescript` (TSX). Use `html` for rendered preview markup. */
  language?: "typescript" | "html";
  readOnly?: boolean;
};

export function CodeEditor({
  value,
  onChange,
  path: pathProp,
  language = "typescript",
  readOnly = false,
}: CodeEditorProps) {
  const pathId = useId().replace(/:/g, "");
  const modelPath =
    pathProp ??
    (language === "html"
      ? `copyui/editor-${pathId}.html`
      : `copyui/editor-${pathId}.tsx`);
  const [monacoTheme, setMonacoTheme] = useState<"vs-dark" | "light">("light");

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () =>
      setMonacoTheme(mq.matches ? "vs-dark" : "light");
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  // Ensure TS worker gets JSX options even if the first model mounts before beforeMount runs.
  useEffect(() => {
    void loader.init().then((monaco: Monaco) => {
      configureMonacoTypescript(monaco);
    });
  }, []);

  const beforeMount = useCallback((monaco: Monaco) => {
    configureMonacoTypescript(monaco);
  }, []);

  const isHtml = language === "html";

  const editorOptions = useMemo(
    () => ({
      minimap: { enabled: false },
      fontSize: 13,
      scrollBeyondLastLine: false,
      wordWrap: "on" as const,
      tabSize: 2,
      automaticLayout: true,
      readOnly,
      domReadOnly: readOnly,
      padding: { top: 12, bottom: 12 },
      ...(language === "html"
        ? {
            formatOnPaste: true,
          }
        : {}),
    }),
    [readOnly, language],
  );

  const handleMount = useCallback<OnMount>(
    (editor) => {
      editor.updateOptions({ readOnly, domReadOnly: readOnly });
      if (language === "html") {
        window.requestAnimationFrame(() => {
          void editor
            .getAction("editor.action.formatDocument")
            ?.run()
            .catch(() => {});
        });
      }
      if (!readOnly) {
        editor.focus();
      }
    },
    [readOnly, language],
  );

  return (
    <div className="flex h-full min-h-[12rem] w-full min-w-0 flex-col overflow-hidden">
      <Monaco
        height="100%"
        language={isHtml ? "html" : "typescript"}
        path={modelPath}
        beforeMount={isHtml ? undefined : beforeMount}
        theme={monacoTheme}
        value={value}
        onMount={handleMount}
        onChange={(v) => {
          if (!readOnly) onChange(v ?? "");
        }}
        options={editorOptions}
        wrapperProps={{
          className:
            "pointer-events-auto min-h-0 min-w-0 flex-1 [&_.monaco-editor]:!pointer-events-auto [&_.monaco-mouse-cursor-text]:!pointer-events-auto",
        }}
      />
    </div>
  );
}
