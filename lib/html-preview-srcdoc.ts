/**
 * Build a sandboxed srcdoc for raw HTML preview (Tailwind v4 browser build for class utilities).
 * Fragments are wrapped in a centered, padded shell so markup reads as a page, not a raw text blob.
 */
const PREVIEW_BASE_STYLES = `
html { font-size: 16px; -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility; }
body { margin: 0; min-height: 100vh; background: #fafafa; color: #0f172a; }
@media (prefers-color-scheme: dark) {
  body { background: #0a0a0a; color: #f1f5f9; }
}
.copyui-html-preview-root {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  max-width: min(72rem, 100vw);
  margin-left: auto;
  margin-right: auto;
  padding: clamp(1.25rem, 4vw, 2.5rem);
  min-height: 100vh;
  line-height: 1.6;
  font-family: ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
}
.copyui-html-preview-root > * {
  flex: 0 0 auto;
  max-width: 100%;
}
.copyui-html-preview-root, .copyui-html-preview-root * { box-sizing: border-box; }
.copyui-html-preview-root img, .copyui-html-preview-root video, .copyui-html-preview-root canvas {
  max-width: 100%;
  height: auto;
}
`.trim();

function injectBaseStylesIntoFullDocument(doc: string): string {
  const styleTag = `<style id="copyui-html-preview-base">${PREVIEW_BASE_STYLES}</style>`;
  if (/<head[^>]*>/i.test(doc)) {
    return doc.replace(/<head[^>]*>/i, (m) => `${m}${styleTag}`);
  }
  if (/<html[^>]*>/i.test(doc)) {
    return doc.replace(
      /<html[^>]*>/i,
      (m) => `${m}<head><meta charset="utf-8"/>${styleTag}</head>`,
    );
  }
  return doc;
}

export function buildHtmlPreviewSrcdoc(html: string): string {
  const t = html.trim();
  if (!t) {
    return `<!DOCTYPE html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><style>${PREVIEW_BASE_STYLES}</style></head><body><div class="copyui-html-preview-root" style="display:flex;align-items:center;justify-content:center;min-height:100vh"><p style="margin:0;text-align:center;color:#64748b">No HTML in the editor yet.</p></div></body></html>`;
  }
  if (/^<!DOCTYPE/i.test(t) || /^<html[\s>]/i.test(t)) {
    const withTailwind = /<script[^>]*@tailwindcss\/browser/i.test(t)
      ? t
      : t.replace(
          /<head[^>]*>/i,
          (m) =>
            `${m}<script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>`,
        );
    return injectBaseStylesIntoFullDocument(withTailwind);
  }
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script><style>${PREVIEW_BASE_STYLES}</style></head><body><div class="copyui-html-preview-root">${t}</div></body></html>`;
}
