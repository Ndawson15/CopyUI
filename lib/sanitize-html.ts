import * as cheerio from "cheerio";

/**
 * Strip scripts and inline handlers before rendering snapshots in the client.
 */
export function sanitizeHtml(html: string): string {
  const $ = cheerio.load(html);
  $("script").remove();
  $("noscript").remove();
  $("iframe").remove();

  $("*").each((_, el) => {
    const $el = $(el);
    const attribs = (el as unknown as { attribs?: Record<string, string> })
      .attribs;
    if (!attribs) return;
    for (const key of Object.keys(attribs)) {
      if (key.startsWith("on")) {
        $el.removeAttr(key);
      }
      if (key === "href" && /^javascript:/i.test(attribs[key] ?? "")) {
        $el.removeAttr("href");
      }
      if (key === "src" && /^javascript:/i.test(attribs[key] ?? "")) {
        $el.removeAttr("src");
      }
    }
  });

  return $.html();
}
