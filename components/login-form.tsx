"use client";

import { useActionState } from "react";
import { login } from "@/lib/actions/auth.actions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export function LoginForm() {
  const [state, action, isPending] = useActionState(login, undefined);

  return (
    <form action={action} className="space-y-4 w-full">
      <div className="space-y-1.5">
        <Label htmlFor="email" className="text-xs font-medium">
          Email
        </Label>
        <Input
          type="email"
          id="email"
          name="email"
          autoComplete="email"
          spellCheck={false}
          placeholder="staff@62chan.qzz.io…"
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="password" className="text-xs font-medium">
          Password
        </Label>
        <Input
          type="password"
          id="password"
          name="password"
          autoComplete="current-password"
          placeholder="Masukkan password…"
          required
        />
      </div>

      {state?.error && (
        <p
          role="alert"
          aria-live="polite"
          className="rounded-sm border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          {state.error}
        </p>
      )}

      <Button type="submit" disabled={isPending} className="w-full h-9">
        {isPending ? "Memproses…" : "Masuk"}
      </Button>
    </form>
  );
}
