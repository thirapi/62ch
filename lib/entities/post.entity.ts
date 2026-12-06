/** Thread-level stats shown in the home hover preview. */
export interface ThreadPreviewStats {
  threadPostNumber?: number | null
  threadCreatedAt?: Date | null
  threadReplyCount?: number
  threadImageCount?: number
  threadIsLocked?: boolean
  threadIsPinned?: boolean
}

export interface LatestPostEntity extends ThreadPreviewStats {
  id: number
  postNumber: number
  type: "thread" | "reply"
  title: string | null
  excerpt: string
  createdAt: Date
  boardCode: string
  threadId: number | null
  capcode?: string | null
  // Preview fields
  threadSubject?: string | null
  threadExcerpt?: string | null
  threadImage?: string | null
  isNsfw?: boolean
  isSpoiler?: boolean
}

export interface RecentImageEntity extends ThreadPreviewStats {
  id: number
  postNumber: number
  imageUrl: string
  createdAt: Date
  boardCode: string
  threadId: number
  isNsfw: boolean
  isSpoiler: boolean
  /** Original pixel size, used to reserve space before the thumbnail loads. */
  imageWidth?: number | null
  imageHeight?: number | null
  // Preview fields
  threadSubject?: string | null
  threadExcerpt?: string | null
}

export interface PostInfoEntity {
  id: number
  postNumber: number
  type: "thread" | "reply"
  content: string
  author: string
  createdAt: Date
  image?: string | null
  threadId: number
  boardCode: string
  isNsfw?: boolean
  isSpoiler?: boolean
  capcode?: string | null
}
