import * as cheerio from "cheerio";

function toPascalCase(raw: string): string {
  const parts = raw
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "";
  return parts
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
    .join("");
}

/**
 * Derives a readable component name from extracted markup or page title.
 */
export function suggestComponentName(html: string, pageTitle: string): string {
  const $ = cheerio.load(`<div data-r="1">${html}</div>`);
  const root = $("div[data-r='1']");
  const heading =
    root.find("h1").first().text().trim() ||
    root.find("h2").first().text().trim() ||
    root.find("h3").first().text().trim();
  if (heading.length >= 2) {
    const base = toPascalCase(heading.slice(0, 56)).replace(/[^A-Za-z0-9]/g, "");
    if (base && /^[A-Za-z]/.test(base)) {
      return base.length > 64 ? `${base.slice(0, 64)}Block` : `${base}Block`;
    }
  }
  if (pageTitle.trim()) {
    const part = pageTitle.split(/[|\-–—]/)[0]!.trim();
    const base = toPascalCase(part.slice(0, 56)).replace(/[^A-Za-z0-9]/g, "");
    if (base && /^[A-Za-z]/.test(base)) {
      return base.length > 64 ? `${base.slice(0, 64)}Section` : `${base}Section`;
    }
  }
  return "UiBlock";
}
