"use client";

import { useCallback } from "react";
import { flushSync } from "react-dom";
import { useTheme } from "next-themes";

type ViewTransitionDocument = Document & {
  startViewTransition?: (cb: () => void) => {
    ready: Promise<void>;
    finished: Promise<void>;
  };
};

/** Anything click-like: a MouseEvent, a Radix onSelect event, or a bare element. */
type ThemeToggleOrigin = {
  clientX?: number;
  clientY?: number;
  currentTarget?: EventTarget | null;
};

/**
 * Elements marked with this attribute (e.g. the 62chan logo on the home page)
 * become the center of the reveal whenever they are on screen.
 */
const ORIGIN_SELECTOR = "[data-theme-origin]";

function centerOf(el: Element) {
  const rect = el.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

function isOnScreen(el: Element) {
  const rect = el.getBoundingClientRect();
  return (
    rect.width > 0 &&
    rect.bottom > 0 &&
    rect.right > 0 &&
    rect.top < window.innerHeight &&
    rect.left < window.innerWidth
  );
}

function resolveOrigin(origin?: ThemeToggleOrigin) {
  // 1. A page-level anchor (home logo) wins while it's visible.
  const anchor = document.querySelector(ORIGIN_SELECTOR);
  if (anchor && isOnScreen(anchor)) {
    return { ...centerOf(anchor), fromAnchor: true };
  }
  // 2. The pointer position. Keyboard "clicks" report 0/0, so skip those.
  if (origin?.clientX || origin?.clientY) {
    return { x: origin.clientX ?? 0, y: origin.clientY ?? 0, fromAnchor: false };
  }
  // 3. The center of whatever was activated.
  if (origin?.currentTarget instanceof Element) {
    return { ...centerOf(origin.currentTarget), fromAnchor: false };
  }
  return { x: window.innerWidth / 2, y: 0, fromAnchor: false };
}

/**
 * Theme toggle with a circular reveal (View Transitions API): from the home
 * logo when it's visible, otherwise from the control that was clicked.
 * Falls back to an instant switch on browsers without support or when the
 * user prefers reduced motion.
 */
export function useThemeTransition() {
  const { resolvedTheme, setTheme } = useTheme();

  const toggleTheme = useCallback(
    (origin?: ThemeToggleOrigin) => {
      const next = resolvedTheme === "dark" ? "light" : "dark";
      const doc = document as ViewTransitionDocument;

      if (
        !doc.startViewTransition ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        setTheme(next);
        return;
      }

      const { x, y, fromAnchor } = resolveOrigin(origin);
      const radius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );

      const root = document.documentElement;
      root.classList.add("theme-transition");

      const transition = doc.startViewTransition(() => {
        // Apply the class synchronously so the "new" snapshot is already themed,
        // then let next-themes persist the choice.
        root.classList.toggle("dark", next === "dark");
        root.classList.toggle("light", next === "light");
        root.style.colorScheme = next;
        flushSync(() => setTheme(next));
      });

      transition.ready
        .then(() => {
          root.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${radius}px at ${x}px ${y}px)`,
              ],
            },
            {
              // From the logo the circle travels further; give it a touch more time.
              duration: fromAnchor ? 700 : 550,
              easing: "cubic-bezier(0.65, 0, 0.35, 1)",
              pseudoElement: "::view-transition-new(root)",
            },
          );
        })
        .catch(() => {});

      transition.finished.finally(() => {
        root.classList.remove("theme-transition");
      });
    },
    [resolvedTheme, setTheme],
  );

  return { resolvedTheme, toggleTheme };
}
