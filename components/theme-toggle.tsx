"use client";

import { Moon, Sun } from "lucide-react";
import { useThemeTransition } from "@/hooks/use-theme-transition";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const { resolvedTheme, toggleTheme } = useThemeTransition();
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="h-6 w-6" />;
  }

  return (
    <button
      onClick={toggleTheme}
      className="hover:underline cursor-pointer opacity-80 hover:opacity-100"
      title={
        resolvedTheme === "dark"
          ? "Switch to Light Mode"
          : "Switch to Dark Mode"
      }
    >
      [ {resolvedTheme === "dark" ? "Light Mode" : "Dark Mode"} ]
    </button>
  );
}
