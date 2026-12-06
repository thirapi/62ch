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
      <header className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-balance">
          Manajemen Blokir
        </h1>
        <p className="text-sm text-muted-foreground">
          Kelola daftar pemblokiran IP Address global
        </p>
      </header>

      <Suspense
        fallback={
          <div className="h-64 animate-pulse bg-muted/25 rounded-lg border border-border/60" />
        }
      >
        <BansListWrapper />
      </Suspense>
    </div>
  );
}
