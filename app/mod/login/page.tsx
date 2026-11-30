import { LoginForm } from "@/components/login-form";
import { getModeratorAuthorizer } from "@/lib/actions/moderation.actions";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default async function LoginPage() {
  try {
    const user = await getModeratorAuthorizer();
    if (user) redirect("/mod");
  } catch {
    // Not logged in, stay on page
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100dvh-6rem)] px-3 py-8">
      <div className="w-full max-w-sm rounded-2xl bg-muted/30 p-6 sm:p-7 space-y-5">
        <div className="space-y-1 text-center">
          <p
            className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent"
            translate="no"
          >
            62chan Staff
          </p>
          <h1 className="text-xl font-bold tracking-tight">Moderator Login</h1>
          <p className="text-xs text-muted-foreground">
            Masuk dengan akun staf untuk mengakses panel moderasi
          </p>
        </div>

        <LoginForm />

        <div className="border-t pt-4 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Kembali ke 62chan
          </Link>
        </div>
      </div>
    </div>
  );
}
