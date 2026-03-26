import type { Browser } from "playwright-core";

/**
 * Vercel/serverless: Playwright's bundled Chromium is not on the function filesystem.
 * Use @sparticuz/chromium + playwright-core. Locally: full `playwright` with downloaded browser.
 */
export async function launchChromiumForFetch(): Promise<Browser> {
  if (process.env.VERCEL) {
    const chromium = (await import("@sparticuz/chromium")).default;
    const { chromium: playwrightChromium } = await import("playwright-core");
    return playwrightChromium.launch({
      args: chromium.args,
      executablePath: await chromium.executablePath(),
      headless: true,
    });
  }

  const { chromium } = await import("playwright");
  return chromium.launch({ headless: true });
}
