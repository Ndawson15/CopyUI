import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    "playwright",
    "playwright-core",
    "@sparticuz/chromium",
  ],
  /**
   * @sparticuz/chromium loads brotli binaries from `node_modules/.../bin`.
   * Next.js file tracing only follows JS imports, so those files are omitted
   * from the Vercel serverless bundle unless we include them explicitly.
   */
  outputFileTracingIncludes: {
    "/app/api/fetch-page/**": [
      "./node_modules/@sparticuz/chromium/bin/**/*",
      "./node_modules/@sparticuz/chromium/build/**/*",
    ],
  },
};

export default nextConfig;
