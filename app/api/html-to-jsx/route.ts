import { NextResponse } from "next/server";
import { cleanHtmlForExtraction } from "@/lib/html-extract-cleanup";
import { htmlFragmentToJsxComponent } from "@/lib/html-to-jsx";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const html =
    typeof (body as { html?: unknown }).html === "string"
      ? (body as { html: string }).html
      : "";
  const nameRaw =
    typeof (body as { componentName?: unknown }).componentName === "string"
      ? (body as { componentName: string }).componentName
      : "Extracted";
  const name = /^[A-Za-z][A-Za-z0-9_]*$/.test(nameRaw) ? nameRaw : "Extracted";

  if (!html.trim()) {
    return NextResponse.json({ error: "Missing html" }, { status: 400 });
  }

  try {
    const { cleaned, issuesFixed } = cleanHtmlForExtraction(html);
    const jsx = await htmlFragmentToJsxComponent(cleaned, name);
    return NextResponse.json({ jsx, cleanedHtml: cleaned, issuesFixed });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Conversion failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
