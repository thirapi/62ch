import { notFound } from "next/navigation";
import Link from "next/link";
import {
  getAuthUserCached,
  getBoardByIdCached,
  getThreadDetailCached,
} from "@/lib/data/request-cache";
import ThreadPageWrapper from "./thread";
import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import {
  buildPostOgImagePath,
  sanitizePostTextForMeta,
} from "@/lib/utils/post-share";

function threadTitle(thread: { subject: string | null; content: string }) {
  return thread.subject?.trim() || sanitizePostTextForMeta(thread.content, 60) || "Utas tanpa judul";
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ board: string; id: string }>;
  searchParams: Promise<{ post?: string }>;
}): Promise<Metadata> {
  const [{ board: boardCode, id }, { post: postParam }] = await Promise.all([
    params,
    searchParams,
  ]);
  const threadId = Number.parseInt(id, 10);

  if (Number.isNaN(threadId)) {
    return {
      title: "Thread Not Found",
    };
  }

  const user = await getAuthUserCached();
  const result = await getThreadDetailCached(threadId, user?.role ?? null);

  if (!result) {
    return {
      title: "Thread Not Found",
    };
  }

  const { thread, replies } = result;
  const board = await getBoardByIdCached(thread.boardId);
  if (!board || board.code !== boardCode) {
    return {
      title: "Thread Not Found",
    };
  }

  const title = threadTitle(thread);
  const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || "https://62chan.qzz.io").replace(/\/$/, "");

  const postNum = postParam && /^\d+$/.test(postParam) ? Number.parseInt(postParam, 10) : null;
  const targetReply =
    postNum !== null && postNum !== thread.postNumber
      ? (replies || []).find((r) => r.postNumber === postNum && !r.isDeleted)
      : undefined;

  const ogTitle = targetReply
    ? `${title} — No.${targetReply.postNumber} | /${boardCode}/ | 62chan`
    : `${title} | /${boardCode}/ | 62chan`;

  const ogDescription = targetReply
    ? sanitizePostTextForMeta(targetReply.content, 160) ||
      (targetReply.image ? "Lampiran gambar" : title)
    : sanitizePostTextForMeta(thread.content, 160) || title;

  const ogImagePath = targetReply
    ? buildPostOgImagePath({
        boardCode,
        threadId: thread.id,
        postNumber: targetReply.postNumber,
      })
    : buildPostOgImagePath({
        boardCode,
        threadId: thread.id,
      });

  const ogUrl = targetReply
    ? `${baseUrl}/${boardCode}/thread/${id}?post=${targetReply.postNumber}#p${targetReply.postNumber}`
    : `${baseUrl}/${boardCode}/thread/${id}`;

  const publishedTime = new Date(
    targetReply ? targetReply.createdAt : thread.createdAt,
  ).toISOString();
  const isAdult = Boolean(thread.isNsfw || targetReply?.isNsfw);

  return {
    title: targetReply ? `${title} — No.${targetReply.postNumber} - /${boardCode}/` : `${title} - /${boardCode}/`,
    description: ogDescription,
    alternates: {
      canonical: `${baseUrl}/${boardCode}/thread/${id}`,
    },
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      url: ogUrl,
      siteName: "62chan",
      locale: "id_ID",
      images: [
        {
          url: ogImagePath,
          width: 1200,
          height: 630,
          alt: ogTitle,
        },
      ],
      type: "article",
      publishedTime,
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: ogDescription,
      images: [ogImagePath],
    },
    // Lets SafeSearch filter NSFW threads instead of the whole site.
    ...(isAdult ? { other: { rating: "adult" } } : {}),
  };
}

export default async function ThreadPage({
  params,
}: {
  params: Promise<{ board: string; id: string }>;
}) {
  const { board: boardCode, id } = await params;
  const threadId = Number.parseInt(id);

  if (Number.isNaN(threadId)) {
    notFound();
  }

  const user = await getAuthUserCached();
  const result = await getThreadDetailCached(threadId, user?.role ?? null);

  if (!result) {
    notFound();
  }

  const { thread, replies } = result;

  const board = await getBoardByIdCached(thread.boardId);

  if (!board || board.code !== boardCode) {
    notFound();
  }

  const title = threadTitle(thread);
  const visibleReplies = (replies || []).filter((r) => !r.isDeleted);

  const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || "https://62chan.qzz.io").replace(/\/$/, "");

  const threadUrl = `${baseUrl}/${boardCode}/thread/${id}`;
  const showImage = (img?: string | null, nsfw?: boolean, spoiler?: boolean) =>
    img && !nsfw && !spoiler ? img : undefined;

  // https://developers.google.com/search/docs/appearance/structured-data/discussion-forum
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "DiscussionForumPosting",
    "@id": threadUrl,
    url: threadUrl,
    headline: title,
    text: thread.content,
    inLanguage: "id-ID",
    author: { "@type": "Person", name: thread.author || "Awanama" },
    datePublished: new Date(thread.createdAt).toISOString(),
    dateModified: new Date(thread.bumpedAt || thread.createdAt).toISOString(),
    image: showImage(thread.image, thread.isNsfw, thread.isSpoiler),
    isPartOf: { "@type": "WebPage", "@id": `${baseUrl}/${boardCode}`, name: `/${board.code}/ - ${board.name}` },
    interactionStatistic: {
      "@type": "InteractionCounter",
      interactionType: "https://schema.org/CommentAction",
      userInteractionCount: visibleReplies.length,
    },
    comment: visibleReplies.slice(0, 50).map((r) => ({
      "@type": "Comment",
      url: `${threadUrl}#p${r.postNumber}`,
      text: r.content,
      author: { "@type": "Person", name: r.author || "Awanama" },
      datePublished: new Date(r.createdAt).toISOString(),
      image: showImage(r.image, r.isNsfw, r.isSpoiler),
    })),
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": baseUrl
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": `/${boardCode}/ - ${board.name}`,
        "item": `${baseUrl}/${boardCode}`
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": title,
        "item": `${baseUrl}/${boardCode}/thread/${id}`
      }
    ]
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c") }}
      />
      <header className="px-3 sm:px-4 border-b flex items-center justify-between gap-2 bg-muted/5 font-mono text-xs sm:text-[11px]">
        <div className="flex items-center gap-3 sm:gap-2">
          <Link
            href={`/${boardCode}`}
            className="inline-flex items-center min-h-10 sm:min-h-0 sm:py-1.5 text-accent hover:underline font-bold whitespace-nowrap touch-manipulation"
          >
            <span className="hidden sm:inline">[ Kembali ke /{boardCode}/ ]</span>
            <span className="sm:hidden">[ Kembali ]</span>
          </Link>
          <Link
            href={`/${boardCode}?view=catalog`}
            className="inline-flex items-center min-h-10 sm:min-h-0 sm:py-1.5 text-accent hover:underline font-bold whitespace-nowrap touch-manipulation"
          >
            [ Katalog ]
          </Link>
        </div>
        <div className="font-bold text-accent truncate max-w-[50%] sm:max-w-none text-right">
          <span className="hidden sm:inline">/{board.code}/ - {board.name}</span>
          <span className="sm:hidden">/{board.code}/</span>
        </div>
      </header>

      <main className="mx-auto px-3 sm:px-4 md:px-8 py-4 sm:py-8 w-full max-w-none">
        <ThreadPageWrapper
          thread={thread}
          replies={replies || []}
          boardCode={boardCode}
          userRole={user?.role}
        />
      </main>

      <SiteFooter />
    </div>
  );
}
