"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useThemeTransition } from "@/hooks/use-theme-transition";
import {
  ArrowLeft,
  Clock,
  FolderKanban,
  History,
  LayoutGrid,
  LogOut,
  Menu,
  Moon,
  ShieldAlert,
  ShieldX,
  Sun,
  UserCog,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { logout } from "@/lib/actions/auth.actions";
import { cn } from "@/lib/utils";

interface ModHeaderProps {
  role?: string | null;
  email?: string | null;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  match: (pathname: string) => boolean;
}

function getNavItems(role?: string | null): NavItem[] {
  const items: NavItem[] = [
    {
      href: "/mod",
      label: "Laporan",
      icon: ShieldAlert,
      match: (p) => p === "/mod",
    },
    {
      href: "/mod/recent",
      label: "Post Terbaru",
      icon: Clock,
      match: (p) => p === "/mod/recent",
    },
    {
      href: "/mod/history",
      label: "Riwayat",
      icon: History,
      match: (p) => p === "/mod/history",
    },
  ];

  if (role !== "janitor") {
    items.push(
      {
        href: "/mod/bans",
        label: "Blokir IP",
        icon: ShieldX,
        match: (p) => p === "/mod/bans",
      },
      {
        href: "/mod/boards",
        label: "Board",
        icon: LayoutGrid,
        match: (p) => p.startsWith("/mod/boards"),
      },
    );
  }

  if (role === "admin") {
    items.push(
      {
        href: "/mod/categories",
        label: "Kategori",
        icon: FolderKanban,
        match: (p) => p.startsWith("/mod/categories"),
      },
      {
        href: "/mod/staff",
        label: "Staff",
        icon: UserCog,
        match: (p) => p.startsWith("/mod/staff"),
      },
    );
  }

  return items;
}

export function ModHeader({ role, email }: ModHeaderProps) {
  const pathname = usePathname();
  const { resolvedTheme, toggleTheme } = useThemeTransition();
  const [mounted, setMounted] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isLoggingOut, startLogout] = useTransition();

  useEffect(() => {
    setMounted(true);
  }, []);

  if (pathname === "/mod/login") return null;

  const navItems = getNavItems(role);
  const isJanitor = role === "janitor";
  const secondaryMobileItems = navItems.filter(
    (item) =>
      item.href !== "/mod" &&
      item.href !== "/mod/recent" &&
      item.href !== "/mod/history" &&
      item.href !== "/mod/bans",
  );
  const isSecondaryActive = secondaryMobileItems.some((item) =>
    item.match(pathname),
  );

  const handleLogout = () => {
    setDrawerOpen(false);
    startLogout(async () => {
      await logout();
    });
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/95 backdrop-blur-sm pt-[env(safe-area-inset-top,0px)]">
        <div className="container mx-auto flex h-12 max-w-7xl items-center justify-between gap-3 px-3 sm:px-4 md:h-14">
          {/* Left: Brand + Desktop Nav */}
          <div className="flex min-w-0 items-center gap-4 lg:gap-6">
            <Link
              href="/mod"
              className="flex shrink-0 items-baseline gap-1.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              translate="no"
            >
              <span className="font-bold text-base sm:text-lg tracking-tight">
                62<span className="text-accent">chan</span>
              </span>
            </Link>

            <nav
              aria-label="Navigasi moderasi"
              className="hidden md:flex min-w-0 items-center gap-1 overflow-x-auto"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = item.match(pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 lg:px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active
                        ? "bg-accent/15 text-accent font-semibold"
                        : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right: Site link, Role, Theme, Logout */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              href="/"
              className="hidden sm:inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Situs</span>
            </Link>

            {role && (
              <Badge
                variant="secondary"
                className="h-6 rounded-full border-none bg-muted/70 px-2.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground"
              >
                {role}
              </Badge>
            )}

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="h-8 w-8 rounded-full touch-manipulation"
              aria-label={
                mounted && resolvedTheme === "dark"
                  ? "Ganti ke mode terang"
                  : "Ganti ke mode gelap"
              }
            >
              {mounted && resolvedTheme === "dark" ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="hidden md:inline-flex h-8 gap-1.5 rounded-full px-3 text-xs font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isLoggingOut ? "Keluar…" : "Keluar"}</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navigasi moderasi mobile"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-background/95 backdrop-blur-sm pb-[env(safe-area-inset-bottom,0px)] md:hidden"
      >
        <div className={cn("grid h-14", isJanitor ? "grid-cols-4" : "grid-cols-5")}>
          <MobileNavLink
            href="/mod"
            label="Laporan"
            icon={ShieldAlert}
            active={pathname === "/mod"}
          />
          <MobileNavLink
            href="/mod/recent"
            label="Terbaru"
            icon={Clock}
            active={pathname === "/mod/recent"}
          />
          <MobileNavLink
            href="/mod/history"
            label="Riwayat"
            icon={History}
            active={pathname === "/mod/history"}
          />

          {!isJanitor ? (
            <>
              <MobileNavLink
                href="/mod/bans"
                label="Blokir"
                icon={ShieldX}
                active={pathname === "/mod/bans"}
              />
              <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
                <DrawerTrigger asChild>
                  <button
                    type="button"
                    className={cn(
                      "flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                      isSecondaryActive
                        ? "text-accent"
                        : "text-muted-foreground active:text-foreground",
                    )}
                  >
                    <Menu className="h-4 w-4" aria-hidden="true" />
                    <span>Menu</span>
                  </button>
                </DrawerTrigger>
                <DrawerContent className="overscroll-contain">
                  <DrawerHeader className="border-b border-border/50 pb-3 text-left">
                    <DrawerTitle className="text-sm font-semibold">
                      Menu Moderasi
                    </DrawerTitle>
                    <DrawerDescription className="truncate font-mono text-[11px]">
                      {email || "Akun Staff"} • {role || "staff"}
                    </DrawerDescription>
                  </DrawerHeader>

                  <div className="flex flex-col gap-1 p-3 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
                    {secondaryMobileItems.map((item) => {
                      const Icon = item.icon;
                      const active = item.match(pathname);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setDrawerOpen(false)}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "flex h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors touch-manipulation",
                            active
                              ? "bg-accent/15 text-accent font-semibold"
                              : "text-foreground hover:bg-muted/60",
                          )}
                        >
                          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}

                    <div className="my-1.5 border-t border-border/50" />

                    <Link
                      href="/"
                      onClick={() => setDrawerOpen(false)}
                      className="flex h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground touch-manipulation"
                    >
                      <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Kembali ke Situs</span>
                    </Link>

                    <button
                      type="button"
                      onClick={handleLogout}
                      disabled={isLoggingOut}
                      className="flex h-11 w-full items-center gap-3 rounded-xl px-3.5 text-left text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 touch-manipulation disabled:opacity-50"
                    >
                      <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{isLoggingOut ? "Keluar…" : "Keluar Akun"}</span>
                    </button>
                  </div>
                </DrawerContent>
              </Drawer>
            </>
          ) : (
            <>
              <MobileNavLink
                href="/"
                label="Situs"
                icon={ArrowLeft}
                active={false}
              />
              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted-foreground transition-colors active:text-destructive touch-manipulation disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>{isLoggingOut ? "Keluar…" : "Keluar"}</span>
              </button>
            </>
          )}
        </div>
      </nav>
    </>
  );
}

function MobileNavLink({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
        active
          ? "text-accent font-semibold"
          : "text-muted-foreground active:text-foreground",
      )}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      <span>{label}</span>
    </Link>
  );
}
