import {
  getBans,
  getAdminOrModeratorAuthorizer,
} from "@/lib/actions/moderation.actions";
import { BanList } from "@/components/ban-list";
import { Suspense } from "react";

async function BansListWrapper() {
  const bans = await getBans();
  return <BanList initialBans={bans} />;
}

export default async function BansManagementPage() {
  await getAdminOrModeratorAuthorizer();
  return (
    <div className="space-y-4 sm:space-y-6">
      <header className="border-b border-border/50 pb-3">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-balance">
          Manajemen Blokir
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          Kelola daftar pemblokiran IP Address global
        </p>
      </header>

      <Suspense
        fallback={
          <div className="h-64 animate-pulse bg-muted/25 rounded-2xl" />
        }
      >
        <BansListWrapper />
      </Suspense>
    </div>
  );
}
