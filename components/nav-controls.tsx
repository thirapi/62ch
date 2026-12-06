"use client";

import Link from "next/link";
import {
  LogOutIcon,
  ModLockIcon,
  RefreshIcon,
  RulesIcon,
  SettingsIcon,
  WatchIcon,
} from "@/components/icons";
import { useThemeTransition } from "@/hooks/use-theme-transition";
import { cn } from "@/lib/utils";
import { useNav } from "./nav-provider";
import { useRouter } from "next/navigation";
import { useThreadWatcher } from "./thread-watcher-provider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useEffect, useState, useTransition } from "react";
import { logout } from "@/lib/actions/auth.actions";

interface NavControlsProps {
  user: any;
}

export function NavControls({ user }: NavControlsProps) {
  const { resolvedTheme, toggleTheme } = useThemeTransition();
  const {
    position,
    togglePosition,
    defaultBoardView,
    toggleDefaultBoardView,
    autoPlayGif,
    toggleAutoPlayGif,
    autoUpdateThread,
    toggleAutoUpdateThread,
    hoverPreview,
    toggleHoverPreview,
  } = useNav();
  const { toggleWatcher, watchedThreads } = useThreadWatcher();
  // The watcher list comes from localStorage; only show the badge after hydration
  // so server HTML and the first client render always match.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isLoggingOut, startLogout] = useTransition();

  const handleRefresh = () => {
    startTransition(() => {
      router.refresh();
    });
  };

  return (
    <div className="flex items-center gap-1.5 sm:gap-3">
      <span className="text-muted-foreground/50">[</span>

      {/* Refresh Button */}
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={handleRefresh}
            className="opacity-80 hover:opacity-100 transition-opacity cursor-pointer p-0.5"
            title="Segarkan halaman (Refresh)"
          >
            <RefreshIcon className={cn("size-3.5", isPending && "animate-spin")} />
          </button>
        </TooltipTrigger>
        <TooltipContent side="bottom">Segarkan halaman</TooltipContent>
      </Tooltip>
      <span className="text-muted-foreground/50">/</span>

      {/* Thread Watcher Toggle */}
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={toggleWatcher}
            className="relative opacity-80 hover:opacity-100 transition-opacity cursor-pointer p-0.5"
          >
            <WatchIcon className="size-3.5" />
            {hydrated && watchedThreads.some(t => t.currentReplyCount > t.lastReadReplyCount) && (
              <span className={cn(
                "absolute -top-1 -right-1 size-2 rounded-full border border-background",
                watchedThreads.some(t => t.hasNewReplyToMe) ? "bg-red-500" : "bg-primary"
              )} />
            )}
          </button>
        </TooltipTrigger>
        <TooltipContent side="bottom">Utas yang diikuti</TooltipContent>
      </Tooltip>
      <span className="text-muted-foreground/50">/</span>

      {/* Rules Link - Hidden on mobile, moved to dropdown */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Link
            href="/rules"
            className="opacity-80 hover:opacity-100 transition-opacity hidden sm:inline"
          >
            <RulesIcon className="size-3.5" />
          </Link>
        </TooltipTrigger>
        <TooltipContent side="bottom">Peraturan</TooltipContent>
      </Tooltip>
      <span className="text-muted-foreground/50 hidden sm:inline">/</span>

      {/* Admin/Mod Link if user exists */}
      {user && (
        <>
          <Tooltip>
            <TooltipTrigger asChild>
              <Link
                href="/mod"
                className="text-accent opacity-80 hover:opacity-100 transition-opacity font-bold"
              >
                <ModLockIcon className="size-3.5" />
              </Link>
            </TooltipTrigger>
            <TooltipContent side="bottom">Panel Mod</TooltipContent>
          </Tooltip>
          <span className="text-muted-foreground/50">/</span>
        </>
      )}

      {/* Settings Menu */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="opacity-80 hover:opacity-100 transition-opacity cursor-pointer">
            <SettingsIcon className="size-3.5" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          sideOffset={8}
          aria-label="Pengaturan"
          className="w-64 p-1 font-mono text-[11px]"
        >
          <DropdownMenuItem
            asChild
            className="cursor-pointer gap-2 px-2 py-1.5 text-[11px] sm:hidden focus:text-accent"
          >
            <Link href="/rules">
              <RulesIcon className="size-3.5 opacity-70" />
              <span>Peraturan</span>
            </Link>
          </DropdownMenuItem>

          <SettingsSection title="Tampilan">
            <SettingToggle
              label="Mode gelap"
              hint="Tema terang / gelap"
              checked={resolvedTheme === "dark"}
              onToggle={toggleTheme}
            />
            <SettingToggle
              label="Nav tetap"
              hint="Bar navigasi ikut saat menggulir"
              checked={position === "sticky"}
              onToggle={togglePosition}
            />
            <SettingToggle
              label="Autoplay GIF"
              hint="Putar GIF di thumbnail"
              checked={autoPlayGif}
              onToggle={toggleAutoPlayGif}
            />
            <SettingToggle
              label="Pratinjau hover"
              hint="Gambar penuh saat kursor di thumbnail"
              checked={hoverPreview}
              onToggle={toggleHoverPreview}
              className="hidden sm:flex"
            />
          </SettingsSection>

          <SettingsSection title="Board & thread">
            <SettingToggle
              label="Buka katalog"
              hint="Board dibuka dalam tampilan katalog"
              checked={defaultBoardView === "catalog"}
              onToggle={toggleDefaultBoardView}
            />
            <SettingToggle
              label="Auto-update"
              hint="Muat balasan baru otomatis"
              checked={autoUpdateThread}
              onToggle={toggleAutoUpdateThread}
            />
          </SettingsSection>

          {user && (
            <>
              <DropdownMenuSeparator className="my-1" />
              <div className="flex items-center gap-2 px-2 py-1.5">
                <span className="shrink-0 rounded-sm bg-accent/15 px-1.5 py-px text-[10px] font-bold text-accent">
                  {user.role}
                </span>
                <span className="min-w-0 truncate text-muted-foreground" title={user.email}>
                  {user.email}
                </span>
              </div>
              <DropdownMenuItem
                onSelect={() => startLogout(() => logout())}
                disabled={isLoggingOut}
                variant="destructive"
                className="cursor-pointer gap-2 px-2 py-1.5 text-[11px]"
              >
                <LogOutIcon className="size-3.5" />
                <span>{isLoggingOut ? "Keluar…" : "Keluar"}</span>
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <span className="text-muted-foreground/50">]</span>
    </div>
  );
}

function SettingsSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <DropdownMenuGroup className="pt-1.5 first:pt-0.5">
      <DropdownMenuLabel className="flex items-center gap-2 px-2 pb-1 pt-0.5 text-[10px] font-normal text-muted-foreground">
        <span>{title}</span>
        <span className="h-px flex-1 bg-border/70" aria-hidden="true" />
      </DropdownMenuLabel>
      {children}
    </DropdownMenuGroup>
  );
}

function SettingToggle({
  label,
  hint,
  checked,
  onToggle,
  className,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onToggle: (origin: { currentTarget: EventTarget | null }) => void;
  className?: string;
}) {
  return (
    <DropdownMenuItem
      onSelect={(e) => {
        // Keep the menu open so several settings can be flipped in a row.
        e.preventDefault();
        onToggle({ currentTarget: e.currentTarget });
      }}
      className={cn("cursor-pointer items-center gap-3 px-2 py-1.5 text-[11px]", className)}
      role="menuitemcheckbox"
      aria-checked={checked}
    >
      <span className="flex min-w-0 flex-col">
        <span className={cn("leading-tight", checked && "text-foreground")}>
          {label}
        </span>
        <span className="truncate text-[10px] leading-tight text-muted-foreground">
          {hint}
        </span>
      </span>
      <Switch checked={checked} />
    </DropdownMenuItem>
  );
}

/** Purely visual: the menu item carries the role/aria-checked. */
function Switch({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative ml-auto inline-flex h-3.5 w-6 shrink-0 items-center rounded-full transition-colors duration-200",
        checked ? "bg-accent" : "bg-muted-foreground/25",
      )}
    >
      <span
        className={cn(
          "absolute left-0.5 size-2.5 rounded-full bg-background shadow-sm transition-transform duration-200",
          checked && "translate-x-2.5",
        )}
      />
    </span>
  );
}
