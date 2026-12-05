import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

import "./src/env";

/**
 * Structural CSP only: prerendered pages depend on Next's inline bootstrap
 * scripts, so there is no `script-src` here — but framing, plugins and
 * base/form hijacking are still off the table.
 */
const contentSecurityPolicy = [
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  {
    source: "/(.*)",
    headers: [
      { key: "Content-Security-Policy", value: contentSecurityPolicy },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=()",
      },
    ],
  },
];

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const config: NextConfig = {
  output: "standalone",
  /** Workspace package consumed as TypeScript source (`exports` → src/). */
  transpilePackages: [
    "@thestariva/web-api",
    "@thestariva/ui",
    "@thestariva/auth",
    "@thestariva/db",
    "@thestariva/jobs",
  ],
  /** `Link href` / `router.push` are checked against the app's routes. */
  typedRoutes: true,
  /** Automatic memoization; no hand-written useMemo/useCallback needed. */
  reactCompiler: true,
  /** Cache Components + Partial Prerendering, matching the main app. */
  cacheComponents: true,
  experimental: {
    /** Full-document 404 for unmatched URLs (the root layout is inside [locale]). */
    globalNotFound: true,
  },
  partialPrefetching: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.blob.vercel-storage.com" },
      { protocol: "https", hostname: "cdn.stariva.ru" },
    ],
  },
  async headers() {
    return securityHeaders;
  },
};

export default withNextIntl(config);
