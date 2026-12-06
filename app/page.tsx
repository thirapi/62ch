import Image from "next/image";
import Link from "next/link";
import { headers } from "next/headers";
import {
  getBoardList,
  getBoardCategories,
  getLatestPosts,
  getRecentImages,
  getSystemStats,
  getAnnouncements,
} from "@/lib/actions/home.actions";
import { HomeAnnouncement } from "@/components/home-announcement";
import { footerLinks, footerText } from "@/constants/footer";
import { LatestPosts } from "@/components/latest-posts";
import { BoardLink } from "@/components/board-link";
import { SiteFooter } from "@/components/site-footer";
import { RecentImages } from "@/components/recent-images";
import type { Metadata } from "next";
import { BoardEntity, BoardCategoryEntity } from "@/lib/entities/board.entity";

export const metadata: Metadata = {
  title: { absolute: "62chan - Imageboard Indonesia, Forum Anonim" },
  description:
    "62chan adalah imageboard Indonesia: forum anonim tanpa akun untuk diskusi bebas soal anime, teknologi, game, media, hobi, dan humaniora. Posting langsung, tanpa daftar.",
  alternates: {
    canonical: "https://62chan.qzz.io",
  },
};

// Group boards by category based on fscchan structure
function groupBoards(boards: BoardEntity[], categories: BoardCategoryEntity[]) {
  const groups: Map<string, BoardEntity[]> = new Map();

  // Initialize ordered categories from DB
  categories.forEach((cat) => {
    groups.set(cat.name, []);
  });

  // Handle board sorting
  boards.forEach((board) => {
    const key = board.categoryName || "Lainnya";
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key)!.push(board);
  });

  return groups;
}

export default async function HomePage() {
  const headerList = await headers();
  const userAgent = headerList.get("user-agent") || "";
  const isMobile = /mobile/i.test(userAgent);

  // Mobile shows a short list + "muat lebih banyak"; desktop scrolls in a box.
  const postsLimit = isMobile ? 10 : 25;
  const imagesLimit = isMobile ? 8 : 12;

  const [boards, categories, latestPosts, recentImages, announcements] =
    await Promise.all([
      getBoardList(),
      getBoardCategories(),
      getLatestPosts(postsLimit),
      getRecentImages(imagesLimit),
      getAnnouncements(3),
    ]);


  const groupedBoards = groupBoards(boards, categories);
  const categoryNames = Array.from(groupedBoards.keys()).filter(
    (name) => groupedBoards.get(name)!.length > 0,
  );

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header
        className="relative py-8 sm:py-10 text-center overflow-hidden 
             bg-gradient-to-b from-accent/15 to-transparent 
             dark:from-accent/5 dark:to-transparent"
      >
        <div className="container mx-auto px-4 relative">
          <h1 className="flex justify-center">
            <Image
              src="/logo-62chan.svg"
              alt="62chan - Imageboard Indonesia"
              width={1741}
              height={1349}
              priority
              data-theme-origin
              className="w-56 sm:w-72 md:w-80 h-auto max-w-[80vw] object-contain"
            />
          </h1>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 sm:py-8 flex-1 max-w-6xl">
        <HomeAnnouncement announcements={announcements} />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-12 gap-y-8 md:gap-y-10">
          {categoryNames.map((categoryName) => (
              <section key={categoryName}>
              <h2 className="text-xl font-semibold mb-3 text-accent border-b pb-1">
                {categoryName}
              </h2>
                <div className="grid grid-cols-2 md:grid-cols-1 gap-x-4 gap-y-2 md:gap-y-1 text-sm">
                {groupedBoards.get(categoryName)!.map((board) => (
                  <div key={board.id} className="leading-relaxed">
                    <BoardLink
                      boardCode={board.code}
                      className="hover:underline hover:text-accent group flex flex-col md:inline text-left"
                    >
                      <span className="text-accent font-bold leading-none">
                        /{board.code}/
                      </span>
                      <span className="text-foreground/90 md:hidden text-[11px] leading-tight mt-0.5 font-medium break-words">
                        {board.name}
                      </span>
                      <span className="text-foreground md:inline hidden md:ml-1">
                        {" "}
                        - {board.name}
                      </span>
                    </BoardLink>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>

        {/* Activity Section */}
        {(latestPosts.length > 0 || recentImages.length > 0) && (
          <div className="border-t mt-12 pt-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Latest Posts */}
              {latestPosts.length > 0 && (
                <LatestPosts initialPosts={latestPosts} isMobile={isMobile} />
              )}

              {/* Recent Images */}
              {recentImages.length > 0 && (
                <RecentImages initialImages={recentImages} isMobile={isMobile} />
              )}
            </div>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
