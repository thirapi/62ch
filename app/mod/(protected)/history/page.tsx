import Link from "next/link";
import {
  ExternalLink,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ModerationBoardFilter } from "@/components/moderation-board-filter";
import { getResolvedReports } from "@/lib/actions/moderation.actions";
import { getBoardList } from "@/lib/actions/home.actions";
import { cn } from "@/lib/utils";
import { HistoryDetailDialog } from "@/components/history-detail-dialog";
import { FormattedDate } from "@/components/formatted-date";
import { Suspense } from "react";

async function ModHistoryWrapper({
  page,
  boardCode,
}: {
  page: string;
  boardCode?: string;
}) {
  const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
  const limit = 50;
  const offset = (currentPage - 1) * limit;

  const boards = (await getBoardList()) as any[];
  const selectedBoard = boards.find((b) => b.code === boardCode);

  const { reports, total } = await getResolvedReports(
    limit,
    offset,
    selectedBoard?.id,
  );
  const totalPages = Math.ceil(total / limit);

  const pageHref = (pageNum: number) =>
    `/mod/history?page=${pageNum}${boardCode ? `&board=${boardCode}` : ""}`;

  return (
    <div className="space-y-4">
      <ModerationBoardFilter
        boards={boards}
        selectedBoardCode={boardCode}
        baseUrl="/mod/history"
      />

      {total === 0 ? (
        <div className="py-16 text-center text-muted-foreground rounded-2xl bg-muted/25">
          <CheckCircle
            className="h-8 w-8 mx-auto mb-3 opacity-30"
            aria-hidden="true"
          />
          <p className="text-base font-semibold text-foreground">
            Belum ada riwayat
          </p>
          <p className="text-xs mt-1">
            Silakan selesaikan beberapa laporan terlebih dahulu.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile List */}
          <div className="divide-y divide-border/50 md:hidden">
            {reports?.map((report: any) => (
              <div
                key={report.id}
                style={{ contentVisibility: "auto" }}
                className="py-3 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <Badge
                      variant="secondary"
                      className="h-4 rounded-full border-none bg-muted/70 px-2 font-mono text-[10px] text-muted-foreground"
                    >
                      {report.contentType === "thread" ? "Thread" : "Reply"}
                    </Badge>
                    {report.boardCode && (
                      <Badge
                        variant="secondary"
                        className="h-4 rounded-full border-none px-2 font-mono text-[10px] text-accent bg-accent/15"
                      >
                        /{report.boardCode}/
                      </Badge>
                    )}
                    <Badge
                      variant="secondary"
                      className={cn(
                        "h-4 rounded-full px-2 text-[10px] font-medium border-none",
                        report.status === "resolved"
                          ? "bg-green-500/15 text-green-700 dark:text-green-400"
                          : "bg-amber-500/15 text-amber-700 dark:text-amber-400",
                      )}
                    >
                      {report.status === "resolved" ? "Disetujui" : "Diabaikan"}
                    </Badge>
                  </div>
                  <HistoryDetailDialog report={report} />
                </div>

                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-snug line-clamp-2 break-words">
                    {report.reason}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2 break-words">
                    “{report.content}”
                  </p>
                </div>

                <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground font-mono">
                  <Link
                    href={`/${report.boardCode || "all"}/thread/${report.parentThreadId}#p${report.postNumber}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-accent hover:underline"
                  >
                    <span>#{report.contentId}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                  {report.resolvedAt ? (
                    <FormattedDate
                      date={report.resolvedAt}
                      compact
                      className="tabular-nums"
                    />
                  ) : (
                    <span>—</span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Borderless Table */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border/50 hover:bg-transparent">
                  <TableHead className="w-[150px] text-xs">Konten</TableHead>
                  <TableHead className="text-xs">Alasan / Isi Laporan</TableHead>
                  <TableHead className="w-[110px] text-xs">Status</TableHead>
                  <TableHead className="w-[160px] text-xs">Waktu</TableHead>
                  <TableHead className="w-[64px] text-right text-xs">
                    Detail
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reports?.map((report: any) => (
                  <TableRow
                    key={report.id}
                    className="border-b border-border/40 hover:bg-muted/35 transition-colors"
                  >
                    <TableCell className="text-xs">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1.5">
                          <Badge
                            variant="secondary"
                            className="h-4 rounded-full border-none bg-muted/70 px-2 font-mono text-[10px] text-muted-foreground"
                          >
                            {report.contentType === "thread"
                              ? "Thread"
                              : "Reply"}
                          </Badge>
                          {report.boardCode && (
                            <Badge
                              variant="secondary"
                              className="h-4 rounded-full border-none px-2 font-mono text-[10px] text-accent bg-accent/15"
                            >
                              /{report.boardCode}/
                            </Badge>
                          )}
                        </div>
                        <Link
                          href={`/${report.boardCode || "all"}/thread/${report.parentThreadId}#p${report.postNumber}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-muted-foreground hover:text-accent hover:underline"
                        >
                          <span>#{report.contentId}</span>
                          <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="max-w-[440px] space-y-0.5">
                        <p
                          className="text-sm font-semibold truncate leading-tight"
                          title={report.reason}
                        >
                          {report.reason}
                        </p>
                        <p
                          className="text-xs text-muted-foreground line-clamp-1"
                          title={report.content}
                        >
                          “{report.content}”
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className={cn(
                          "rounded-full px-2.5 text-[10px] font-medium border-none",
                          report.status === "resolved"
                            ? "bg-green-500/15 text-green-700 dark:text-green-400"
                            : "bg-amber-500/15 text-amber-700 dark:text-amber-400",
                        )}
                      >
                        {report.status === "resolved"
                          ? "Disetujui"
                          : "Diabaikan"}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                      {report.resolvedAt ? (
                        <FormattedDate date={report.resolvedAt} compact />
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <HistoryDetailDialog report={report} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-3 mt-4 pt-4 border-t border-border/50">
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
  );
}

export default async function ModHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; board?: string }>;
}) {
  const { page = "1", board: boardCode } = await searchParams;

  return (
    <div className="space-y-4 sm:space-y-6">
      <header className="border-b border-border/50 pb-3">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-balance">
          Riwayat Penanganan
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          Daftar laporan yang telah ditindaklanjuti
        </p>
      </header>

      <Suspense
        fallback={
          <div className="space-y-3 animate-pulse">
            <div className="h-8 w-48 bg-muted/40 rounded-full" />
            <div className="h-72 bg-muted/25 rounded-2xl" />
          </div>
        }
      >
        <ModHistoryWrapper page={page} boardCode={boardCode} />
      </Suspense>
    </div>
  );
}
