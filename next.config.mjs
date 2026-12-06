import { withSentryConfig } from "@sentry/nextjs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  cacheComponents: true,
  turbopack: {
    root: __dirname,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  allowedDevOrigins: ['192.168.1.11'],
  experimental: {
    serverActions: { bodySizeLimit: "10mb" },
    optimizePackageImports: ['lucide-react'],
  },
  cacheLife: {
    boardList: {
      stale: 300, // 5 minutes
      revalidate: 600,
      expire: 3600,
    },
    categories: {
      stale: 600, // 10 minutes
      revalidate: 1200,
      expire: 7200,
    }
  },
  devIndicators: false,
  // Reserve text & data mining rights (AI training) on every response.
  async headers() {
    return [{ source: "/:path*", headers: [{ key: "tdm-reservation", value: "1" }] }];
  },
  // Boards merged in Desember 2026 (scripts/merge-boards.ts). Thread ids are
  // unchanged, so /vt/thread/123 lands on /wibu/thread/123.
  async redirects() {
    const merged = {
      vt: "wibu", cb: "wibu",
      mu: "med", lit: "med",
      jas: "hobi", oto: "hobi", kul: "hobi",
      sjrh: "omni", mis: "omni",
    };
    return Object.entries(merged).flatMap(([from, to]) => [
      { source: `/${from}`, destination: `/${to}`, permanent: true },
      { source: `/${from}/:path*`, destination: `/${to}/:path*`, permanent: true },
    ]);
  },
};

export default withSentryConfig(nextConfig, {
  // For all available options, see:
  // https://www.npmjs.com/package/@sentry/webpack-plugin#options

  org: "insomeniacism",

  project: "62chan",

  // Only print logs for uploading source maps in CI
  silent: !process.env.CI,

  // For all available options, see:
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/

  // Upload a larger set of source maps for prettier stack traces (increases build time)
  widenClientFileUpload: true,

  // Uncomment to route browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers.
  // This can increase your server load as well as your hosting bill.
  // Note: Check that the configured route will not match with your Next.js middleware, otherwise reporting of client-
  // side errors will fail.
  // tunnelRoute: "/monitoring",

  webpack: {
    // Enables automatic instrumentation of Vercel Cron Monitors. (Does not yet work with App Router route handlers.)
    // See the following for more information:
    // https://docs.sentry.io/product/crons/
    // https://vercel.com/docs/cron-jobs
    automaticVercelMonitors: true,

    // Tree-shaking options for reducing bundle size
    treeshake: {
      // Automatically tree-shake Sentry logger statements to reduce bundle size
      removeDebugLogging: true,
    },
  },
});
