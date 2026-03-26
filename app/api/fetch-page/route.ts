import { NextResponse } from "next/server";
import type { Browser } from "playwright-core";
import { launchChromiumForFetch } from "@/lib/launch-chromium";
import { assertSafePublicUrl } from "@/lib/ssrf";
import { sanitizeHtml } from "@/lib/sanitize-html";

export const maxDuration = 60;

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const url =
    typeof (body as { url?: unknown }).url === "string"
      ? (body as { url: string }).url.trim()
      : "";
  if (!url) {
    return NextResponse.json({ error: "Missing url" }, { status: 400 });
  }

  let u: URL;
  try {
    u = assertSafePublicUrl(url);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Bad URL" },
      { status: 400 },
    );
  }

  let browser: Browser | undefined;
  try {
    browser = await launchChromiumForFetch();
    const page = await browser.newPage();
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(u.toString(), {
      waitUntil: "domcontentloaded",
      timeout: 30_000,
    });
    await new Promise((r) => setTimeout(r, 1200));
    const html = await page.content();
    const title = await page.title();
    const finalUrl = page.url();

    if (html.length > 2_000_000) {
      return NextResponse.json({ error: "Page too large" }, { status: 413 });
    }

    return NextResponse.json({
      html: sanitizeHtml(html),
      title,
      finalUrl,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to load page";
    return NextResponse.json({ error: message }, { status: 502 });
  } finally {
    await browser?.close();
  }
}
