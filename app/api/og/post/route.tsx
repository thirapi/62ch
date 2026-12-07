import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { BoardRepository } from "@/lib/repositories/board.repository";
import { ThreadRepository } from "@/lib/repositories/thread.repository";
import { ReplyRepository } from "@/lib/repositories/reply.repository";
import { GetThreadDetailUseCase } from "@/lib/use-cases/get-thread-detail.use-case";
import {
  extractOgPreviewLines,
  formatAuthorForShare,
  getOgCloudinaryImageUrl,
  type OgPreviewLine,
} from "@/lib/utils/post-share";

const NOT_FOUND_HEADERS = { "Cache-Control": "no-store" } as const;
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

let brandIconPromise: Promise<string | null> | null = null;

function getBrandIconDataUri(): Promise<string | null> {
  if (!brandIconPromise) {
    brandIconPromise = readFile(join(process.cwd(), "public/android-chrome-192x192.png"))
      .then((buf) => `data:image/png;base64,${buf.toString("base64")}`)
      .catch(() => null);
  }
  return brandIconPromise;
}

function parsePositiveInt(raw: string | null): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const parsed = Number.parseInt(raw, 10);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function truncateText(text: string, max: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max - 1).trimEnd()}…`;
}

function lineColor(kind: OgPreviewLine["kind"]): string {
  switch (kind) {
    case "greentext":
      return "#789922";
    case "pinktext":
      return "#d15b6a";
    case "quote":
      return "#558b2f";
    default:
      return "#1f1f1f";
  }
}

async function fetchSafePostImageDataUri(rawUrl: string): Promise<string | null> {
  const safeUrl = getOgCloudinaryImageUrl(rawUrl);
  if (!safeUrl) return null;

  try {
    const res = await fetch(safeUrl, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;

    const contentType = res.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
    if (contentType !== "image/jpeg" && contentType !== "image/png") {
      return null;
    }

    const buf = await res.arrayBuffer();
    if (buf.byteLength === 0 || buf.byteLength > MAX_IMAGE_BYTES) {
      return null;
    }

    return `data:${contentType};base64,${Buffer.from(buf).toString("base64")}`;
  } catch {
    return null;
  }
}

function formatWibDate(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const threadId = parsePositiveInt(searchParams.get("thread"));
  if (!threadId) {
    return new Response("Not Found", { status: 404, headers: NOT_FOUND_HEADERS });
  }

  const postParam = searchParams.get("post");
  const boardParam = searchParams.get("board");

  const result = await new GetThreadDetailUseCase(
    new ThreadRepository(),
    new ReplyRepository(),
  ).execute(threadId);

  if (!result) {
    return new Response("Not Found", { status: 404, headers: NOT_FOUND_HEADERS });
  }

  const board = await new BoardRepository().findById(result.thread.boardId);
  if (!board || (boardParam && board.code !== boardParam)) {
    return new Response("Not Found", { status: 404, headers: NOT_FOUND_HEADERS });
  }

  let isReply = false;
  let target: {
    postNumber: number;
    author: string;
    capcode?: string | null;
    content: string;
    image?: string | null;
    isNsfw: boolean;
    isSpoiler: boolean;
    createdAt: Date;
  } = result.thread;

  if (postParam !== null) {
    const postNum = parsePositiveInt(postParam);
    if (!postNum) {
      return new Response("Not Found", { status: 404, headers: NOT_FOUND_HEADERS });
    }
    if (postNum !== result.thread.postNumber) {
      const reply = result.replies.find((r) => r.postNumber === postNum && !r.isDeleted);
      if (!reply) {
        return new Response("Not Found", { status: 404, headers: NOT_FOUND_HEADERS });
      }
      isReply = true;
      target = reply;
    }
  }

  const isNsfw = Boolean(result.thread.isNsfw || target.isNsfw);
  const isSpoiler = Boolean(target.isSpoiler);
  const hasImage = Boolean(target.image);
  const isRestrictedImage = hasImage && (isNsfw || isSpoiler);
  const canShowImage = hasImage && !isRestrictedImage;

  const [imageDataUri, brandIconDataUri] = await Promise.all([
    canShowImage && target.image ? fetchSafePostImageDataUri(target.image) : Promise.resolve(null),
    getBrandIconDataUri(),
  ]);

  const lines = extractOgPreviewLines(target.content, {
    maxLines: imageDataUri ? 6 : 7,
    maxChars: imageDataUri ? 220 : 340,
  });

  const { name: authorName, trip, capcodeLabel } = formatAuthorForShare(
    target.author,
    target.capcode,
  );
  const formattedDate = formatWibDate(target.createdAt);
  const subjectText = result.thread.subject?.trim()
    ? truncateText(isReply ? `Re: ${result.thread.subject.trim()}` : result.thread.subject.trim(), 75)
    : null;

  let siteHost = "62chan.qzz.io";
  try {
    siteHost = new URL(process.env.NEXT_PUBLIC_BASE_URL || "https://62chan.qzz.io").host;
  } catch {
    // keep default host
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          backgroundColor: "#f4f4f1",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "8px",
            backgroundColor: "#7CB342",
            display: "flex",
          }}
        />
        <div
          style={{
            flex: 1,
            display: "flex",
            padding: "28px 36px 36px 36px",
          }}
        >
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              backgroundColor: "#ffffff",
              border: "2px solid #e2e2dd",
              borderRadius: "16px",
              padding: "32px 38px",
            }}
          >
            {/* Header bar */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                paddingBottom: "18px",
                borderBottom: "1px solid #ecece7",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <div
                  style={{
                    display: "flex",
                    backgroundColor: "#edf5e1",
                    color: "#4a7729",
                    fontSize: "20px",
                    fontWeight: 700,
                    padding: "6px 14px",
                    borderRadius: "8px",
                  }}
                >
                  /{board.code}/
                </div>
                <div
                  style={{
                    display: "flex",
                    color: "#558b2f",
                    fontSize: "22px",
                    fontWeight: 700,
                  }}
                >
                  No.{target.postNumber}
                </div>
                <div
                  style={{
                    display: "flex",
                    backgroundColor: "#f0f0ec",
                    color: "#666666",
                    fontSize: "17px",
                    fontWeight: 600,
                    padding: "5px 12px",
                    borderRadius: "6px",
                  }}
                >
                  {isReply ? "Balasan" : "OP"}
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  color: "#737373",
                  fontSize: "18px",
                }}
              >
                {formattedDate}
              </div>
            </div>

            {/* Body */}
            <div
              style={{
                display: "flex",
                flex: 1,
                gap: "32px",
                paddingTop: "22px",
                paddingBottom: "18px",
                overflow: "hidden",
              }}
            >
              {/* Left column */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  flex: 1,
                  minWidth: 0,
                  gap: "12px",
                }}
              >
                {/* Author row */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "baseline",
                    gap: "10px",
                    flexWrap: "wrap",
                  }}
                >
                  <span
                    style={{
                      color: "#117743",
                      fontSize: "22px",
                      fontWeight: 700,
                    }}
                  >
                    {authorName}
                  </span>
                  {trip && (
                    <span
                      style={{
                        color: "#527a5f",
                        fontSize: "19px",
                      }}
                    >
                      !{trip}
                    </span>
                  )}
                  {capcodeLabel && (
                    <span
                      style={{
                        color: capcodeLabel === "## Admin" ? "#c40000" : "#7c3aed",
                        fontSize: "20px",
                        fontWeight: 700,
                      }}
                    >
                      {capcodeLabel}
                    </span>
                  )}
                </div>

                {/* Subject */}
                {subjectText && (
                  <div
                    style={{
                      display: "flex",
                      color: isReply ? "#5b5896" : "#0f0c5d",
                      fontSize: isReply ? "20px" : "28px",
                      fontWeight: 700,
                      lineHeight: 1.25,
                    }}
                  >
                    {subjectText}
                  </div>
                )}

                {/* Content lines */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "6px",
                    paddingTop: "4px",
                  }}
                >
                  {lines.length > 0 ? (
                    lines.map((line, i) => (
                      <div
                        key={i}
                        style={{
                          display: "flex",
                          color: lineColor(line.kind),
                          fontSize: imageDataUri ? "23px" : "25px",
                          lineHeight: 1.4,
                          wordBreak: "break-word",
                        }}
                      >
                        {line.text}
                      </div>
                    ))
                  ) : (
                    <div
                      style={{
                        display: "flex",
                        color: "#737373",
                        fontSize: "23px",
                        fontStyle: "italic",
                      }}
                    >
                      {hasImage ? "[Lampiran gambar]" : "Utas tanpa teks"}
                    </div>
                  )}
                </div>

                {isRestrictedImage && (
                  <div
                    style={{
                      display: "flex",
                      marginTop: "auto",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        backgroundColor: isNsfw ? "#fef2f2" : "#fffbeb",
                        color: isNsfw ? "#b91c1c" : "#b45309",
                        border: isNsfw ? "1px solid #fecaca" : "1px solid #fde68a",
                        fontSize: "17px",
                        fontWeight: 600,
                        padding: "6px 14px",
                        borderRadius: "8px",
                      }}
                    >
                      {isNsfw ? "NSFW • Gambar disembunyikan" : "Spoiler • Gambar disembunyikan"}
                    </div>
                  </div>
                )}
              </div>

              {/* Right column: image */}
              {imageDataUri && (
                <div
                  style={{
                    width: "330px",
                    height: "330px",
                    borderRadius: "12px",
                    border: "1px solid #e2e2dd",
                    overflow: "hidden",
                    flexShrink: 0,
                    display: "flex",
                    backgroundColor: "#f0f0ec",
                  }}
                >
                  <img
                    src={imageDataUri}
                    width={330}
                    height={330}
                    style={{
                      objectFit: "cover",
                      width: "100%",
                      height: "100%",
                    }}
                  />
                </div>
              )}
            </div>

            {/* Footer bar */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                paddingTop: "16px",
                borderTop: "1px solid #ecece7",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                {brandIconDataUri && (
                  <img
                    src={brandIconDataUri}
                    width={28}
                    height={28}
                    style={{
                      borderRadius: "6px",
                    }}
                  />
                )}
                <span
                  style={{
                    color: "#1f1f1f",
                    fontSize: "20px",
                    fontWeight: 700,
                  }}
                >
                  62chan
                </span>
                <span
                  style={{
                    color: "#737373",
                    fontSize: "18px",
                  }}
                >
                  • /{board.code}/ — {board.name}
                </span>
              </div>
              <div
                style={{
                  display: "flex",
                  color: "#737373",
                  fontSize: "18px",
                }}
              >
                {siteHost}
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        "Cache-Control": "public, max-age=300, s-maxage=300, stale-while-revalidate=600",
      },
    },
  );
}
