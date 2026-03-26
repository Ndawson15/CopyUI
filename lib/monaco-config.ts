import type { Monaco } from "@monaco-editor/react";

/**
 * Configure Monaco’s TS/JS workers for TSX in the browser. Call from `beforeMount`
 * and/or after `loader.init()` so diagnostics match a typical React + TSX project.
 */
export function configureMonacoTypescript(monaco: Monaco): void {
  const { typescript } = monaco.languages;

  typescript.typescriptDefaults.setCompilerOptions({
    target: typescript.ScriptTarget.ESNext,
    allowNonTsExtensions: true,
    allowJs: true,
    moduleResolution: typescript.ModuleResolutionKind.NodeJs,
    module: typescript.ModuleKind.ESNext,
    noEmit: true,
    esModuleInterop: true,
    allowSyntheticDefaultImports: true,
    isolatedModules: true,
    jsx: typescript.JsxEmit.React,
    reactNamespace: "React",
    skipLibCheck: true,
  });

  typescript.javascriptDefaults.setCompilerOptions({
    target: typescript.ScriptTarget.ESNext,
    allowNonTsExtensions: true,
    allowJs: true,
    jsx: typescript.JsxEmit.React,
  });

  const reactShim = `
declare namespace JSX {
  interface IntrinsicElements {
    [elemName: string]: any;
  }
}
declare const React: {
  createElement: (type: any, props?: any, ...children: any[]) => any;
  Fragment: any;
};
`;
  typescript.typescriptDefaults.addExtraLib(
    reactShim,
    "file:///node_modules/@types/copyui-react-shim.d.ts",
  );

  typescript.typescriptDefaults.setDiagnosticsOptions({
    diagnosticCodesToIgnore: [
      17004, // JSX flag false positive when the TS worker lags behind compiler options
    ],
  });
}
