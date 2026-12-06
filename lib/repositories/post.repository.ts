import { db } from "@/lib/db"
import { threads, replies, boards } from "@/lib/db/schema"
import { desc, eq, isNotNull, and, sql, count, gt, lt, inArray } from "drizzle-orm"
import type { LatestPostEntity, RecentImageEntity, PostInfoEntity } from "@/lib/entities/post.entity"
import type { SystemStatsEntity } from "@/lib/entities/stats.entity"

/** Normalizes a raw latest-post / recent-image row (dates, numeric columns). */
function mapPreviewRow(row: any) {
  return {
    ...row,
    createdAt: new Date(row.createdAt),
    postNumber: Number(row.postNumber),
    threadPostNumber: row.threadPostNumber != null ? Number(row.threadPostNumber) : null,
    threadCreatedAt: row.threadCreatedAt ? new Date(row.threadCreatedAt) : null,
    threadReplyCount: Number(row.threadReplyCount ?? 0),
    threadImageCount: Number(row.threadImageCount ?? 0),
    threadIsLocked: Boolean(row.threadIsLocked),
    threadIsPinned: Boolean(row.threadIsPinned),
  }
}

/** Reads width/height from the stored image_metadata JSON (never throws). */
function parseImageSize(raw: unknown): { imageWidth: number | null; imageHeight: number | null } {
  try {
    const meta = typeof raw === "string" ? JSON.parse(raw) : raw
    const w = Number((meta as any)?.width)
    const h = Number((meta as any)?.height)
    if (w > 0 && h > 0) return { imageWidth: w, imageHeight: h }
  } catch {
    // malformed metadata: fall through
  }
  return { imageWidth: null, imageHeight: null }
}

export class PostRepository {
  async getLatestPosts(limit = 10, beforeDate?: Date): Promise<LatestPostEntity[]> {
    // Using raw SQL for UNION ALL to ensure efficiency and correct sorting at DB level
    const before = beforeDate?.toISOString()
    const result = await db.execute(sql`
      WITH combined_posts AS (
        SELECT 
          t.id, 
          t.post_number as "postNumber", 
          'thread' as "type", 
          t.subject as "title", 
          left(t.content, 200) as "excerpt", 
          t.created_at as "createdAt", 
          b.code as "boardCode", 
          t.id as "threadId", 
          t.capcode, 
          t.subject as "threadSubject", 
          left(t.content, 150) as "threadExcerpt", 
          t.image as "threadImage",
          COALESCE(t.is_nsfw, false) as "isNsfw",
          COALESCE(t.is_spoiler, false) as "isSpoiler"
        FROM ${threads} t
        INNER JOIN ${boards} b ON t.board_id = b.id
        WHERE t.is_deleted = false ${before ? sql`AND t.created_at < ${before}` : sql``}
        
        UNION ALL
        
        SELECT 
          r.id, 
          r.post_number as "postNumber", 
          'reply' as "type", 
          NULL as "title", 
          left(r.content, 200) as "excerpt", 
          r.created_at as "createdAt", 
          b.code as "boardCode", 
          r.thread_id as "threadId", 
          r.capcode, 
          t.subject as "threadSubject", 
          left(t.content, 150) as "threadExcerpt", 
          t.image as "threadImage",
          COALESCE(r.is_nsfw OR t.is_nsfw, false) as "isNsfw",
          COALESCE(r.is_spoiler OR t.is_spoiler, false) as "isSpoiler"
        FROM ${replies} r
        INNER JOIN ${threads} t ON r.thread_id = t.id
        INNER JOIN ${boards} b ON t.board_id = b.id
        WHERE r.is_deleted = false AND t.is_deleted = false ${before ? sql`AND r.created_at < ${before}` : sql``}
      )
      -- Stats are computed only for the page of rows actually returned.
      SELECT
        p.*,
        th.post_number AS "threadPostNumber",
        th.created_at AS "threadCreatedAt",
        COALESCE(th.is_locked, false) AS "threadIsLocked",
        COALESCE(th.is_pinned, false) AS "threadIsPinned",
        (SELECT count(*)::int FROM ${replies} rc
          WHERE rc.thread_id = th.id AND rc.is_deleted = false) AS "threadReplyCount",
        (SELECT count(*)::int FROM ${replies} rc
          WHERE rc.thread_id = th.id AND rc.is_deleted = false AND rc.image IS NOT NULL)
          + (CASE WHEN th.image IS NOT NULL THEN 1 ELSE 0 END) AS "threadImageCount"
      FROM (
        SELECT * FROM combined_posts
        ORDER BY "createdAt" DESC
        LIMIT ${limit}
      ) p
      INNER JOIN ${threads} th ON th.id = p."threadId"
      ORDER BY p."createdAt" DESC
    `)

    return (result as any).map(mapPreviewRow)
  }

  async getRecentImages(limit = 12, beforeDate?: Date): Promise<RecentImageEntity[]> {
    const before = beforeDate?.toISOString()
    const result = await db.execute(sql`
      WITH combined_images AS (
        SELECT 
          t.id, 
          t.post_number as "postNumber", 
          t.image as "imageUrl", 
          t.image_metadata as "imageMetadata", 
          t.created_at as "createdAt", 
          b.code as "boardCode", 
          t.id as "threadId", 
          COALESCE(t.is_nsfw, false) as "isNsfw", 
          COALESCE(t.is_spoiler, false) as "isSpoiler", 
          t.subject as "threadSubject", 
          left(t.content, 150) as "threadExcerpt"
        FROM ${threads} t
        INNER JOIN ${boards} b ON t.board_id = b.id
        WHERE t.is_deleted = false AND t.image IS NOT NULL ${before ? sql`AND t.created_at < ${before}` : sql``}
        
        UNION ALL
        
        SELECT 
          r.id, 
          r.post_number as "postNumber", 
          r.image as "imageUrl", 
          r.image_metadata as "imageMetadata", 
          r.created_at as "createdAt", 
          b.code as "boardCode", 
          r.thread_id as "threadId", 
          COALESCE(r.is_nsfw, false) as "isNsfw", 
          COALESCE(r.is_spoiler, false) as "isSpoiler", 
          t.subject as "threadSubject", 
          left(t.content, 150) as "threadExcerpt"
        FROM ${replies} r
        INNER JOIN ${threads} t ON r.thread_id = t.id
        INNER JOIN ${boards} b ON t.board_id = b.id
        WHERE r.is_deleted = false AND t.is_deleted = false AND r.image IS NOT NULL ${before ? sql`AND r.created_at < ${before}` : sql``}
      )
      -- Stats are computed only for the page of rows actually returned.
      SELECT
        p.*,
        th.post_number AS "threadPostNumber",
        th.created_at AS "threadCreatedAt",
        COALESCE(th.is_locked, false) AS "threadIsLocked",
        COALESCE(th.is_pinned, false) AS "threadIsPinned",
        (SELECT count(*)::int FROM ${replies} rc
          WHERE rc.thread_id = th.id AND rc.is_deleted = false) AS "threadReplyCount",
        (SELECT count(*)::int FROM ${replies} rc
          WHERE rc.thread_id = th.id AND rc.is_deleted = false AND rc.image IS NOT NULL)
          + (CASE WHEN th.image IS NOT NULL THEN 1 ELSE 0 END) AS "threadImageCount"
      FROM (
        SELECT * FROM combined_images
        ORDER BY "createdAt" DESC
        LIMIT ${limit}
      ) p
      INNER JOIN ${threads} th ON th.id = p."threadId"
      ORDER BY p."createdAt" DESC
    `)

    return (result as any).map((row: any) => {
      const { imageMetadata, ...rest } = mapPreviewRow(row)
      return { ...rest, ...parseImageSize(imageMetadata) }
    })
  }

  async findByPostNumber(postNumber: number): Promise<PostInfoEntity | null> {
    // Check threads first
    const thread = await db
      .select({
        id: threads.id,
        postNumber: threads.postNumber,
        content: threads.content,
        author: threads.author,
        createdAt: threads.createdAt,
        image: threads.image,
        boardCode: boards.code,
        isNsfw: threads.isNsfw,
        isSpoiler: threads.isSpoiler,
        capcode: threads.capcode,
      })
      .from(threads)
      .innerJoin(boards, eq(threads.boardId, boards.id))
      .where(
        and(
          eq(threads.postNumber, postNumber),
          eq(threads.isDeleted, false),
        )
      )
      .limit(1)

    if (thread.length > 0) {
      return {
        id: thread[0].id,
        postNumber: thread[0].postNumber as number,
        content: thread[0].content,
        author: thread[0].author!,
        createdAt: thread[0].createdAt!,
        image: thread[0].image,
        boardCode: thread[0].boardCode,
        type: "thread",
        threadId: thread[0].id,
        isNsfw: thread[0].isNsfw ?? false,
        isSpoiler: thread[0].isSpoiler ?? false,
        capcode: thread[0].capcode,
      }
    }

    // Check replies
    const reply = await db
      .select({
        id: replies.id,
        postNumber: replies.postNumber,
        content: replies.content,
        author: replies.author,
        createdAt: replies.createdAt,
        image: replies.image,
        threadId: replies.threadId,
        boardCode: boards.code,
        isNsfw: replies.isNsfw,
        isSpoiler: replies.isSpoiler,
        capcode: replies.capcode,
      })
      .from(replies)
      .innerJoin(threads, eq(replies.threadId, threads.id))
      .innerJoin(boards, eq(threads.boardId, boards.id))
      .where(
        and(
          eq(replies.postNumber, postNumber),
          eq(replies.isDeleted, false),
          eq(threads.isDeleted, false),
        )
      )
      .limit(1)

    if (reply.length > 0) {
      return {
        id: reply[0].id,
        postNumber: reply[0].postNumber as number,
        content: reply[0].content,
        author: reply[0].author!,
        createdAt: reply[0].createdAt!,
        image: reply[0].image,
        threadId: reply[0].threadId,
        boardCode: reply[0].boardCode,
        type: "reply",
        isNsfw: reply[0].isNsfw ?? false,
        isSpoiler: reply[0].isSpoiler ?? false,
        capcode: reply[0].capcode,
      }
    }

    return null
  }

  async getSystemStats(): Promise<SystemStatsEntity> {
    // Percepat build: Jangan hitung stats jika sedang dalam fase build statis Vercel
    if (process.env.NEXT_PHASE === 'phase-production-build') {
      return { totalPosts: 0, postsToday: 0, totalImages: 0, activeThreads24h: 0 };
    }

    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000)

    try {
      const [
        totalThreadsRes,
        totalRepliesRes,
        threadsTodayRes,
        repliesTodayRes,
        imagesRes,
        replyImagesRes,
        activeThreadsRes
      ] = await Promise.allSettled([
        // 1. Total (Akurat)
        db.select({ value: count() }).from(threads).where(eq(threads.isDeleted, false)),
        db.select({ value: count() }).from(replies).where(eq(replies.isDeleted, false)),
        // 2. Threads Today (Penyaringan berdasarkan index createdAt - Cepat)
        db.select({ value: count() }).from(threads).where(and(gt(threads.createdAt, twentyFourHoursAgo), eq(threads.isDeleted, false))),
        // 3. Replies Today (Penyaringan berdasarkan index createdAt - Cepat)
        db.select({ value: count() }).from(replies).where(and(gt(replies.createdAt, twentyFourHoursAgo), eq(replies.isDeleted, false))),
        // 3. Total Gambar (Ini yang berat - dijalankan paralel)
        db.select({ value: count() }).from(threads).where(and(isNotNull(threads.image), eq(threads.isDeleted, false))),
        db.select({ value: count() }).from(replies).where(and(isNotNull(replies.image), eq(replies.isDeleted, false))),
        // 4. Active Threads
        db.select({ value: count() }).from(
          db.select({ threadId: threads.id }).from(threads).where(and(gt(threads.createdAt, twentyFourHoursAgo), eq(threads.isDeleted, false)))
          .union(
            db.select({ threadId: replies.threadId }).from(replies).where(and(gt(replies.createdAt, twentyFourHoursAgo), eq(replies.isDeleted, false)))
          ).as('active_ids')
        )
      ])

      const totalPosts = (totalThreadsRes.status === 'fulfilled' ? Number(totalThreadsRes.value[0].value) : 0) + 
                         (totalRepliesRes.status === 'fulfilled' ? Number(totalRepliesRes.value[0].value) : 0)

      const postsToday = (threadsTodayRes.status === 'fulfilled' ? Number(threadsTodayRes.value[0].value) : 0) + 
                         (repliesTodayRes.status === 'fulfilled' ? Number(repliesTodayRes.value[0].value) : 0)
      
      const totalImages = (imagesRes.status === 'fulfilled' ? Number(imagesRes.value[0].value) : 0) + 
                          (replyImagesRes.status === 'fulfilled' ? Number(replyImagesRes.value[0].value) : 0)

      const activeCountRow = activeThreadsRes.status === 'fulfilled' ? (activeThreadsRes.value[0] as any) : null
      const activeCount = Number(activeCountRow?.value || 0)

      const stats = {
        totalPosts,
        postsToday,
        totalImages,
        activeThreads24h: activeCount,
      }

      return stats;
    } catch (error) {
      console.error("Error in getSystemStats:", error)
      return { totalPosts: 0, postsToday: 0, totalImages: 0, activeThreads24h: 0 };
    }
  }

  async getModRecentPosts(options: {
    limit?: number;
    offset?: number;
    boardIds?: number[];
  } = {}) {
    const limit = Math.max(1, Math.min(options.limit ?? 30, 100));
    const offset = Math.max(0, options.offset ?? 0);
    const boardIds = options.boardIds;

    if (boardIds && boardIds.length === 0) {
      return { posts: [], total: 0 };
    }

    const boardFilterThread = boardIds
      ? sql`AND t.board_id IN (${sql.join(boardIds.map((id) => sql`${id}`), sql`, `)})`
      : sql``;
    const boardFilterReply = boardIds
      ? sql`AND t.board_id IN (${sql.join(boardIds.map((id) => sql`${id}`), sql`, `)})`
      : sql``;

    const result = await db.execute(sql`
      WITH combined_posts AS (
        SELECT
          t.id,
          t.post_number as "postNumber",
          'thread' as "contentType",
          t.id as "threadId",
          t.board_id as "boardId",
          b.code as "boardCode",
          t.subject,
          t.content,
          t.author,
          t.image,
          t.ip_address as "ipAddress",
          COALESCE(t.is_nsfw, false) as "isNsfw",
          COALESCE(t.is_locked, false) as "isLocked",
          COALESCE(t.is_pinned, false) as "isPinned",
          t.created_at as "createdAt"
        FROM ${threads} t
        INNER JOIN ${boards} b ON t.board_id = b.id
        WHERE t.is_deleted = false ${boardFilterThread}

        UNION ALL

        SELECT
          r.id,
          r.post_number as "postNumber",
          'reply' as "contentType",
          r.thread_id as "threadId",
          t.board_id as "boardId",
          b.code as "boardCode",
          NULL as "subject",
          r.content,
          r.author,
          r.image,
          r.ip_address as "ipAddress",
          COALESCE(r.is_nsfw, false) as "isNsfw",
          COALESCE(t.is_locked, false) as "isLocked",
          COALESCE(t.is_pinned, false) as "isPinned",
          r.created_at as "createdAt"
        FROM ${replies} r
        INNER JOIN ${threads} t ON r.thread_id = t.id
        INNER JOIN ${boards} b ON t.board_id = b.id
        WHERE r.is_deleted = false AND t.is_deleted = false ${boardFilterReply}
      )
      SELECT *, COUNT(*) OVER()::int as "totalCount"
      FROM combined_posts
      ORDER BY "createdAt" DESC
      LIMIT ${limit} OFFSET ${offset}
    `);

    const rows = result as any[];
    const total = rows.length > 0 ? Number(rows[0].totalCount) : 0;

    return {
      posts: rows.map((row) => ({
        id: Number(row.id),
        postNumber: Number(row.postNumber),
        contentType: row.contentType as "thread" | "reply",
        threadId: Number(row.threadId),
        boardId: Number(row.boardId),
        boardCode: String(row.boardCode),
        subject: row.subject as string | null,
        content: String(row.content ?? ""),
        author: String(row.author ?? "Anonim"),
        image: row.image as string | null,
        ipAddress: row.ipAddress as string | null,
        isNsfw: Boolean(row.isNsfw),
        isLocked: Boolean(row.isLocked),
        isPinned: Boolean(row.isPinned),
        createdAt: new Date(row.createdAt),
      })),
      total,
    };
  }

  async getPostIp(contentType: "thread" | "reply", contentId: number): Promise<string | null> {
    if (contentType === "thread") {
      const rows = await db
        .select({ ipAddress: threads.ipAddress })
        .from(threads)
        .where(eq(threads.id, contentId))
        .limit(1);
      return rows[0]?.ipAddress ?? null;
    }
    const rows = await db
      .select({ ipAddress: replies.ipAddress })
      .from(replies)
      .where(eq(replies.id, contentId))
      .limit(1);
    return rows[0]?.ipAddress ?? null;
  }

}
