/**
 * 62chan icon set for the public site chrome (header / nav).
 *
 * Drawn natively on a 14×14 grid so that at the header size (`size-3.5`,
 * 14px) one unit is exactly one pixel: strokes are 2px and sit on whole-pixel
 * coordinates, shapes are solid (like the logo's lettering) instead of
 * translucent fills. That keeps them as crisp as possible at small sizes.
 * All shapes use `currentColor`, so they follow text color and theme.
 */
import type { SVGProps } from "react";
import { cn } from "@/lib/utils";

type IconProps = SVGProps<SVGSVGElement>;

function Icon({
  className,
  children,
  grid = 14,
  ...props
}: IconProps & { grid?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${grid} ${grid}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={cn("size-3.5 shrink-0", className)}
      {...props}
    >
      {children}
    </svg>
  );
}

/** Beranda: solid house with a door cut out of the base. */
export function HomeIcon(props: IconProps) {
  return (
    <Icon {...props} stroke="none" fill="currentColor">
      <path d="M6.36 1.76a1 1 0 0 1 1.28 0l5 4.2a1 1 0 0 1 .36.77V12a1 1 0 0 1-1 1H9V9.5a1 1 0 0 0-1-1H6a1 1 0 0 0-1 1V13H2a1 1 0 0 1-1-1V6.73a1 1 0 0 1 .36-.77Z" />
    </Icon>
  );
}

/** Daftar board: four solid tiles, the last one rounder. */
export function BoardsIcon(props: IconProps) {
  return (
    <Icon {...props} fill="currentColor" stroke="none">
      <rect x="1" y="1" width="5" height="5" rx="1.5" />
      <rect x="8" y="1" width="5" height="5" rx="1.5" />
      <rect x="1" y="8" width="5" height="5" rx="1.5" />
      <rect x="8" y="8" width="5" height="5" rx="2.5" />
    </Icon>
  );
}

/** 12×12 grid: used at `size-3`. */
export function ChevronDownIcon({ className, ...props }: IconProps) {
  return (
    <Icon grid={12} className={cn("size-3", className)} {...props}>
      <path d="M3 4.5 6 7.5 9 4.5" />
    </Icon>
  );
}

/** Segarkan. */
export function RefreshIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 7a5 5 0 1 1-1.5-3.6" />
      <path d="M13 1v4.5H8.5Z" fill="currentColor" stroke="none" />
    </Icon>
  );
}

/** Utas yang diikuti: solid eye, ring of negative space, solid pupil. */
export function WatchIcon(props: IconProps) {
  return (
    <Icon {...props} stroke="none" fill="currentColor">
      <path
        fillRule="evenodd"
        d="M.5 7C2.4 3.4 4.6 2 7 2s4.6 1.4 6.5 5c-1.9 3.6-4.1 5-6.5 5S2.4 10.6.5 7ZM7 4.25a2.75 2.75 0 1 0 0 5.5 2.75 2.75 0 0 0 0-5.5Z"
      />
      <circle cx="7" cy="7" r="1.75" />
    </Icon>
  );
}

/** Peraturan: solid rule sheet with cut-out lines. */
export function RulesIcon(props: IconProps) {
  return (
    <Icon {...props} stroke="none" fill="currentColor">
      <path
        fillRule="evenodd"
        d="M4 1h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2ZM4 4v1h6V4ZM4 7v1h6V7ZM4 10v1h4v-1Z"
      />
    </Icon>
  );
}

/** Panel mod: shackle + solid body with a keyhole. */
export function ModLockIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 6V4.5a3 3 0 0 1 6 0V6" />
      <path
        fill="currentColor"
        stroke="none"
        fillRule="evenodd"
        d="M4 6h6a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Zm2 2.5v2a1 1 0 0 0 2 0v-2a1 1 0 0 0-2 0Z"
      />
    </Icon>
  );
}

/** Pengaturan: two sliders with solid knobs. */
export function SettingsIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M1.5 4h11M1.5 10h11" />
      <circle cx="4.5" cy="4" r="2.5" fill="currentColor" stroke="none" />
      <circle cx="9.5" cy="10" r="2.5" fill="currentColor" stroke="none" />
    </Icon>
  );
}

export function LogOutIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M6 2H3v10h3" />
      <path d="M6 7h6.5M10 4.5 12.5 7 10 9.5" />
    </Icon>
  );
}
