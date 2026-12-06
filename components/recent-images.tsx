"use client"

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { getRecentImages } from "@/lib/actions/home.actions"
import type { RecentImageEntity } from "@/lib/entities/post.entity"
import { ThreadPreview } from "@/components/thread-preview"
import { VerifiedLink } from "@/components/verified-link"
import { RecentImage } from "@/components/recent-image"
import { FeedFooter, FeedScrollArea, useIsLgUp } from "@/components/home-feed"

/** Hard cap so a long scroll session never piles up an unbounded DOM. */
const MAX_IMAGES = 120

/** Relative tile height (height / width), plus a little for the gap. */
function tileWeight(image: RecentImageEntity) {
  const ratio =
    image.imageWidth && image.imageHeight ? image.imageHeight / image.imageWidth : 1
  return Math.min(Math.max(ratio, 0.4), 2.5) + 0.06
}

/**
 * Stable masonry: items are dealt, in order, to the currently shortest column.
 * Appending items never changes where earlier ones went (unlike CSS columns,
 * which rebalance everything), so loading more doesn't shuffle the grid.
 */
function useMasonryColumns(images: RecentImageEntity[], count: number) {
  return useMemo(() => {
    const cols: RecentImageEntity[][] = Array.from({ length: count }, () => [])
    const heights = new Array(count).fill(0)
    for (const image of images) {
      let target = 0
      for (let i = 1; i < count; i++) if (heights[i] < heights[target]) target = i
      cols[target].push(image)
      heights[target] += tileWeight(image)
    }
    return cols
  }, [images, count])
}

/** 2 columns on phones, 3 from `sm` up (matches the old CSS columns). */
function useColumnCount(isMobile: boolean) {
  const [count, setCount] = useState(isMobile ? 2 : 3)
  useEffect(() => {
    const mql = window.matchMedia("(min-width: 640px)")
    const update = () => setCount(mql.matches ? 3 : 2)
    update()
    mql.addEventListener("change", update)
    return () => mql.removeEventListener("change", update)
  }, [])
  return count
}

const ImageTile = memo(function ImageTile({ image }: { image: RecentImageEntity }) {
  return (
    <ThreadPreview
      subject={image.threadSubject}
      excerpt={image.threadExcerpt}
      boardCode={image.boardCode}
      isNsfw={image.isNsfw}
      isSpoiler={image.isSpoiler}
      postNumber={image.threadPostNumber}
      createdAt={image.threadCreatedAt}
      replyCount={image.threadReplyCount}
      imageCount={image.threadImageCount}
      isLocked={image.threadIsLocked}
      isPinned={image.threadIsPinned}
      side="left"
    >
      <VerifiedLink
        href={`/${image.boardCode}/thread/${image.threadId}#p${image.postNumber}`}
        className="group block w-full"
      >
        <RecentImage
          imageUrl={image.imageUrl}
          isNsfw={image.isNsfw}
          isSpoiler={image.isSpoiler}
          boardCode={image.boardCode}
          width={image.imageWidth}
          height={image.imageHeight}
        />
      </VerifiedLink>
    </ThreadPreview>
  )
})

interface RecentImagesProps {
  initialImages: RecentImageEntity[]
  isMobile: boolean
}

export function RecentImages({ initialImages, isMobile }: RecentImagesProps) {
  const [images, setImages] = useState<RecentImageEntity[]>(initialImages)
  const [isLoading, setIsLoading] = useState(false)
  const isLg = useIsLgUp(!isMobile)

  const LIMIT = isMobile ? 8 : 12
  const [hasMore, setHasMore] = useState(initialImages.length >= LIMIT)
  const loadingRef = useRef(false)
  const columnCount = useColumnCount(isMobile)
  const columns = useMasonryColumns(images, columnCount)

  useEffect(() => {
    setImages(initialImages)
    setHasMore(initialImages.length >= LIMIT)
  }, [initialImages, LIMIT])

  const loadMore = useCallback(async () => {
    if (loadingRef.current || !hasMore || images.length === 0) return

    loadingRef.current = true
    setIsLoading(true)
    try {
      const last = images[images.length - 1]
      const more = await getRecentImages(LIMIT, new Date(last.createdAt))
      if (more && more.length > 0) {
        const next = [...images, ...more].slice(0, MAX_IMAGES)
        setImages(next)
        setHasMore(more.length === LIMIT && next.length < MAX_IMAGES)
      } else {
        setHasMore(false)
      }
    } catch (error) {
      console.error("Error loading more images:", error)
      setHasMore(false)
    } finally {
      loadingRef.current = false
      setIsLoading(false)
    }
  }, [hasMore, images, LIMIT])

  if (images.length === 0) return null

  return (
    <section className="lg:col-span-7 flex flex-col h-full">
      <h2 className="text-lg font-semibold mb-3 text-accent border-b pb-1">
        Gambar Terbaru
      </h2>

      <FeedScrollArea>
        <div className="flex items-start gap-2">
          {columns.map((column, i) => (
            <div key={i} className="flex min-w-0 flex-1 flex-col gap-2">
              {column.map((image) => (
                <ImageTile key={`img-${image.postNumber}-${image.id}`} image={image} />
              ))}
            </div>
          ))}
        </div>

        <FeedFooter
          isLg={isLg}
          hasMore={hasMore}
          isLoading={isLoading}
          onLoadMore={loadMore}
          endLabel={images.length >= MAX_IMAGES ? "buka board untuk gambar lainnya" : "akhir dari gambar terbaru"}
        />
      </FeedScrollArea>
    </section>
  )
}
