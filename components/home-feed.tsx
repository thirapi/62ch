"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const LG_QUERY = "(min-width: 1024px)";

/**
 * True when the home activity columns sit side by side (lg+). There each feed
 * is its own scroll box; below that the page is the only scroll area.
 */
export function useIsLgUp(initial: boolean) {
  const [isLg, setIsLg] = useState(initial);
  useEffect(() => {
    const mql = window.matchMedia(LG_QUERY);
    const update = () => setIsLg(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, []);
  return isLg;
}

/**
 * Desktop: a bounded scroll box with a thin accent scrollbar and edge fades
 * that only show when there is more content in that direction.
 * Mobile/tablet: plain flow, no nested scrolling.
 */
export function FeedScrollArea({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ top: false, bottom: false });

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const scrollable = el.scrollHeight - el.clientHeight > 1;
    const next = {
      top: scrollable && el.scrollTop > 4,
      bottom: scrollable && el.scrollTop + el.clientHeight < el.scrollHeight - 4,
    };
    setEdges((prev) =>
      prev.top === next.top && prev.bottom === next.bottom ? prev : next,
    );
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    // Content grows (load more, images decoding) without a scroll event.
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => {
      el.removeEventListener("scroll", measure);
      ro.disconnect();
    };
  }, [measure]);

  return (
    <div className="relative flex-1">
      <div
        ref={ref}
        className={cn(
          "lg:max-h-[642px] lg:overflow-y-auto lg:pr-1.5 feed-scroll",
          className,
        )}
      >
        <div>{children}</div>
      </div>
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 hidden h-8 bg-gradient-to-b from-background to-transparent transition-opacity duration-200 lg:block",
          edges.top ? "opacity-100" : "opacity-0",
        )}
      />
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-x-0 bottom-0 hidden h-10 bg-gradient-to-t from-background to-transparent transition-opacity duration-200 lg:block",
          edges.bottom ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}

/**
 * End of a feed: auto-loads when scrolled into view inside the desktop box,
 * shows an explicit button on mobile/tablet (no surprise page growth there).
 */
export function FeedFooter({
  isLg,
  hasMore,
  isLoading,
  onLoadMore,
  endLabel,
}: {
  isLg: boolean;
  hasMore: boolean;
  isLoading: boolean;
  onLoadMore: () => void;
  endLabel: string;
}) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const loadRef = useRef(onLoadMore);
  loadRef.current = onLoadMore;

  useEffect(() => {
    if (!isLg || !hasMore) return;
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) loadRef.current();
      },
      { rootMargin: "120px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [isLg, hasMore]);

  if (!hasMore) {
    return (
      <div className="py-4 text-center font-mono text-[10px] text-muted-foreground/60">
        [ {endLabel} ]
      </div>
    );
  }

  if (isLg) {
    return (
      <div
        ref={sentinelRef}
        className="py-5 text-center font-mono text-[11px] text-muted-foreground"
      >
        {isLoading ? <span className="animate-pulse">Memuat…</span> : null}
      </div>
    );
  }

  return (
    <div className="pt-3 text-center">
      <button
        type="button"
        onClick={onLoadMore}
        disabled={isLoading}
        className="inline-flex min-h-10 items-center px-3 font-mono text-xs font-bold text-accent hover:underline disabled:opacity-60 touch-manipulation"
      >
        {isLoading ? "[ memuat… ]" : "[ muat lebih banyak ]"}
      </button>
    </div>
  );
}
