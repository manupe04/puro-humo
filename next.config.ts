import type { NextConfig } from "next";

/**
 * Two build modes (see docs/adr/0004):
 * - default (Vercel): server routes enabled; share links get a per-Build Open Graph image.
 * - STATIC_EXPORT=1 (GitHub Pages): plain static files; `*.server.tsx` route files are left out.
 */
const staticExport = process.env.STATIC_EXPORT === "1";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || undefined;

const nextConfig: NextConfig = {
  output: staticExport ? "export" : undefined,
  basePath,
  trailingSlash: staticExport,
  pageExtensions: staticExport ? ["static.tsx", "tsx", "ts"] : ["server.tsx", "tsx", "ts"],
  images: { unoptimized: true },
  outputFileTracingIncludes: {
    "/api/og": ["./node_modules/@fontsource/barlow/files/barlow-latin-*-normal.woff", "./node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-*-normal.woff"],
  },
};

export default nextConfig;
