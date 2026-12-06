"use client"

import { useCallback, useEffect, useState } from "react"

/**
 * Classic imageboard banner: 300×100 (files made at 600×200 for sharpness),
 * a random one per visit, click for another. Picked after mount so the server
 * HTML stays identical (no hydration mismatch); the box is reserved up front
 * so nothing shifts when the image appears.
 */
export function BoardBanner({ banners }: { banners: string[] }) {
  const [index, setIndex] = useState<number | null>(null)

  const pick = useCallback(
    (current: number | null) => {
      if (banners.length < 2) return 0
      let next = current ?? -1
      while (next === current || next < 0) next = Math.floor(Math.random() * banners.length)
      return next
    },
    [banners.length],
  )

  useEffect(() => {
    setIndex(pick(null))
  }, [pick])

  if (banners.length === 0) return null

  const src = index === null ? null : `/banners/${banners[index]}`

  return (
    <button
      type="button"
      onClick={() => setIndex((i) => pick(i))}
      disabled={banners.length < 2}
      title={banners.length > 1 ? "Klik untuk banner lain" : undefined}
      aria-label="Banner board"
      className="mb-3 block aspect-[3/1] w-[300px] max-w-full overflow-hidden rounded-sm bg-muted/30 enabled:cursor-pointer"
    >
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" width={300} height={100} className="block h-full w-full object-cover" />
      )}
    </button>
  )
}
