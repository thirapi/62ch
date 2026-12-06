import { ModHeader } from "@/components/mod-header";
import { getAuthUserCached } from "@/lib/data/request-cache";
import { Suspense } from "react";

async function ModHeaderWithAuth() {
  // Shares the per-request session lookup with the protected layout & page.
  const user = await getAuthUserCached();
  return <ModHeader role={user?.role ?? null} email={user?.email ?? null} />;
}

export default async function ModerationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      <Suspense fallback={<div className="h-12 md:h-14 border-b bg-card" />}>
        <ModHeaderWithAuth />
      </Suspense>

      <main className="container mx-auto max-w-7xl px-3 sm:px-4 py-4 sm:py-6 pb-[calc(5rem+env(safe-area-inset-bottom,0px))] md:pb-12">
        {children}
      </main>
    </div>
  );
}
