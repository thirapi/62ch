"use client";

import { safeHttpUrl } from "@/lib/utils/image-validation";
import { getFeedImageUrl, getThumbnailUrl } from "@/lib/utils/image";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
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
import { FormattedDate } from "@/components/formatted-date";
import {
  bulkResolveReports,
  bulkDismissReports,
} from "@/lib/actions/moderation.actions";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

function parseReportReason(rawReason: string) {
  const isAi = rawReason.includes("[AI DETECTION]");
  let cleaned = rawReason.replace(/\[AI DETECTION\]\s*/g, "").trim();
  // Deduplicate repeated "Berpotensi melanggar: Berpotensi melanggar:"
  cleaned = cleaned.replace(
    /^(Berpotensi melanggar:\s*)+/i,
    "Berpotensi melanggar: ",
  );
  return { isAi, text: cleaned || rawReason };
}

// Only needed once a report is opened: keep it (and its dialogs) out of the initial bundle.
const ModActions = dynamic(
  () => import("@/components/mod-actions").then((m) => m.ModActions),
  {
    loading: () => (
      <div className="h-24 rounded-lg bg-muted/30 animate-pulse" aria-hidden="true" />
    ),
  },
);

function getPaginationRange(current: number, total: number): (number | "...")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | "...")[] = [];
  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || (i >= current - 1 && i <= current + 1)) {
      pages.push(i);
    } else if (pages[pages.length - 1] !== "...") {
      pages.push("...");
    }
  }
  return pages;
}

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
  const [selectedIds, setSelectedIds] = useState<Set<number>>(() => new Set());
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

  // Keyboard shortcuts on desktop (j/k navigate, Escape closes).
  // The active id lives in a ref so the listener isn't re-bound on every selection.
  const activeIdRef = useRef(activeReportId);
  activeIdRef.current = activeReportId;

  useEffect(() => {
    if (!isDesktop || initialPendingReports.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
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

      const currentId = activeIdRef.current;

      if (e.key === "Escape" && currentId !== null) {
        setActiveReportId(null);
        return;
      }

      if (e.key === "j" || e.key === "k") {
        e.preventDefault();
        const len = initialPendingReports.length;
        const currentIndex = initialPendingReports.findIndex(
          (r) => r.id === currentId,
        );
        const nextIndex =
          e.key === "j"
            ? currentIndex < len - 1
              ? currentIndex + 1
              : 0
            : currentIndex > 0
              ? currentIndex - 1
              : len - 1;
        setActiveReportId(initialPendingReports[nextIndex].id);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDesktop, initialPendingReports]);

  const toggleSelect = useCallback((id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const openReport = useCallback(
    (id: number) => {
      setActiveReportId((current) =>
        current === id && isDesktop ? null : id,
      );
    },
    [isDesktop],
  );

  const allSelected =
    initialPendingReports.length > 0 &&
    selectedIds.size === initialPendingReports.length;

  const selectAll = () => {
    setSelectedIds(
      allSelected ? new Set() : new Set(initialPendingReports.map((r) => r.id)),
    );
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
    if (selectedIds.size === 0) return;

    const ids = Array.from(selectedIds);
    setIsProcessing(true);
    try {
      const result =
        action === "resolve"
          ? await bulkResolveReports(ids)
          : await bulkDismissReports(ids);

      if (result?.success) {
        toast({
          title: "Sukses",
          description: `${ids.length} laporan berhasil diperbarui`,
        });
        setSelectedIds(new Set());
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
      <div className="sticky top-13 md:top-15 z-20 rounded-lg border border-border/70 bg-card/95 backdrop-blur-sm px-3 py-2 flex flex-wrap items-center justify-between gap-2 shadow-xs">
        <div className="flex items-center gap-3">
          <label
            htmlFor="select-all-reports"
            className="flex items-center gap-2 text-xs font-medium cursor-pointer select-none text-muted-foreground hover:text-foreground touch-manipulation"
          >
            <Checkbox
              id="select-all-reports"
              checked={allSelected}
              onCheckedChange={selectAll}
            />
            <span className="tabular-nums">{selectedIds.size} terpilih</span>
          </label>

          <div
            className="flex items-center rounded-md border border-border/70 bg-background p-0.5"
            role="group"
            aria-label="Kepadatan tampilan"
          >
            <Button
              type="button"
              variant={isCompact ? "ghost" : "secondary"}
              size="icon"
              onClick={() => setIsCompact(false)}
              className="h-6 w-6 rounded-sm touch-manipulation"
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
              className="h-6 w-6 rounded-sm touch-manipulation"
              aria-label="Tampilan kompak"
              aria-pressed={isCompact}
              title="Tampilan kompak"
            >
              <LayoutList className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {selectedIds.size > 0 ? (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-7 rounded-md bg-accent/15 text-accent hover:bg-accent/25 px-2.5 text-xs font-medium touch-manipulation"
                onClick={() => setPendingBulkAction("resolve")}
                disabled={isProcessing}
              >
                <CheckCircle className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                Selesaikan
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 rounded-md px-2.5 text-xs font-medium touch-manipulation"
                onClick={() => setPendingBulkAction("dismiss")}
                disabled={isProcessing}
              >
                <XCircle className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                Abaikan
              </Button>
            </div>
          ) : (
            <Badge
              variant="secondary"
              className="rounded-full border-none bg-muted px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground"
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
        {/* Reports List */}
        <div className="min-w-0 rounded-xl border border-border/70 bg-card divide-y divide-border/60 overflow-hidden shadow-xs">
          {initialPendingReports.map((report) => (
            <ReportRow
              key={report.id}
              report={report}
              isSelected={selectedIds.has(report.id)}
              isActive={activeReportId === report.id}
              isCompact={isCompact}
              onToggleSelect={toggleSelect}
              onOpen={openReport}
            />
          ))}

          {initialPendingReports.length === 0 && (
            <div className="py-12 text-center text-muted-foreground bg-card">
              <MessageSquare
                className="h-7 w-7 mx-auto mb-2 opacity-30"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-foreground">
                Antrian Kosong
              </p>
              <p className="text-xs mt-1 max-w-xs mx-auto">
                Semua laporan telah diselesaikan.
              </p>
            </div>
          )}

          {/* Modern Responsive Pagination */}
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

                {getPaginationRange(currentPage, totalPages).map((page, idx) =>
                  page === "..." ? (
                    <span
                      key={`dots-${idx}`}
                      className="px-1 text-xs text-muted-foreground select-none shrink-0"
                    >
                      …
                    </span>
                  ) : (
                    <Button
                      key={page}
                      variant={page === currentPage ? "default" : "ghost"}
                      size="sm"
                      asChild={page !== currentPage}
                      className={cn(
                        "h-8 w-8 shrink-0 rounded-lg p-0 text-xs tabular-nums",
                        page === currentPage &&
                          "bg-accent text-accent-foreground hover:bg-accent/90 font-semibold pointer-events-none",
                      )}
                    >
                      {page === currentPage ? (
                        <span>{page}</span>
                      ) : (
                        <Link href={pageHref(page)}>{page}</Link>
                      )}
                    </Button>
                  ),
                )}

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

        {/* Desktop Split-View Inspector */}
        {isDesktop && activeReport && (
          <aside
            aria-label="Detail laporan"
            className="hidden lg:flex flex-col sticky top-18 max-h-[calc(100dvh-6rem)] rounded-xl border border-border/70 bg-card p-4 shadow-sm"
          >
            <div className="flex shrink-0 items-center justify-between pb-3 mb-3.5 border-b border-border/60">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm font-semibold tracking-tight">
                  Detail Laporan
                </span>
                <Badge
                  variant="secondary"
                  className="h-5 rounded-full border-none bg-muted px-2 font-mono text-[10px]"
                >
                  #{activeReport.id}
                </Badge>
                <span className="text-[11px] text-muted-foreground hidden xl:inline">
                  j/k · Esc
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
                ? `Selesaikan ${selectedIds.size} laporan?`
                : `Abaikan ${selectedIds.size} laporan?`}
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

const ReportRow = memo(function ReportRow({
  report,
  isSelected,
  isActive,
  isCompact,
  onToggleSelect,
  onOpen,
}: {
  report: Report;
  isSelected: boolean;
  isActive: boolean;
  isCompact: boolean;
  onToggleSelect: (id: number) => void;
  onOpen: (id: number) => void;
}) {
  const { isAi, text: reasonText } = useMemo(
    () => parseReportReason(report.reason),
    [report.reason],
  );
  const thumbUrl = safeHttpUrl(report.image);

  return (
    <div
      style={{ contentVisibility: "auto", containIntrinsicSize: "auto 96px" }}
      className={cn(
        "relative flex items-start gap-2.5 transition-colors",
        isAi && "border-l-2 border-l-violet-500/70",
        isActive
          ? "bg-accent/10 ring-1 ring-inset ring-accent/40"
          : isSelected
            ? "bg-primary/5"
            : "hover:bg-muted/40",
        isCompact ? "px-3 py-2.5" : "px-3.5 py-3.5",
      )}
    >
      <div className="flex h-6 w-6 shrink-0 items-center justify-center mt-0.5">
        <Checkbox
          checked={isSelected}
          onCheckedChange={() => onToggleSelect(report.id)}
          aria-label={`Pilih laporan #${report.id}`}
        />
      </div>

      <button
        type="button"
        onClick={() => onOpen(report.id)}
        className="flex-1 min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md touch-manipulation"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 mb-1.5">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0 text-[11px]">
            {report.boardCode && (
              <span className="rounded-full bg-accent/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-accent">
                /{report.boardCode}/
              </span>
            )}
            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground uppercase">
              {report.contentType === "thread" ? "OP" : "Reply"}
            </span>
            <span className="font-mono text-muted-foreground tabular-nums">
              No.{report.postNumber ?? report.contentId}
            </span>
            {isAi && (
              <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/12 px-2 py-0.5 text-[10px] font-semibold text-violet-600 dark:text-violet-400">
                <Bot className="h-3 w-3 shrink-0" aria-hidden="true" />
                Deteksi AI
              </span>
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
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-border/60 bg-muted">
              <Image
                src={getThumbnailUrl(thumbUrl, 112, 112, "fill", true)}
                alt="Pratinjau lampiran laporan"
                decoding="async"
                width={56}
                height={56}
                loading="lazy"
                className="h-full w-full object-cover"
                unoptimized
              />
            </div>
          )}
          <div className="min-w-0 flex-1 space-y-1.5">
            <p
              className={cn(
                "text-xs sm:text-sm font-semibold leading-snug text-pretty break-words",
                isCompact ? "line-clamp-1" : "line-clamp-2",
              )}
            >
              {reasonText}
            </p>
            {!isCompact && report.content && (
              <p className="rounded-md border-l-2 border-border bg-muted/40 px-2.5 py-1.5 text-xs text-muted-foreground line-clamp-2 break-words">
                {report.content}
              </p>
            )}
            {!isCompact && report.ipAddress && (
              <p className="font-mono text-[10px] text-muted-foreground/80 truncate tabular-nums">
                IP: {report.ipAddress}
              </p>
            )}
          </div>
        </div>
      </button>
    </div>
  );
});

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
  const { isAi, text: reasonText } = parseReportReason(report.reason);

  return (
    <div className="space-y-4">
      {/* Summary & Reason */}
      <section className="rounded-xl border border-border/60 bg-muted/30 p-3.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {report.boardCode && (
              <Badge
                variant="secondary"
                className="rounded-full border-none bg-accent/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-accent"
              >
                /{report.boardCode}/
              </Badge>
            )}
            <Badge
              variant="secondary"
              className="rounded-full border-none bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
            >
              {report.contentType === "thread" ? "Thread OP" : "Balasan"}
            </Badge>
            {isAi && (
              <Badge
                variant="secondary"
                className="gap-1 rounded-full border-none bg-violet-500/12 px-2 py-0.5 text-[10px] font-semibold text-violet-600 dark:text-violet-400"
              >
                <Bot className="h-3 w-3" aria-hidden="true" />
                Deteksi AI
              </Badge>
            )}
          </div>
          <FormattedDate
            date={report.reportedAt}
            compact
            className="font-mono text-[10px] text-muted-foreground tabular-nums"
          />
        </div>
        <p className="text-xs sm:text-sm font-medium leading-relaxed break-words">
          {reasonText}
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
            className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
          >
            <span>Lihat Thread</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>

        <div className="rounded-xl border border-border/60 bg-background p-3.5 space-y-3">
          {imageUrl && (
            <a
              href={imageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative block aspect-video w-full overflow-hidden rounded-lg border border-border/60 bg-black/5"
            >
              <Image
                src={getFeedImageUrl(imageUrl, 840)}
                alt="Lampiran konten yang dilaporkan"
                fill
                className="object-contain"
                unoptimized
              />
              <span className="absolute bottom-2 right-2 rounded-md bg-background/90 backdrop-blur-sm px-2.5 py-1 text-[11px] font-medium shadow-xs">
                Buka Gambar
              </span>
            </a>
          )}
          <div className="max-h-56 overflow-y-auto overscroll-contain pr-1">
            <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words">
              {report.content}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
            <span className="truncate font-medium">Penulis: {report.author}</span>
            <span className="font-mono text-[11px] tabular-nums">
              No.{report.postNumber ?? report.contentId}
            </span>
          </div>
        </div>
      </section>

      {/* Metadata */}
      <section className="space-y-2">
        <h4 className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
          <History className="h-3.5 w-3.5" aria-hidden="true" />
          Metadata
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-border/60 bg-muted/30 p-3 min-w-0">
            <span className="block text-[11px] font-medium text-muted-foreground mb-0.5">
              IP Address
            </span>
            <span className="block truncate font-mono text-xs font-semibold" title={report.ipAddress || undefined}>
              {report.ipAddress || "Tidak diketahui"}
            </span>
          </div>
          <div className="rounded-xl border border-border/60 bg-muted/30 p-3">
            <span className="block text-[11px] font-medium text-muted-foreground mb-0.5">
              Status IP
            </span>
            <Badge
              variant={report.isBanned ? "destructive" : "secondary"}
              className="h-5 rounded-full border-none px-2.5 text-[10px] font-medium"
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
