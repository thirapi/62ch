import { ModHeader } from "@/components/mod-header";
import { lucia } from "@/lib/auth";
import { cookies } from "next/headers";
import { Suspense } from "react";

async function ModHeaderWithAuth() {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get(lucia.sessionCookieName)?.value || null;
  let role: string | null = null;
  let email: string | null = null;

  if (sessionId) {
    try {
      const { user } = await lucia.validateSession(sessionId);
      if (user) {
        role = user.role;
        email = user.email ?? null;
      }
    } catch {
      // Ignored
    }
  }

  return <ModHeader role={role} email={email} />;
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
