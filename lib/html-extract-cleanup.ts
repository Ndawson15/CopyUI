import * as cheerio from "cheerio";
import type { AnyNode, Element as DomElement } from "domhandler";

const FRAMEWORK_TAG_MAP = new Map([
  ["astro-island", "div"],
  ["astro-slot", "div"],
  ["astro-static-slot", "div"],
  ["astro-fragment", "div"],
]);

function isJunkAttr(name: string): boolean {
  const n = name.toLowerCase();
  if (n.startsWith("on")) return true;
  if (n.startsWith("data-astro")) return true;
  if (n.startsWith("data-react")) return true;
  if (n.startsWith("data-reactroot")) return true;
  if (n.startsWith("data-v-")) return true;
  if (n.startsWith("data-svelte")) return true;
  if (n.startsWith("data-ng")) return true;
  if (n.startsWith("data-copyui")) return true;
  if (n.startsWith("data-emotion")) return true;
  if (n.startsWith("data-radix")) return true;
  if (n.startsWith("data-headless")) return true;
  if (n.startsWith("data-state")) return true;
  if (n.startsWith("data-slot")) return true;
  if (n.startsWith("data-tw")) return true;
  if (n.startsWith("data-bs-")) return true;
  if (n.startsWith("data-toggle")) return true;
  if (n.startsWith("data-target")) return true;
  if (n.startsWith("data-hs-")) return true;
  if (n.startsWith("data-lov")) return true;
  if (n.startsWith("data-server")) return true;
  if (n.startsWith("data-ssr")) return true;
  if (n.startsWith("client:")) return true;
  if (n.startsWith("server:")) return true;
  if (n.startsWith("hydrate")) return true;
  if (n.startsWith("v-")) return true;
  if (n.startsWith("@")) return true;
  if (n.startsWith("j:")) return true;
  if (n === "x-data" || n === "x-show" || n === "x-bind" || n.startsWith("x-"))
    return true;
  if (n.startsWith("xmlns")) return true;
  if (n.startsWith("data-")) return true;
  return false;
}

function normalizeClass(value: string): string {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of parts) {
    if (!seen.has(p)) {
      seen.add(p);
      out.push(p);
    }
  }
  return out.join(" ");
}

function walkClean(el: AnyNode, issues: { n: number }): void {
  if (el.type !== "tag") return;
  const tag = el as DomElement;
  const name = tag.name.toLowerCase();
  const replacement = FRAMEWORK_TAG_MAP.get(name);
  if (replacement) {
    tag.name = replacement;
    issues.n += 1;
  }
  const attribs = tag.attribs;
  if (!attribs) return;
  for (const key of Object.keys({ ...attribs })) {
    if (key === "class") {
      const raw = attribs[key];
      if (typeof raw !== "string") {
        delete attribs[key];
        issues.n += 1;
        continue;
      }
      const next = normalizeClass(raw);
      if (next !== raw) issues.n += 1;
      if (next) {
        attribs[key] = next;
      } else {
        delete attribs[key];
        issues.n += 1;
      }
      continue;
    }
    if (isJunkAttr(key)) {
      delete attribs[key];
      issues.n += 1;
    }
  }
}

/**
 * Removes framework-specific attributes, normalizes classes, and rewrites odd tags
 * so extracted JSX reads like hand-written React + Tailwind.
 */
export function cleanHtmlForExtraction(html: string): {
  cleaned: string;
  issuesFixed: number;
} {
  const issues = { n: 0 };
  const wrapped = `<div data-copyui-clean-root="1">${html}</div>`;
  const $ = cheerio.load(wrapped);
  const root = $("div[data-copyui-clean-root='1']");

  root.find("*").addBack().each((_, el) => {
    walkClean(el, issues);
  });

  root.find("*").addBack().each((_, el) => {
    $(el)
      .contents()
      .each((__, node) => {
        if (node.type === "comment") {
          $(node).remove();
          issues.n += 1;
        }
      });
  });

  const cleaned = root.html() ?? "";
  return { cleaned, issuesFixed: issues.n };
}
