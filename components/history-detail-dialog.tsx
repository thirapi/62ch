"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Eye,
  MessageSquare,
  History as HistoryIcon,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { FormattedDate } from "@/components/formatted-date";

interface Report {
  id: number;
  contentType: string;
  contentId: number;
  reason: string;
  reportedAt: Date;
  content: string;
  author: string;
  status: string;
  resolvedAt?: Date;
  boardCode?: string;
  parentThreadId?: number;
  postNumber?: number;
}

export function HistoryDetailDialog({ report }: { report: Report }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-full hover:text-accent transition-colors touch-manipulation"
          aria-label={`Lihat detail laporan #${report.id}`}
          title="Lihat detail"
        >
          <Eye className="h-4 w-4" aria-hidden="true" />
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md p-0 overflow-hidden gap-0 rounded-2xl overscroll-contain">
        <DialogHeader className="border-b border-border/50 px-5 py-3.5 text-left">
          <DialogTitle className="flex items-center gap-2 text-sm font-semibold">
            <span>Detail Penanganan</span>
            <Badge
              variant="secondary"
              className="h-5 rounded-full border-none bg-muted/70 px-2 font-mono text-[10px]"
            >
              #{report.id}
            </Badge>
          </DialogTitle>
          <DialogDescription className="sr-only">
            Rincian laporan riwayat #{report.id}
          </DialogDescription>
        </DialogHeader>

        <div className="p-5 space-y-4 max-h-[75dvh] overflow-y-auto overscroll-contain">
          {/* Metadata */}
          <section className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <HistoryIcon className="h-3.5 w-3.5" aria-hidden="true" />
              Informasi Dasar
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-muted/35 p-3">
                <span className="block font-mono text-[10px] uppercase text-muted-foreground mb-1">
                  Status
                </span>
                <Badge
                  variant="secondary"
                  className={cn(
                    "h-5 rounded-full px-2.5 text-[10px] font-medium border-none",
                    report.status === "resolved"
                      ? "bg-green-500/15 text-green-700 dark:text-green-400"
                      : "bg-amber-500/15 text-amber-700 dark:text-amber-400",
                  )}
                >
                  {report.status === "resolved" ? "Disetujui" : "Diabaikan"}
                </Badge>
              </div>
              <div className="rounded-xl bg-muted/35 p-3">
                <span className="block font-mono text-[10px] uppercase text-muted-foreground mb-1">
                  Target
                </span>
                <span className="font-mono text-xs font-semibold">
                  {report.contentType === "thread" ? "Thread" : "Reply"} #
                  {report.contentId}
                </span>
              </div>
            </div>
            {report.resolvedAt && (
              <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                Ditangani: <FormattedDate date={report.resolvedAt} />
              </p>
            )}
          </section>

          {/* Reason */}
          <section className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Alasan Pelaporan
            </div>
            <div className="rounded-xl bg-muted/35 p-3.5 text-sm leading-relaxed break-words">
              “{report.reason}”
            </div>
          </section>

          {/* Content */}
          <section className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              Isi Konten Terkait
            </div>
            <div className="rounded-xl bg-muted/35 p-3.5 text-sm leading-relaxed break-words whitespace-pre-wrap max-h-48 overflow-y-auto overscroll-contain">
              {report.content}
            </div>
            <div className="flex items-center justify-between gap-2 pt-1 font-mono text-[11px] text-muted-foreground">
              <span className="truncate">Penulis: {report.author}</span>
              <Link
                href={`/${report.boardCode || "all"}/thread/${report.parentThreadId}#p${report.postNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 text-accent hover:underline"
              >
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                Lihat Thread
              </Link>
            </div>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
