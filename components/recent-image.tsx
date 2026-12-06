"use client";

import { memo } from "react";
import { useNav } from "./nav-provider";
import { getThumbnailUrl } from "@/lib/utils/image";

interface RecentImageProps {
  imageUrl: string;
  isSpoiler: boolean;
  isNsfw: boolean;
  boardCode: string;
  /** Original size; reserves the box's height before the thumbnail arrives. */
  width?: number | null;
  height?: number | null;
}

export const RecentImage = memo(function RecentImage({
  imageUrl,
  isSpoiler,
  isNsfw,
  boardCode,
  width,
  height,
}: RecentImageProps) {
  const { autoPlayGif } = useNav();
  const isGif = imageUrl.toLowerCase().endsWith(".gif");
  const isStaticGif = isGif && !autoPlayGif;
  const hasSize = !!width && !!height;

  return (
    <div
      className="overflow-hidden rounded border border-muted/50 group-hover:border-accent transition-colors bg-muted/20 relative"
      style={hasSize ? { aspectRatio: `${width} / ${height}` } : undefined}
    >
      <img
        src={getThumbnailUrl(imageUrl, 300, 0, "scale", !autoPlayGif)}
        alt={`Gambar terbaru di 62chan - ${boardCode}`}
        width={width ?? undefined}
        height={height ?? undefined}
        className={`block w-full ${hasSize ? "h-full object-cover" : "h-auto"} transition-[filter,opacity] ${
          isSpoiler || isNsfw
            ? "blur-xl opacity-60"
            : "grayscale-[0.2] group-hover:grayscale-0"
        }`}
        loading="lazy"
        decoding="async"
      />
      {(isSpoiler || isNsfw) && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="text-[10px] font-bold text-white bg-black/60 px-2 py-1 rounded">
            {isSpoiler ? "SPOILER" : "NSFW"}
          </span>
        </div>
      )}
      {isStaticGif && !isSpoiler && !isNsfw && (
        <div className="absolute bottom-1 right-1 pointer-events-none bg-black/80 text-white text-[8px] font-bold px-1 rounded border border-white/20">
          GIF
        </div>
      )}
    </div>
  );
});
