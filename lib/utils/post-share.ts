import { isTrustedImageUrl } from "@/lib/utils/image-validation";

export type OgPreviewLine = {
  text: string;
  kind: "normal" | "greentext" | "pinktext" | "quote";
};

/**
 * Builds the shareable relative URL path for a thread or reply.
 * Replies include `?post=<postNumber>` because crawlers never receive URL hashes.
 */
export function buildPostSharePath({
  boardCode,
  threadId,
  postType,
  postNumber,
}: {
  boardCode: string;
  threadId: number;
  postType: "thread" | "reply";
  postNumber: number;
}): string {
  if (postType === "reply") {
    return `/${boardCode}/thread/${threadId}?post=${postNumber}#p${postNumber}`;
  }
  return `/${boardCode}/thread/${threadId}`;
}

/**
 * Builds the relative URL path for the dynamic Open Graph image endpoint.
 */
export function buildPostOgImagePath({
  boardCode,
  threadId,
  postNumber,
}: {
  boardCode: string;
  threadId: number;
  postNumber?: number;
}): string {
  const base = `/api/og/post?board=${encodeURIComponent(boardCode)}&thread=${threadId}`;
  return postNumber !== undefined ? `${base}&post=${postNumber}` : base;
}

/**
 * Parses author, tripcode, and capcode label consistently with TripcodeDisplay & CapcodeMarker.
 */
export function formatAuthorForShare(
  author: string | null | undefined,
  capcode?: string | null,
): { name: string; trip: string | null; capcodeLabel: string | null } {
  const raw = author?.trim() || "Awanama";
  let name = raw;
  let trip: string | null = null;

  if (raw.includes(" !")) {
    const idx = raw.indexOf(" !");
    name = raw.slice(0, idx) || "Awanama";
    trip = raw.slice(idx + 2) || null;
  }

  if (capcode) {
    trip = null;
  }

  let capcodeLabel: string | null = null;
  if (capcode === "admin") {
    capcodeLabel = "## Admin";
  } else if (capcode === "mod" || capcode === "moderator") {
    capcodeLabel = "## Mod";
  }

  return { name, trip, capcodeLabel };
}

function stripMarkup(content: string): string {
  return content
    .replace(/\[spoiler\][\s\S]*?\[\/spoiler\]/gi, "[spoiler]")
    .replace(/\[(?:b|i|u|s|code)\]([\s\S]*?)\[\/(?:b|i|u|s|code)\]/gi, "$1")
    .replace(/==([\s\S]*?)==/g, "$1")
    .replace(/::[a-zA-Z0-9_-]+::/g, "");
}

/**
 * Sanitizes post content into a plain-text excerpt safe for Open Graph / meta tags.
 */
export function sanitizePostTextForMeta(content: string, max: number): string {
  const text = stripMarkup(content)
    .replace(/>>>?\/?\w*\/?\d+/g, "")
    .replace(/^>+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

/**
 * Splits post content into formatted preview lines with semantic line kinds
 * and bounded line/character counts for the OG image card.
 */
export function extractOgPreviewLines(
  content: string,
  options?: { maxLines?: number; maxChars?: number },
): OgPreviewLine[] {
  const maxLines = options?.maxLines ?? 6;
  const maxChars = options?.maxChars ?? 260;

  const cleaned = stripMarkup(content.replace(/\r\n/g, "\n"));
  const rawLines = cleaned
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const result: OgPreviewLine[] = [];
  let usedChars = 0;
  let truncated = false;

  for (let i = 0; i < rawLines.length; i++) {
    if (result.length >= maxLines) {
      truncated = true;
      break;
    }

    const line = rawLines[i];
    const kind: OgPreviewLine["kind"] = line.startsWith(">>")
      ? "quote"
      : line.startsWith(">")
        ? "greentext"
        : line.startsWith("<")
          ? "pinktext"
          : "normal";

    const remaining = maxChars - usedChars;
    if (remaining <= 0) {
      truncated = true;
      break;
    }

    if (line.length > remaining) {
      const sliceLen = Math.max(1, remaining - 1);
      result.push({
        text: `${line.slice(0, sliceLen).trimEnd()}…`,
        kind,
      });
      usedChars = maxChars;
      truncated = false;
      break;
    }

    result.push({ text: line, kind });
    usedChars += line.length;
  }

  if (truncated && result.length > 0) {
    const last = result[result.length - 1];
    if (!last.text.endsWith("…")) {
      last.text = `${last.text.trimEnd()}…`;
    }
  }

  return result;
}

/**
 * Returns a Cloudinary JPEG thumbnail URL suitable for Satori/ImageResponse,
 * or null if the URL is missing or fails trusted-host validation.
 */
export function getOgCloudinaryImageUrl(
  rawUrl: string | null | undefined,
  cloudName?: string,
): string | null {
  if (!isTrustedImageUrl(rawUrl, cloudName)) {
    return null;
  }

  const parts = rawUrl.split("/upload/");
  if (parts.length < 2) return null;

  const base = parts.slice(0, -1).join("/upload/");
  const rest = parts[parts.length - 1];

  return `${base}/upload/c_fill,w_420,h_420,g_auto,q_85,f_jpg,pg_1/${rest}`;
}
