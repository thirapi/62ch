"use server"

import { container } from "@/lib/di/container"
import { revalidatePath } from "next/cache"

const { moderationController, reportController } = container

import { cache } from "react"
import { getAuthUserCached } from "@/lib/data/request-cache"
import { getClientIp } from "@/lib/utils/get-ip"

/**
 * Memoized per request (React `cache`): the protected layout, the page and every
 * data action on it all authorize, but the session lookup + janitor board query
 * should hit the database only once per render.
 */
const authorizeStaffCached = cache(async () => {
  const user = await getAuthUserCached()

  if (!user) {
    throw new Error("Unauthorized: Invalid session")
  }

  if (user.role !== "admin" && user.role !== "moderator" && user.role !== "janitor") {
    throw new Error("Unauthorized: insufficient permissions")
  }

  const enrichedUser = { ...user, janitorBoards: [] as number[] }
  if (user.role === "janitor") {
    enrichedUser.janitorBoards = await container.boardJanitorRepository.getJanitorBoards(user.id)
  }

  return enrichedUser
})

export async function getModeratorAuthorizer() {
  return authorizeStaffCached()
}

export async function getAdminOrModeratorAuthorizer() {
  const user = await getModeratorAuthorizer()
  if (user.role === "janitor") {
    throw new Error("Unauthorized: insufficient permissions")
  }
  return user
}

export async function getAdminAuthorizer() {
  const user = await getModeratorAuthorizer()
  if (user.role !== "admin") {
    throw new Error("Unauthorized: Pelaku harus admin")
  }
  return user
}

async function handleModerationAction(actionCall: (user: any) => Promise<any>, revalidate: string | null = "/mod") {
  try {
    const user = await getModeratorAuthorizer()
    await actionCall(user)

    // Specifically revalidate the requested path (usually /mod)
    if (revalidate) {
      revalidatePath(revalidate)
    }

    // Aggressively revalidate everything to ensure deleted threads/posts 
    // disappear from Home, Board List, and Thread Detail pages immediately.
    revalidatePath("/", "layout")

    return { success: true }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "An unexpected error occurred" }
  }
}

export async function lockThread(threadId: number) {
  return handleModerationAction((user) => moderationController.lockThread(user, threadId))
}

export async function unlockThread(threadId: number) {
  return handleModerationAction((user) => moderationController.unlockThread(user, threadId))
}

export async function pinThread(threadId: number) {
  return handleModerationAction((user) => moderationController.pinThread(user, threadId))
}

export async function unpinThread(threadId: number) {
  return handleModerationAction((user) => moderationController.unpinThread(user, threadId))
}

export async function deleteThread(threadId: number) {
  return handleModerationAction((user) => moderationController.deleteThread(user, threadId))
}

export async function deleteReply(replyId: number) {
  return handleModerationAction((user) => moderationController.deleteReply(user, replyId))
}

export async function resolveReport(reportId: number) {
  return handleModerationAction((user) => moderationController.resolveReport(user, reportId, "moderator"))
}

export async function dismissReport(reportId: number) {
  return handleModerationAction((user) => moderationController.dismissReport(user, reportId, "moderator"))
}

export async function createReport(contentType: "thread" | "reply", contentId: number, reason: string) {
  try {
    const reportId = await reportController.submitUserReport({
      contentType,
      contentId: Number(contentId),
      reason,
      reporterIp: await getClientIp(),
    })
    return { success: true, reportId }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to create report" }
  }
}

export async function getPendingReports(limit?: number, offset?: number, boardId?: number) {
  try {
    const user = await getModeratorAuthorizer()
    return await moderationController.getPendingReports(user, { limit, offset, boardId })
  } catch (error) {
    console.error("Error fetching pending reports:", error)
    return { reports: [], total: 0 }
  }
}

export async function getResolvedReports(limit?: number, offset?: number, boardId?: number) {
  try {
    const user = await getModeratorAuthorizer()
    return await moderationController.getResolvedReports(user, { limit, offset, boardId })
  } catch (error) {
    console.error("Error fetching resolved reports:", error)
    return { reports: [], total: 0 }
  }
}

export async function banUser(ipAddress: string, reason?: string, durationHours?: number) {
  return handleModerationAction((user) => moderationController.banUser(user, ipAddress, reason, durationHours))
}

export async function unbanUser(ipAddress: string) {
  return handleModerationAction((user) => moderationController.unbanUser(user, ipAddress))
}

export async function markAsNsfw(contentType: "thread" | "reply", contentId: number) {
  return handleModerationAction((user) => moderationController.markAsNsfw(user, contentType, contentId))
}

export async function getBans() {
  try {
    const user = await getModeratorAuthorizer()
    return await moderationController.getBans(user)
  } catch (error) {
    console.error("Error fetching bans:", error)
    return []
  }
}

export async function updateBan(id: number, reason?: string, durationHours?: number | null) {
  return handleModerationAction((user) => moderationController.updateBan(user, id, reason, durationHours))
}

export async function bulkResolveReports(reportIds: number[]) {
  return handleModerationAction((user) => moderationController.bulkResolveReports(user, reportIds))
}

export async function bulkDismissReports(reportIds: number[]) {
  return handleModerationAction((user) => moderationController.bulkDismissReports(user, reportIds))
}

export async function getStaffSessionInfo(): Promise<{
  role: "admin" | "moderator" | "janitor"
  janitorBoardCodes: string[]
} | null> {
  try {
    const user = await getModeratorAuthorizer()
    let janitorBoardCodes: string[] = []

    if (user.role === "janitor" && user.janitorBoards.length > 0) {
      const allBoards = await container.boardRepository.findAll()
      const allowedSet = new Set(user.janitorBoards)
      janitorBoardCodes = allBoards
        .filter((b) => allowedSet.has(b.id))
        .map((b) => b.code)
    }

    return {
      role: user.role as "admin" | "moderator" | "janitor",
      janitorBoardCodes,
    }
  } catch {
    return null
  }
}

export async function getPostIpForMod(contentType: "thread" | "reply", contentId: number) {
  try {
    await getAdminOrModeratorAuthorizer()
    const ipAddress = await container.postRepository.getPostIp(contentType, contentId)
    if (!ipAddress) {
      return { success: false, error: "IP Address tidak ditemukan" }
    }
    return { success: true, ipAddress }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Akses ditolak" }
  }
}

export async function getModRecentPosts(limit = 30, offset = 0, boardId?: number) {
  try {
    const user = await getModeratorAuthorizer()
    let boardIds: number[] | undefined = boardId ? [boardId] : undefined

    if (user.role === "janitor") {
      if (boardId) {
        if (!user.janitorBoards.includes(boardId)) {
          return { posts: [], total: 0 }
        }
        boardIds = [boardId]
      } else {
        boardIds = user.janitorBoards
      }
    }

    const result = await container.postRepository.getModRecentPosts({
      limit,
      offset,
      boardIds,
    })

    if (user.role === "janitor") {
      return {
        ...result,
        posts: result.posts.map((p) => ({ ...p, ipAddress: null })),
      }
    }

    return result
  } catch (error) {
    console.error("Error fetching mod recent posts:", error)
    return { posts: [], total: 0 }
  }
}

export async function handleSpamMacro(reportId: number, contentType: "thread" | "reply", contentId: number, ipAddress: string) {
  return handleModerationAction(async (user) => {
    if (user.role === "janitor") {
      throw new Error("Unauthorized: Janitor tidak diizinkan melakukan blokir IP")
    }

    // 1. Ban User
    await moderationController.banUser(user, ipAddress, "Spam / Iklan", 24)

    // 2. Delete Content
    if (contentType === "thread") {
      await moderationController.deleteThread(user, contentId)
    } else {
      await moderationController.deleteReply(user, contentId)
    }

    // 3. Resolve Report
    await moderationController.resolveReport(user, reportId, "moderator")
  })
}
