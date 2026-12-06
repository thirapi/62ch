"use client"

import { useEffect, useState } from "react"

/**
 * Classic imageboard banner: 300×100 (files made at 600×200 for sharpness),
 * a random one per page load. Picked after mount so the server HTML stays
 * identical (no hydration mismatch); the box is reserved up front so nothing
 * shifts when the image appears.
 */
export function BoardBanner({ banners }: { banners: string[] }) {
  const [index, setIndex] = useState<number | null>(null)

  useEffect(() => {
    setIndex(Math.floor(Math.random() * banners.length))
  }, [banners.length])

  if (banners.length === 0) return null

  return (
    <div className="mb-3 aspect-[3/1] w-[300px] max-w-full overflow-hidden rounded-sm bg-muted/30">
      {index !== null && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/banners/${banners[index]}`}
          alt=""
          width={300}
          height={100}
          className="block h-full w-full object-cover"
        />
      )}
    </div>
  )
}
