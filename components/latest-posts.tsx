"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { FormattedText } from "@/components/formatted-text"
import { getLatestPosts } from "@/lib/actions/home.actions"
import type { LatestPostEntity } from "@/lib/entities/post.entity"
import { ThreadPreview } from "@/components/thread-preview"
import { VerifiedLink } from "@/components/verified-link"
import { FeedFooter, FeedScrollArea, useIsLgUp } from "@/components/home-feed"

interface LatestPostsProps {
  initialPosts: LatestPostEntity[]
  isMobile: boolean
}

export function LatestPosts({ initialPosts, isMobile }: LatestPostsProps) {
  const [posts, setPosts] = useState<LatestPostEntity[]>(initialPosts)
  const [isLoading, setIsLoading] = useState(false)
  const isLg = useIsLgUp(!isMobile)

  const LIMIT = isMobile ? 10 : 25
  const [hasMore, setHasMore] = useState(initialPosts.length >= LIMIT)
  const loadingRef = useRef(false)

  // Update state when initialPosts changes (e.g. from router.refresh())
  useEffect(() => {
    setPosts(initialPosts)
    setHasMore(initialPosts.length >= LIMIT)
  }, [initialPosts, LIMIT])

  const loadMore = useCallback(async () => {
    if (loadingRef.current || !hasMore || posts.length === 0) return

    loadingRef.current = true
    setIsLoading(true)
    try {
      const lastPost = posts[posts.length - 1]
      const newPosts = await getLatestPosts(LIMIT, new Date(lastPost.createdAt))

      if (newPosts && newPosts.length > 0) {
        setPosts((prev) => [...prev, ...newPosts])
        setHasMore(newPosts.length === LIMIT)
      } else {
        setHasMore(false)
      }
    } catch (error) {
      console.error("Error loading more posts:", error)
      setHasMore(false)
    } finally {
      loadingRef.current = false
      setIsLoading(false)
    }
  }, [hasMore, posts, LIMIT])

  if (posts.length === 0) return null

  return (
    <section className="lg:col-span-5 flex flex-col h-full">
      <h2 className="text-lg font-semibold mb-3 text-accent border-b pb-1">
        Postingan Terbaru
      </h2>

      <FeedScrollArea>
        <div className="flex flex-col space-y-0.5">
          {posts.map((post) => (
            <ThreadPreview
              key={`preview-${post.id}-${post.type}`}
              subject={post.threadSubject}
              excerpt={post.threadExcerpt}
              image={post.threadImage}
              boardCode={post.boardCode}
              isNsfw={post.isNsfw}
              isSpoiler={post.isSpoiler}
              postNumber={post.threadPostNumber}
              createdAt={post.threadCreatedAt}
              replyCount={post.threadReplyCount}
              imageCount={post.threadImageCount}
              isLocked={post.threadIsLocked}
              isPinned={post.threadIsPinned}
            >
              <VerifiedLink
                href={`/${post.boardCode}/thread/${post.threadId}#p${post.postNumber}`}
                className="block text-sm hover:bg-accent/5 px-2 py-0.5 rounded transition-colors w-full"
              >
                <div className="text-[11px] text-foreground/80 dark:text-muted-foreground line-clamp-2 leading-snug">
                  <span className="text-[10px] font-mono font-bold text-accent mr-1">
                    /{post.boardCode}/:
                  </span>
                  {post.title ? (
                    <span className="font-medium text-foreground mr-1">
                      {post.title}
                    </span>
                  ) : (
                    <span className="text-muted-foreground/70 italic mr-1 text-[10px]">
                      [{post.type === "thread" ? "Utas" : "Balasan"}]
                    </span>
                  )}
                  <span className="dark:opacity-90">
                    <FormattedText content={post.excerpt} preview />
                  </span>
                </div>
              </VerifiedLink>
            </ThreadPreview>
          ))}
        </div>

        <FeedFooter
          isLg={isLg}
          hasMore={hasMore}
          isLoading={isLoading}
          onLoadMore={loadMore}
          endLabel="akhir dari postingan terbaru"
        />
      </FeedScrollArea>
    </section>
  )
}
