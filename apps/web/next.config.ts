import path from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  // Sub-path deployment (e.g. `/ironrune`), read at build time like every NEXT_PUBLIC_* variable.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  output: "standalone",
  outputFileTracingRoot: path.join(import.meta.dirname, "../.."),
  cacheComponents: true,
  partialPrefetching: true,
  transpilePackages: ["@ironrune/ui", "@ironrune/shared"],
  turbopack: {
    // Consume workspace TS sources directly (no prebuild needed in dev).
    resolveAlias: {
      "@ironrune/shared": "../../packages/shared/src/index.ts",
    },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
