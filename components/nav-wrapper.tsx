"use client";

import { useNav } from "./nav-provider";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export function NavWrapper({ children }: { children: React.ReactNode }) {
  const { position } = useNav();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (pathname?.startsWith("/mod")) {
    return null;
  }

  return (
    <nav
      className={cn(
        "border-b px-3 sm:px-4 pt-[calc(env(safe-area-inset-top)+0.375rem)] pb-1.5 text-[11px] font-mono bg-muted/30",
        mounted && position === "sticky"
          ? "sticky top-0 z-50 backdrop-blur-md bg-muted/80"
          : ""
      )}
    >
      {children}
    </nav>
  );
}