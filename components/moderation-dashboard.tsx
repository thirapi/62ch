"use client";

import { safeHttpUrl } from "@/lib/utils/image-validation";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Bot,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  History,
  LayoutGrid,
  LayoutList,
  MessageSquare,
  ShieldAlert,
  X,
  XCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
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
import { ModActions } from "@/components/mod-actions";
import { FormattedDate } from "@/components/formatted-date";
import {
  bulkResolveReports,
  bulkDismissReports,
} from "@/lib/actions/moderation.actions";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface Report {
  id: number;
  contentType: string;
  contentId: number;
  reason: string;
  reportedAt: Date;
  content: string;
  author: string;
  ipAddress?: string | null;
  status: string;
  isLocked?: boolean;
  isPinned?: boolean;
  isBanned?: boolean;
  boardCode?: string;
  parentThreadId?: number;
  postNumber?: number;
  image?: string;
  imageMetadata?: any;
}

interface ModerationDashboardProps {
  initialPendingReports: Report[];
  pendingTotal: number;
  currentPage: number;
  totalPages: number;
  boardCode?: string;
  userRole?: string | null;
}

function useIsDesktopLg() {
  const [isDesktop, setIsDesktop] = useState(true);

  useEffect(() => {
    const mql = window.matchMedia("(min-width: 1024px)");
    const onChange = () => setIsDesktop(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return isDesktop;
}

export function ModerationDashboard({
  initialPendingReports,
  pendingTotal,
  currentPage,
  totalPages,
  boardCode,
  userRole,
}: ModerationDashboardProps) {
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isCompact, setIsCompact] = useState(false);
  const [activeReportId, setActiveReportId] = useState<number | null>(null);
  const [pendingBulkAction, setPendingBulkAction] = useState<
    "resolve" | "dismiss" | null
  >(null);

  const isDesktop = useIsDesktopLg();
  const { toast } = useToast();
  const router = useRouter();

  const activeReport = useMemo(
    () => initialPendingReports.find((r) => r.id === activeReportId) ?? null,
    [activeReportId, initialPendingReports],
  );

  // Keyboard shortcuts on desktop (j/k navigate, Escape closes)
  useEffect(() => {
    if (!isDesktop || initialPendingReports.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "Escape" && activeReportId !== null) {
        setActiveReportId(null);
        return;
      }

      if (e.key === "j" || e.key === "k") {
        e.preventDefault();
        const currentIndex = initialPendingReports.findIndex(
          (r) => r.id === activeReportId,
        );
        if (e.key === "j") {
          const nextIndex =
            currentIndex < initialPendingReports.length - 1
              ? currentIndex + 1
              : 0;
          setActiveReportId(initialPendingReports[nextIndex].id);
        } else {
          const prevIndex =
            currentIndex > 0
              ? currentIndex - 1
              : initialPendingReports.length - 1;
          setActiveReportId(initialPendingReports[prevIndex].id);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDesktop, initialPendingReports, activeReportId]);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const selectAll = () => {
    if (selectedIds.length === initialPendingReports.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(initialPendingReports.map((r) => r.id));
    }
  };

  const handleActionSuccess = () => {
    if (!isDesktop) {
      setActiveReportId(null);
      return;
    }
    const idx = initialPendingReports.findIndex((r) => r.id === activeReportId);
    const remaining = initialPendingReports.filter(
      (r) => r.id !== activeReportId,
    );
    if (remaining.length === 0) {
      setActiveReportId(null);
    } else {
      const next = remaining[Math.min(idx, remaining.length - 1)];
      setActiveReportId(next?.id ?? null);
    }
  };

  async function executeBulkAction(action: "resolve" | "dismiss") {
    if (selectedIds.length === 0) return;

    setIsProcessing(true);
    try {
      const result =
        action === "resolve"
          ? await bulkResolveReports(selectedIds)
          : await bulkDismissReports(selectedIds);

      if (result?.success) {
        toast({
          title: "Sukses",
          description: `${selectedIds.length} laporan berhasil diperbarui`,
        });
        setSelectedIds([]);
        setActiveReportId(null);
        setPendingBulkAction(null);
        router.refresh();
      } else {
        toast({
          title: "Kesalahan",
          description: result?.error || "Gagal melakukan tindakan massal",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Bulk action error:", error);
    } finally {
      setIsProcessing(false);
    }
  }

  const pageHref = (pageNum: number) => {
    const params = new URLSearchParams();
    params.set("page", String(pageNum));
    if (boardCode) params.set("board", boardCode);
    return `/mod?${params.toString()}`;
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Sticky Utility Bar */}
      <div className="sticky top-12 md:top-14 z-20 -mx-3 sm:-mx-4 border-b border-border/50 bg-background/95 px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <label
            htmlFor="select-all-reports"
            className="flex items-center gap-2 text-xs font-medium cursor-pointer select-none text-muted-foreground hover:text-foreground touch-manipulation"
          >
            <Checkbox
              id="select-all-reports"
              checked={
                selectedIds.length === initialPendingReports.length &&
                initialPendingReports.length > 0
              }
              onCheckedChange={selectAll}
            />
            <span className="tabular-nums">Terpilih {selectedIds.length}</span>
          </label>

          <div
            className="flex items-center rounded-full bg-muted/50 p-0.5"
            role="group"
            aria-label="Kepadatan tampilan"
          >
            <Button
              type="button"
              variant={isCompact ? "ghost" : "secondary"}
              size="icon"
              onClick={() => setIsCompact(false)}
              className="h-7 w-7 rounded-full touch-manipulation"
              aria-label="Tampilan detail"
              aria-pressed={!isCompact}
              title="Tampilan detail"
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant={isCompact ? "secondary" : "ghost"}
              size="icon"
              onClick={() => setIsCompact(true)}
              className="h-7 w-7 rounded-full touch-manipulation"
              aria-label="Tampilan kompak"
              aria-pressed={isCompact}
              title="Tampilan kompak"
            >
              <LayoutList className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {selectedIds.length > 0 ? (
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-8 rounded-full bg-accent/15 text-accent hover:bg-accent/25 px-3 text-xs touch-manipulation"
                onClick={() => setPendingBulkAction("resolve")}
                disabled={isProcessing}
              >
                <CheckCircle className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                Selesaikan
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 rounded-full bg-muted/50 hover:bg-muted px-3 text-xs touch-manipulation"
                onClick={() => setPendingBulkAction("dismiss")}
                disabled={isProcessing}
              >
                <XCircle className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                Abaikan
              </Button>
            </div>
          ) : (
            <Badge
              variant="secondary"
              className="rounded-full border-none bg-muted/60 px-2.5 py-0.5 font-mono text-[11px] tabular-nums text-muted-foreground"
            >
              {pendingTotal} Pending
            </Badge>
          )}
        </div>
      </div>

      {/* Main Split Container */}
      <div
        className={cn(
          "grid gap-6 items-start",
          isDesktop && activeReport
            ? "lg:grid-cols-[minmax(0,1fr)_420px]"
            : "grid-cols-1",
        )}
      >
        {/* Reports List (Borderless hairline-divided list) */}
        <div className="min-w-0 divide-y divide-border/50">
          {initialPendingReports.map((report) => {
            const isSelected = selectedIds.includes(report.id);
            const isActive = activeReportId === report.id;
            const isAi = report.reason.includes("[AI DETECTION]");
            const thumbUrl = safeHttpUrl(report.image);

            return (
              <div
                key={report.id}
                style={{ contentVisibility: "auto" }}
                className={cn(
                  "relative flex items-start gap-2 rounded-xl transition-colors",
                  isActive
                    ? "bg-accent/10"
                    : isSelected
                      ? "bg-primary/5"
                      : isAi
                        ? "bg-amber-500/5 hover:bg-amber-500/10"
                        : "hover:bg-muted/40",
                  isCompact ? "px-2 py-2" : "px-2.5 py-3",
                )}
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center">
                  <Checkbox
                    checked={isSelected}
                    onCheckedChange={() => toggleSelect(report.id)}
                    aria-label={`Pilih laporan #${report.id}`}
                  />
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setActiveReportId(isActive && isDesktop ? null : report.id)
                  }
                  className="flex-1 min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg touch-manipulation"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <Badge
                        variant="secondary"
                        className="h-4 rounded-full border-none bg-muted/70 px-2 text-[10px] font-mono text-muted-foreground"
                      >
                        {report.contentType === "thread" ? "Thread" : "Reply"}
                      </Badge>
                      <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                        #{report.contentId}
                      </span>
                      {report.boardCode && (
                        <Badge
                          variant="secondary"
                          className="h-4 rounded-full border-none px-2 font-mono text-[10px] text-accent bg-accent/15"
                        >
                          /{report.boardCode}/
                        </Badge>
                      )}
                      {isAi && (
                        <Badge
                          variant="secondary"
                          className="h-4 rounded-full border-none px-2 text-[10px] bg-amber-500/15 text-amber-700 dark:text-amber-400 gap-0.5"
                        >
                          <Bot className="h-2.5 w-2.5" aria-hidden="true" />
                          AI
                        </Badge>
                      )}
                    </div>

                    <FormattedDate
                      date={report.reportedAt}
                      compact
                      className="shrink-0 font-mono text-[10px] text-muted-foreground tabular-nums"
                    />
                  </div>

                  <div className="flex gap-3 items-start">
                    {!isCompact && thumbUrl && (
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-muted">
                        <Image
                          src={thumbUrl}
                          alt="Pratinjau lampiran laporan"
                          width={56}
                          height={56}
                          loading="lazy"
                          className="h-full w-full object-cover"
                          unoptimized
                        />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p
                        className={cn(
                          "text-sm font-semibold leading-snug text-pretty",
                          isCompact ? "line-clamp-1" : "line-clamp-2",
                        )}
                      >
                        {report.reason}
                      </p>
                      {!isCompact && (
                        <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2 break-words">
                          “{report.content}”
                        </p>
                      )}
                    </div>
                  </div>
                </button>
              </div>
            );
          })}

          {initialPendingReports.length === 0 && (
            <div className="py-16 text-center text-muted-foreground rounded-2xl bg-muted/25">
              <MessageSquare
                className="h-8 w-8 mx-auto mb-3 opacity-30"
                aria-hidden="true"
              />
              <p className="text-base font-semibold text-foreground">
                Antrian Kosong
              </p>
              <p className="text-xs mt-1 max-w-xs mx-auto">
                Semua laporan telah diselesaikan.
              </p>
            </div>
          )}

          {/* Pagination (preserves board filter) */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-3 mt-4 pt-4">
              <Button
                variant="ghost"
                size="sm"
                disabled={currentPage <= 1}
                asChild={currentPage > 1}
                className="h-8 rounded-full"
              >
                {currentPage > 1 ? (
                  <Link href={pageHref(currentPage - 1)}>
                    <ChevronLeft className="h-4 w-4 mr-1" aria-hidden="true" />
                    Prev
                  </Link>
                ) : (
                  <span>
                    <ChevronLeft className="h-4 w-4 mr-1" aria-hidden="true" />
                    Prev
                  </span>
                )}
              </Button>
              <span className="text-xs font-mono text-muted-foreground tabular-nums">
                {currentPage} / {totalPages}
              </span>
              <Button
                variant="ghost"
                size="sm"
                disabled={currentPage >= totalPages}
                asChild={currentPage < totalPages}
                className="h-8 rounded-full"
              >
                {currentPage < totalPages ? (
                  <Link href={pageHref(currentPage + 1)}>
                    Next
                    <ChevronRight className="h-4 w-4 ml-1" aria-hidden="true" />
                  </Link>
                ) : (
                  <span>
                    Next
                    <ChevronRight className="h-4 w-4 ml-1" aria-hidden="true" />
                  </span>
                )}
              </Button>
            </div>
          )}
        </div>

        {/* Desktop Split-View Inspector (Open hairline divider, no heavy card box) */}
        {isDesktop && activeReport && (
          <aside
            aria-label="Detail laporan"
            className="hidden lg:flex flex-col sticky top-[7rem] max-h-[calc(100dvh-8rem)] border-l border-border/50 pl-6"
          >
            <div className="flex shrink-0 items-center justify-between pb-3 mb-3 border-b border-border/50">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm font-semibold">Detail Laporan</span>
                <Badge
                  variant="secondary"
                  className="h-5 rounded-full border-none bg-muted/70 px-2 font-mono text-[10px]"
                >
                  #{activeReport.id}
                </Badge>
                <span className="text-[10px] font-mono text-muted-foreground hidden xl:inline">
                  (j/k, Esc)
                </span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 rounded-full"
                onClick={() => setActiveReportId(null)}
                aria-label="Tutup panel detail"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain pr-1 custom-scrollbar">
              <ReportInspectorBody
                report={activeReport}
                userRole={userRole}
                onActionSuccess={handleActionSuccess}
              />
            </div>
          </aside>
        )}
      </div>

      {/* Mobile / Tablet Bottom Sheet Drawer */}
      {!isDesktop && (
        <Drawer
          open={activeReport !== null}
          onOpenChange={(open) => {
            if (!open) setActiveReportId(null);
          }}
        >
          <DrawerContent className="max-h-[88dvh] overscroll-contain">
            {activeReport && (
              <>
                <DrawerHeader className="border-b border-border/50 px-4 py-3 text-left">
                  <div className="flex items-center justify-between gap-2">
                    <DrawerTitle className="flex items-center gap-2 text-sm font-semibold">
                      <span>Detail Laporan</span>
                      <Badge
                        variant="secondary"
                        className="h-5 rounded-full border-none bg-muted/70 px-2 font-mono text-[10px]"
                      >
                        #{activeReport.id}
                      </Badge>
                    </DrawerTitle>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-full"
                      onClick={() => setActiveReportId(null)}
                      aria-label="Tutup detail laporan"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                  <DrawerDescription className="sr-only">
                    Tinjau konten dan lakukan tindakan moderasi untuk laporan #
                    {activeReport.id}
                  </DrawerDescription>
                </DrawerHeader>
                <div className="overflow-y-auto overscroll-contain px-4 py-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]">
                  <ReportInspectorBody
                    report={activeReport}
                    userRole={userRole}
                    onActionSuccess={handleActionSuccess}
                  />
                </div>
              </>
            )}
          </DrawerContent>
        </Drawer>
      )}

      {/* Bulk Action Confirmation */}
      <AlertDialog
        open={pendingBulkAction !== null}
        onOpenChange={(open) => {
          if (!open) setPendingBulkAction(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingBulkAction === "resolve"
                ? `Selesaikan ${selectedIds.length} laporan?`
                : `Abaikan ${selectedIds.length} laporan?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Semua laporan terpilih akan dipindahkan ke riwayat penanganan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessing}>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={isProcessing}
              onClick={(e) => {
                e.preventDefault();
                if (pendingBulkAction) executeBulkAction(pendingBulkAction);
              }}
            >
              {isProcessing ? "Memproses…" : "Konfirmasi"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function ReportInspectorBody({
  report,
  userRole,
  onActionSuccess,
}: {
  report: Report;
  userRole?: string | null;
  onActionSuccess: () => void;
}) {
  const imageUrl = safeHttpUrl(report.image);

  return (
    <div className="space-y-4">
      {/* Reason */}
      <section className="rounded-xl bg-muted/40 p-3.5">
        <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
          Alasan Laporan
        </p>
        <p className="text-sm font-semibold leading-snug break-words">
          {report.reason}
        </p>
      </section>

      {/* Reported Content */}
      <section className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h4 className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            Konten Dilaporkan
          </h4>
          <Link
            href={`/${report.boardCode || "all"}/thread/${report.parentThreadId}#p${report.postNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
          >
            <span>Lihat Thread</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>

        <div className="rounded-xl bg-muted/30 p-3.5 space-y-3">
          {imageUrl && (
            <Link
              href={imageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative block aspect-video w-full overflow-hidden rounded-lg bg-black/5"
            >
              <Image
                src={imageUrl}
                alt="Lampiran konten yang dilaporkan"
                fill
                className="object-contain"
                unoptimized
              />
              <span className="absolute bottom-2 right-2 rounded-full bg-background/90 px-2.5 py-0.5 text-[10px] font-medium">
                Buka Gambar
              </span>
            </Link>
          )}
          <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
            {report.content}
          </p>
          <div className="flex flex-wrap items-center gap-2 border-t border-border/40 pt-2 font-mono text-[11px] text-muted-foreground">
            <span>Penulis: {report.author}</span>
            <span>•</span>
            <span>No.{report.postNumber ?? report.contentId}</span>
          </div>
        </div>
      </section>

      {/* Metadata */}
      <section className="space-y-2">
        <h4 className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
          <History className="h-3.5 w-3.5" aria-hidden="true" />
          Metadata
        </h4>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-muted/30 p-3 min-w-0">
            <span className="block text-[10px] font-mono uppercase text-muted-foreground mb-0.5">
              IP Address
            </span>
            <span className="block truncate font-mono text-xs font-semibold">
              {report.ipAddress || "Tidak diketahui"}
            </span>
          </div>
          <div className="rounded-xl bg-muted/30 p-3">
            <span className="block text-[10px] font-mono uppercase text-muted-foreground mb-0.5">
              Status IP
            </span>
            <Badge
              variant={report.isBanned ? "destructive" : "secondary"}
              className="h-5 rounded-full border-none px-2 text-[10px]"
            >
              {report.isBanned ? "Terblokir" : "Aktif"}
            </Badge>
          </div>
        </div>
      </section>

      {/* Actions */}
      <section className="border-t border-border/50 pt-3.5 space-y-2.5">
        <h4 className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
          <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
          Kendali Moderasi
        </h4>
        <ModActions
          reportId={report.id}
          contentType={report.contentType}
          contentId={report.contentId}
          ipAddress={report.ipAddress}
          isLocked={report.isLocked}
          isPinned={report.isPinned}
          isBanned={report.isBanned}
          userRole={userRole}
          onSuccess={onActionSuccess}
        />
      </section>
    </div>
  );
}
