"use client";

import { memo, useCallback, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Ban,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Lock,
  LockKeyholeOpen,
  MessageSquare,
  Pin,
  PinOff,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { FormattedDate } from "@/components/formatted-date";
import {
  deleteReply,
  deleteThread,
  lockThread,
  markAsNsfw,
  pinThread,
  unlockThread,
  unpinThread,
} from "@/lib/actions/moderation.actions";
import { safeHttpUrl } from "@/lib/utils/image-validation";
import { getThumbnailUrl } from "@/lib/utils/image";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

// Only mounted when a ban is requested.
const BanDialog = dynamic(() =>
  import("@/components/ban-dialog").then((m) => m.BanDialog),
);

export interface ModRecentPost {
  id: number;
  postNumber: number;
  contentType: "thread" | "reply";
  threadId: number;
  boardId: number;
  boardCode: string;
  subject: string | null;
  content: string;
  author: string;
  image: string | null;
  ipAddress: string | null;
  isNsfw: boolean;
  isLocked: boolean;
  isPinned: boolean;
  createdAt: Date;
}

interface RecentPostsFeedProps {
  posts: ModRecentPost[];
  total: number;
  currentPage: number;
  totalPages: number;
  boardCode?: string;
  userRole: string;
}

export function RecentPostsFeed({
  posts,
  total,
  currentPage,
  totalPages,
  boardCode,
  userRole,
}: RecentPostsFeedProps) {
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ModRecentPost | null>(null);
  const [banTarget, setBanTarget] = useState<{
    post: ModRecentPost;
    andDelete: boolean;
  } | null>(null);

  const router = useRouter();
  const { toast } = useToast();
  const isJanitor = userRole === "janitor";

  const pageHref = (pageNum: number) => {
    const params = new URLSearchParams();
    params.set("page", String(pageNum));
    if (boardCode) params.set("board", boardCode);
    return `/mod/recent?${params.toString()}`;
  };

  const runAction = useCallback(async function runAction(
    key: string,
    fn: () => Promise<{ success: boolean; error?: string }>,
    successMsg: string,
  ) {
    setBusyKey(key);
    try {
      const res = await fn();
      if (res.success) {
        toast({ title: "Sukses", description: successMsg });
        router.refresh();
      } else {
        toast({
          title: "Gagal",
          description: res.error || "Terjadi kesalahan",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Kesalahan",
        description: "Gagal menjalankan tindakan moderasi",
        variant: "destructive",
      });
    } finally {
      setBusyKey(null);
    }
  }, [router, toast]);

  const requestDelete = useCallback((post: ModRecentPost) => setDeleteTarget(post), []);
  const requestBan = useCallback(
    (post: ModRecentPost, andDelete: boolean) => setBanTarget({ post, andDelete }),
    [],
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-lg border border-border/70 bg-card px-3.5 py-2.5 text-xs">
        <span className="text-muted-foreground">
          Moderasi proaktif lintas board (urut terbaru)
        </span>
        <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
          {total} Post
        </span>
      </div>

      <div className="rounded-lg border border-border/70 bg-card divide-y divide-border/60 overflow-hidden">
        {posts.map((post) => {
          const keyPrefix = `${post.contentType}-${post.id}`;
          return (
            <RecentPostRow
              key={keyPrefix}
              post={post}
              isBusy={busyKey?.startsWith(keyPrefix) ?? false}
              isJanitor={isJanitor}
              onDelete={requestDelete}
              onBan={requestBan}
              runAction={runAction}
            />
          );
        })}

        {posts.length === 0 && (
          <div className="py-12 text-center text-muted-foreground">
            <MessageSquare
              className="h-7 w-7 mx-auto mb-2 opacity-30"
              aria-hidden="true"
            />
            <p className="text-sm font-semibold text-foreground">
              Tidak Ada Post
            </p>
            <p className="text-xs mt-1">
              Belum ada postingan aktif pada board yang dipilih.
            </p>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2.5 bg-muted/20">
            <span className="text-xs text-muted-foreground tabular-nums shrink-0">
              <span className="hidden sm:inline">Halaman </span>
              <strong className="text-foreground">{currentPage}</strong>
              <span className="hidden sm:inline"> dari </span>
              <span className="sm:hidden">/</span>
              <strong className="text-foreground">{totalPages}</strong>
            </span>

            <div className="flex flex-nowrap items-center gap-1 overflow-x-auto">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage <= 1}
                asChild={currentPage > 1}
                className="h-8 shrink-0 rounded-lg px-2 sm:px-2.5 text-xs font-medium"
                aria-label="Halaman sebelumnya"
              >
                {currentPage > 1 ? (
                  <Link href={pageHref(currentPage - 1)}>
                    <ChevronLeft className="h-3.5 w-3.5 sm:mr-1" aria-hidden="true" />
                    <span className="hidden sm:inline">Sebelumnya</span>
                  </Link>
                ) : (
                  <span className="inline-flex items-center">
                    <ChevronLeft className="h-3.5 w-3.5 sm:mr-1" aria-hidden="true" />
                    <span className="hidden sm:inline">Sebelumnya</span>
                  </span>
                )}
              </Button>

              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(
                  (p) =>
                    totalPages <= 7 ||
                    p === 1 ||
                    p === totalPages ||
                    Math.abs(p - currentPage) <= 1,
                )
                .map((p, idx, arr) => {
                  const prev = arr[idx - 1];
                  const showDots = prev !== undefined && p - prev > 1;
                  return (
                    <span key={p} className="inline-flex shrink-0 items-center gap-1">
                      {showDots && (
                        <span className="px-1 text-xs text-muted-foreground select-none">
                          …
                        </span>
                      )}
                      <Button
                        variant={p === currentPage ? "default" : "ghost"}
                        size="sm"
                        asChild={p !== currentPage}
                        className={cn(
                          "h-8 w-8 shrink-0 rounded-lg p-0 text-xs tabular-nums",
                          p === currentPage &&
                            "bg-accent text-accent-foreground hover:bg-accent/90 font-semibold pointer-events-none",
                        )}
                      >
                        {p === currentPage ? (
                          <span>{p}</span>
                        ) : (
                          <Link href={pageHref(p)}>{p}</Link>
                        )}
                      </Button>
                    </span>
                  );
                })}

              <Button
                variant="outline"
                size="sm"
                disabled={currentPage >= totalPages}
                asChild={currentPage < totalPages}
                className="h-8 shrink-0 rounded-lg px-2 sm:px-2.5 text-xs font-medium"
                aria-label="Halaman berikutnya"
              >
                {currentPage < totalPages ? (
                  <Link href={pageHref(currentPage + 1)}>
                    <span className="hidden sm:inline">Berikutnya</span>
                    <ChevronRight className="h-3.5 w-3.5 sm:ml-1" aria-hidden="true" />
                  </Link>
                ) : (
                  <span className="inline-flex items-center">
                    <span className="hidden sm:inline">Berikutnya</span>
                    <ChevronRight className="h-3.5 w-3.5 sm:ml-1" aria-hidden="true" />
                  </span>
                )}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Confirm Delete */}
      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Hapus {deleteTarget?.contentType === "thread" ? "Thread" : "Reply"}{" "}
              No.{deleteTarget?.postNumber}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Konten yang dihapus tidak akan tampil lagi di situs publik.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={async (e) => {
                e.preventDefault();
                if (!deleteTarget) return;
                const target = deleteTarget;
                setDeleteTarget(null);
                await runAction(
                  `${target.contentType}-${target.id}-delete`,
                  () =>
                    target.contentType === "thread"
                      ? deleteThread(target.id)
                      : deleteReply(target.id),
                  `Post No.${target.postNumber} berhasil dihapus.`,
                );
              }}
            >
              Ya, Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Ban / Ban & Delete */}
      {banTarget?.post.ipAddress && (
        <BanDialog
          ipAddress={banTarget.post.ipAddress}
          isOpen={true}
          onOpenChange={(open) => {
            if (!open) setBanTarget(null);
          }}
          onSuccess={async () => {
            const current = banTarget;
            setBanTarget(null);
            if (current.andDelete) {
              await runAction(
                `${current.post.contentType}-${current.post.id}-bd`,
                () =>
                  current.post.contentType === "thread"
                    ? deleteThread(current.post.id)
                    : deleteReply(current.post.id),
                `IP diblokir & Post No.${current.post.postNumber} dihapus.`,
              );
            }
          }}
        />
      )}
    </div>
  );
}

type RunAction = (
  key: string,
  fn: () => Promise<{ success: boolean; error?: string }>,
  successMsg: string,
) => Promise<void>;

const RecentPostRow = memo(function RecentPostRow({
  post,
  isBusy,
  isJanitor,
  onDelete,
  onBan,
  runAction,
}: {
  post: ModRecentPost;
  isBusy: boolean;
  isJanitor: boolean;
  onDelete: (post: ModRecentPost) => void;
  onBan: (post: ModRecentPost, andDelete: boolean) => void;
  runAction: RunAction;
}) {
  const thumbUrl = safeHttpUrl(post.image);
  const keyPrefix = `${post.contentType}-${post.id}`;

  return (
    <article
      className="p-3.5 hover:bg-muted/30 transition-colors space-y-2"
    >
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="rounded-full bg-accent/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-accent">
            /{post.boardCode}/
          </span>
          <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium uppercase text-muted-foreground">
            {post.contentType === "thread" ? "OP" : "Reply"}
          </span>
          <span className="font-semibold text-foreground">
            {post.author}
          </span>
          {post.subject && (
            <span className="font-semibold text-accent truncate max-w-[240px]">
              {post.subject}
            </span>
          )}
          <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
            No.{post.postNumber}
          </span>
          {post.ipAddress && (
            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {post.ipAddress}
            </span>
          )}
          {post.isNsfw && (
            <span className="rounded-full bg-destructive/15 text-destructive px-2 py-0.5 text-[10px] font-medium">
              NSFW
            </span>
          )}
          {post.isPinned && (
            <span className="rounded-full bg-accent/15 text-accent px-2 py-0.5 text-[10px] font-medium">
              PIN
            </span>
          )}
          {post.isLocked && (
            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
              LOCK
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5 text-xs">
          <FormattedDate
            date={post.createdAt}
            compact
            className="font-mono text-[11px] text-muted-foreground tabular-nums"
          />
          <Link
            href={`/${post.boardCode}/thread/${post.threadId}#p${post.postNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
          >
            <span>Buka</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Body */}
      <div className="flex gap-3 items-start">
        {thumbUrl && (
          <Link
            href={thumbUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md border border-border/60 bg-muted"
          >
            <Image
              src={getThumbnailUrl(thumbUrl, 112, 112, "fill", true)}
              decoding="async"
              alt={`Lampiran post #${post.postNumber}`}
              width={56}
              height={56}
              loading="lazy"
              className={cn(
                "h-full w-full object-cover",
                post.isNsfw && "blur-sm",
              )}
              unoptimized
            />
          </Link>
        )}
        <p className="min-w-0 flex-1 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words line-clamp-4">
          {post.content || (
            <span className="italic text-muted-foreground">
              (Tanpa teks)
            </span>
          )}
        </p>
      </div>

      {/* Mod Action Controls */}
      <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isBusy}
          onClick={() => onDelete(post)}
          className="h-7 rounded-md border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive px-2.5 text-xs font-medium"
        >
          <Trash2 className="h-3 w-3 mr-1" aria-hidden="true" />
          Hapus
        </Button>

        {!isJanitor && post.ipAddress && (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isBusy}
              onClick={() => onBan(post, false)}
              className="h-7 rounded-md px-2.5 text-xs font-medium"
            >
              <Ban className="h-3 w-3 mr-1" aria-hidden="true" />
              Blokir IP
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={isBusy}
              onClick={() => onBan(post, true)}
              className="h-7 rounded-md px-2.5 text-xs font-medium"
            >
              <Ban className="h-3 w-3 mr-1" aria-hidden="true" />
              Blokir &amp; Hapus
            </Button>
          </>
        )}

        {!post.isNsfw && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isBusy}
            onClick={() =>
              runAction(
                `${keyPrefix}-nsfw`,
                () => markAsNsfw(post.contentType, post.id),
                `Post #${post.postNumber} ditandai NSFW.`,
              )
            }
            className="h-7 rounded-md px-2.5 text-xs font-medium"
          >
            <ShieldAlert className="h-3 w-3 mr-1 text-destructive" aria-hidden="true" />
            Tandai NSFW
          </Button>
        )}

        {post.contentType === "thread" && (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isBusy}
              onClick={() =>
                runAction(
                  `${keyPrefix}-lock`,
                  () =>
                    post.isLocked
                      ? unlockThread(post.id)
                      : lockThread(post.id),
                  post.isLocked
                    ? "Thread dibuka kembali."
                    : "Thread dikunci.",
                )
              }
              className="h-7 rounded-md px-2.5 text-xs font-medium"
            >
              {post.isLocked ? (
                <>
                  <LockKeyholeOpen className="h-3 w-3 mr-1" aria-hidden="true" />
                  Buka Kunci
                </>
              ) : (
                <>
                  <Lock className="h-3 w-3 mr-1" aria-hidden="true" />
                  Kunci
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isBusy}
              onClick={() =>
                runAction(
                  `${keyPrefix}-pin`,
                  () =>
                    post.isPinned
                      ? unpinThread(post.id)
                      : pinThread(post.id),
                  post.isPinned
                    ? "Sematan thread dilepas."
                    : "Thread disematkan.",
                )
              }
              className="h-7 rounded-md px-2.5 text-xs font-medium"
            >
              {post.isPinned ? (
                <>
                  <PinOff className="h-3 w-3 mr-1" aria-hidden="true" />
                  Lepas Sematan
                </>
              ) : (
                <>
                  <Pin className="h-3 w-3 mr-1" aria-hidden="true" />
                  Sematkan
                </>
              )}
            </Button>
          </>
        )}
      </div>
    </article>
  );
});
