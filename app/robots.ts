import type { MetadataRoute } from "next";

/**
 * Search and AI *answer* crawlers are welcome (they send visitors and cite the
 * page); crawlers that only collect text/images for *training* models are not.
 *
 * Note: AI Overviews in Google Search use the normal Googlebot, so blocking
 * Google-Extended (Gemini training) does not hurt search visibility.
 * robots.txt is voluntary: crawlers that ignore it must be blocked at the
 * firewall (Vercel Firewall -> AI Bots rule).
 */
const AI_TRAINING_BOTS = [
  "GPTBot", // OpenAI training (OAI-SearchBot / ChatGPT-User stay allowed)
  "ClaudeBot", // Anthropic training (Claude-SearchBot / Claude-User stay allowed)
  "anthropic-ai",
  "Google-Extended", // Gemini training & grounding, not Search
  "Applebot-Extended", // Apple Intelligence training, not Applebot search
  "CCBot", // Common Crawl, feeds most open training sets
  "Bytespider",
  "meta-externalagent",
  "FacebookBot",
  "cohere-ai",
  "cohere-training-data-crawler",
  "Amazonbot",
  "AI2Bot",
  "Ai2Bot-Dolma",
  "Diffbot",
  "Omgilibot",
  "Timpibot",
  "ImagesiftBot",
  "PanguBot",
  "img2dataset",
  "Kangaroo Bot",
  "webzio-extended",
];

const PRIVATE_PATHS = ["/mod/", "/forbidden", "/*?*q="];

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || "https://62chan.qzz.io").replace(/\/$/, "");

  return {
    rules: [
      { userAgent: AI_TRAINING_BOTS, disallow: "/" },
      { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
