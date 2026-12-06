import { Suspense } from "react";
import {
  getModRecentPosts,
  getModeratorAuthorizer,
} from "@/lib/actions/moderation.actions";
import { getBoardList } from "@/lib/actions/home.actions";
import { ModerationBoardFilter } from "@/components/moderation-board-filter";
import { RecentPostsFeed } from "@/components/mod/recent-posts-feed";

async function RecentPostsWrapper({
  page,
  boardCode,
}: {
  page: string;
  boardCode?: string;
}) {
  const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
  const limit = 30;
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

  const { posts, total } = await getModRecentPosts(
    limit,
    offset,
    selectedBoard?.id,
  );
  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-4">
      <ModerationBoardFilter
        boards={boards}
        selectedBoardCode={boardCode}
        baseUrl="/mod/recent"
      />

      <RecentPostsFeed
        posts={posts}
        total={total}
        currentPage={currentPage}
        totalPages={totalPages}
        boardCode={boardCode}
        userRole={user.role}
      />
    </div>
  );
}

export default async function ModRecentPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; board?: string }>;
}) {
  const { page = "1", board: boardCode } = await searchParams;

  return (
    <div className="space-y-4 sm:space-y-6">
      <header className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-balance">
          Post Terbaru
        </h1>
        <p className="text-sm text-muted-foreground">
          Pantau thread dan balasan terbaru secara proaktif
        </p>
      </header>

      <Suspense
        fallback={
          <div className="space-y-3 animate-pulse">
            <div className="h-8 w-48 bg-muted/40 rounded-lg" />
            <div className="h-80 bg-muted/25 rounded-lg border border-border/60" />
          </div>
        }
      >
        <RecentPostsWrapper page={page} boardCode={boardCode} />
      </Suspense>
    </div>
  );
}
