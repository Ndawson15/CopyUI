/**
 * Prepare pasted JSX/TSX for the sandbox iframe (Babel + new Function).
 * Requires a default export component.
 */
export function preparePasteCode(code: string): string {
  let s = code.trim();
  if (!s) {
    throw new Error("Paste some code to preview.");
  }
  if (/^\s*import\s/m.test(s)) {
    throw new Error("Imports are not supported in the MVP preview.");
  }
  if (/\bimport\s*\(/.test(s)) {
    throw new Error("Dynamic imports are not supported.");
  }

  const exportDefaultFn = /export\s+default\s+function\s+(\w+)\s*\(/.exec(s);
  if (exportDefaultFn) {
    const name = exportDefaultFn[1];
    s = s.replace(/export\s+default\s+function\s+(\w+)/, "function $1");
    s += `\nconst __CopyUiDefault = ${name};`;
    return stripOtherExports(s);
  }

  if (/export\s+default\s+/.test(s)) {
    s = s.replace(/export\s+default\s+/, "const __CopyUiDefault = ");
    s = s.replace(/export\s+function\s+/g, "function ");
    s = s.replace(/export\s+const\s+/g, "const ");
    return stripOtherExports(s);
  }

  throw new Error(
    "Add a default export, e.g. export default function Component() { ... }",
  );
}

/** Remove stray `export` keywords (not `export default`) for sandbox eval. */
function stripOtherExports(src: string): string {
  return src.replace(/^(\s*)export\s+(?!default\b)/gm, "$1");
}
