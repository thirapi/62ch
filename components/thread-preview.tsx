"use client";

import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import { Lock, Pin } from "lucide-react";
import { FormattedText } from "./formatted-text";
import { getThumbnailUrl } from "@/lib/utils/image";
import { useIsMobile } from "@/hooks/use-mobile";
import { useNav } from "./nav-provider";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

interface ThreadPreviewProps {
  children: React.ReactNode;
  subject?: string | null;
  excerpt?: string | null;
  image?: string | null;
  boardCode: string;
  isNsfw?: boolean;
  isSpoiler?: boolean;
  /** Thread (OP) stats; each is optional and simply hidden when missing. */
  postNumber?: number | null;
  createdAt?: Date | string | null;
  replyCount?: number;
  imageCount?: number;
  isLocked?: boolean;
  isPinned?: boolean;
  side?: "left" | "right";
}

/** Short Indonesian relative time: "baru saja", "5 mnt lalu", "2 jam lalu"… */
function timeAgo(value: Date | string) {
  const seconds = Math.max(
    0,
    Math.floor((Date.now() - new Date(value).getTime()) / 1000),
  );
  if (seconds < 60) return "baru saja";
  const steps: [number, string][] = [
    [60, "mnt"],
    [24, "jam"],
    [30, "hari"],
    [12, "bln"],
  ];
  let n = Math.floor(seconds / 60);
  for (const [size, unit] of steps) {
    if (n < size) return `${n} ${unit} lalu`;
    n = Math.floor(n / size);
  }
  return `${n} thn lalu`;
}

export function ThreadPreview({
  children,
  subject,
  excerpt,
  image,
  boardCode,
  isNsfw = false,
  isSpoiler = false,
  postNumber,
  createdAt,
  replyCount,
  imageCount,
  isLocked = false,
  isPinned = false,
  side = "right",
}: ThreadPreviewProps) {
  const { autoPlayGif } = useNav();
  const isMobile = useIsMobile();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const hasContent = !!(subject || excerpt || image);
  const isEnabled = mounted && !isMobile && hasContent;
  const isHidden = isNsfw || isSpoiler;
  const hasStats = replyCount !== undefined || imageCount !== undefined;

  return (
    <HoverCard
      openDelay={450}
      closeDelay={100}
      open={isEnabled ? undefined : false}
    >
      <HoverCardTrigger asChild>
        <div className="inline-block w-full outline-none">{children}</div>
      </HoverCardTrigger>

      {isEnabled && (
        <HoverCardContent
          side={side}
          align="start"
          sideOffset={10}
          className="z-[100] w-80 overflow-hidden rounded-lg border-border/70 bg-card p-0 shadow-xl"
        >
          {/* Meta line, in the same mono style as a post header */}
          <div className="flex items-center gap-1.5 px-3 pt-2.5 font-mono text-[10px] text-muted-foreground">
            <span className="font-bold text-accent">/{boardCode}/</span>
            {postNumber != null && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">No.{postNumber}</span>
              </>
            )}
            {createdAt && (
              <>
                <span aria-hidden="true">·</span>
                <span>{timeAgo(createdAt)}</span>
              </>
            )}
            {(isPinned || isLocked) && (
              <span className="ml-auto flex items-center gap-1">
                {isPinned && (
                  <Pin className="size-3 fill-accent text-accent" aria-label="Disematkan" />
                )}
                {isLocked && (
                  <Lock className="size-3" aria-label="Dikunci" />
                )}
              </span>
            )}
          </div>

          <div className="flex gap-3 px-3 pb-3 pt-2">
            {image && (
              <div className="relative size-24 shrink-0 overflow-hidden rounded-md border border-border/60 bg-muted">
                <img
                  src={getThumbnailUrl(image, 192, 192, "fill", !autoPlayGif)}
                  alt=""
                  className={cn(
                    "h-full w-full object-cover",
                    isHidden && "scale-110 blur-xl opacity-70",
                  )}
                />
                {isHidden && (
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="rounded bg-black/65 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                      {isNsfw ? "NSFW" : "Spoiler"}
                    </span>
                  </span>
                )}
              </div>
            )}

            <div className="min-w-0 flex-1">
              {subject && (
                <h3 className="mb-1 line-clamp-2 text-[13px] font-bold leading-snug text-foreground">
                  {subject}
                </h3>
              )}
              {excerpt ? (
                <div
                  className={cn(
                    "text-xs leading-relaxed text-foreground/80 break-words",
                    subject ? "line-clamp-4" : "line-clamp-6",
                  )}
                >
                  <FormattedText content={excerpt} preview />
                </div>
              ) : (
                !subject && (
                  <span className="text-xs text-muted-foreground">
                    Tidak ada teks.
                  </span>
                )
              )}
            </div>
          </div>

          {hasStats && (
            <div className="flex items-center gap-1.5 border-t border-border/60 bg-muted/30 px-3 py-1.5 font-mono text-[10px] text-muted-foreground tabular-nums">
              {replyCount ? (
                <span>
                  <span className="font-bold text-foreground">{replyCount}</span> balasan
                </span>
              ) : (
                <span>Belum ada balasan</span>
              )}
              {!!imageCount && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    <span className="font-bold text-foreground">{imageCount}</span> gambar
                  </span>
                </>
              )}
            </div>
          )}
        </HoverCardContent>
      )}
    </HoverCard>
  );
}
