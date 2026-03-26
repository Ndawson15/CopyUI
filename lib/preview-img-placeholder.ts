/**
 * Rewrites <img> src values in JSX source so the sandbox preview can show a
 * local placeholder instead of broken root-relative or relative URLs.
 * Editor / clipboard code stays unchanged — only use this for iframe preview.
 */
const PLACEHOLDER = "/copyui-image-placeholder.svg";

function shouldReplaceSrc(raw: string): boolean {
  const s = raw.trim();
  if (!s) return true;
  if (s.startsWith("data:") || s.startsWith("blob:")) return false;
  if (/^https?:\/\//i.test(s)) return false;
  if (s.startsWith("//")) return false;
  if (s === PLACEHOLDER || s.endsWith("/copyui-image-placeholder.svg"))
    return false;
  return true;
}

function rewriteSrcInImgTag(tag: string): string {
  let out = tag;

  out = out.replace(
    /\bsrc\s*=\s*(["'])([^"']*)\1/gi,
    (full, q: string, url: string) => {
      if (!shouldReplaceSrc(url)) return full;
      return `src=${q}${PLACEHOLDER}${q}`;
    },
  );

  out = out.replace(
    /\bsrc\s*=\s*\{\s*(["'])([^"']*)\1\s*\}/gi,
    (full, q: string, url: string) => {
      if (!shouldReplaceSrc(url)) return full;
      return `src={${q}${PLACEHOLDER}${q}}`;
    },
  );

  out = out.replace(/\bsrc\s*=\s*\{\s*`([^`]*)`\s*\}/gi, (full, url: string) => {
    if (!shouldReplaceSrc(url)) return full;
    return `src={\`${PLACEHOLDER}\`}`;
  });

  return out;
}

/**
 * Applies placeholder src to <img> tags whose URLs won't resolve in the preview iframe.
 */
export function applyPreviewImgPlaceholders(jsxSource: string): string {
  return jsxSource.replace(/<img\b[\s\S]*?(?:\/>|>)/gi, rewriteSrcInImgTag);
}
