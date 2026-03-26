/**
 * Collects unique Tailwind / utility class tokens from HTML `class` and JSX `className`
 * for a lightweight "CSS" clipboard export (comment + class list).
 */
function splitClasses(raw: string): string[] {
  return raw
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function addFromClassAttr(source: string, set: Set<string>, attr: "class" | "className") {
  const re =
    attr === "class"
      ? /\bclass\s*=\s*(["'])([^"']*)\1/gi
      : /\bclassName\s*=\s*(["'])([^"']*)\1/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(source))) {
    for (const c of splitClasses(m[2] ?? "")) {
      set.add(c);
    }
  }
}

function addFromClassNameTemplateLiterals(jsx: string, set: Set<string>) {
  const re = /\bclassName\s*=\s*\{\s*`([^`]*)`\s*\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(jsx))) {
    for (const c of splitClasses(m[1] ?? "")) {
      set.add(c);
    }
  }
}

function addFromClassNameBraces(jsx: string, set: Set<string>) {
  const re = /\bclassName\s*=\s*\{\s*(["'])([^"']*)\1\s*\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(jsx))) {
    for (const c of splitClasses(m[2] ?? "")) {
      set.add(c);
    }
  }
}

/**
 * Builds a CSS-oriented clipboard string: comment block + deduplicated class tokens.
 */
export function buildCssClipboard(jsx: string, html: string): string {
  const set = new Set<string>();
  if (html.trim()) {
    addFromClassAttr(html, set, "class");
  }
  if (jsx.trim()) {
    addFromClassAttr(jsx, set, "className");
    addFromClassNameTemplateLiterals(jsx, set);
    addFromClassNameBraces(jsx, set);
  }

  const sorted = [...set].sort((a, b) => a.localeCompare(b));
  if (sorted.length === 0) {
    return `/* CopyUI — no class tokens found in HTML/JSX.\n * Add Tailwind classes in your component, or copy JSX/HTML first. */\n`;
  }

  const line = sorted.join(" ");
  return `/* CopyUI — Tailwind / utility classes (deduplicated).\n * Use in @apply, design tokens, or as a checklist for your stylesheet.\n */\n\n/* ${line} */\n`;
}
