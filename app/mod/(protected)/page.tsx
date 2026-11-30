import { ModerationDashboard } from "@/components/moderation-dashboard";
import { ModerationBoardFilter } from "@/components/moderation-board-filter";
import {
  getPendingReports,
  getModeratorAuthorizer,
} from "@/lib/actions/moderation.actions";
import { getBoardList } from "@/lib/actions/home.actions";
import { Suspense } from "react";

async function ModDashboardWrapper({
  page,
  boardCode,
}: {
  page: string;
  boardCode?: string;
}) {
  const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
  const limit = 20;
  const offset = (currentPage - 1) * limit;

  const [user, allBoards] = await Promise.all([
    getModeratorAuthorizer(),
    getBoardList(),
  ]);

  let boards = allBoards as any[];
  if (user.role === "janitor" && user.janitorBoards) {
    boards = boards.filter((b) => user.janitorBoards.includes(b.id));
  }
  const selectedBoard = boards.find((b) => b.code === boardCode);

  const { reports: pendingReports, total: pendingTotal } =
    await getPendingReports(limit, offset, selectedBoard?.id);
  const totalPages = Math.ceil(pendingTotal / limit);

  return (
    <div className="space-y-4">
      <ModerationBoardFilter
        boards={boards as any}
        selectedBoardCode={boardCode}
        baseUrl="/mod"
      />

      <ModerationDashboard
        initialPendingReports={pendingReports as any}
        pendingTotal={pendingTotal}
        currentPage={currentPage}
        totalPages={totalPages}
        boardCode={boardCode}
        userRole={user.role}
      />
    </div>
  );
}

export default async function ModPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; board?: string }>;
}) {
  const { page = "1", board: boardCode } = await searchParams;

  return (
    <div className="space-y-4 sm:space-y-6">
      <header className="border-b border-border/50 pb-3">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-balance">
          Antrian Laporan
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          Tinjau dan ambil tindakan terhadap laporan dari pengguna
        </p>
      </header>

      <Suspense
        fallback={
          <div className="space-y-3 animate-pulse">
            <div className="h-8 w-48 bg-muted/40 rounded-full" />
            <div className="h-80 bg-muted/25 rounded-2xl" />
          </div>
        }
      >
        <ModDashboardWrapper page={page} boardCode={boardCode} />
      </Suspense>
    </div>
  );
}
