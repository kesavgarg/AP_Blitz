"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { loginAction, type ActionState } from "@/actions/auth";

export function LoginForm({ next, email }: { next?: string; email?: string }) {
  const [state, action, pending] = useActionState(loginAction, undefined as ActionState);
  // Held here so a wrong password doesn't also wipe the email.
  const [address, setAddress] = useState(email ?? "");
  return (
    <form action={action} className="space-y-4">
      {next ? <input type="hidden" name="next" value={next} /> : null}
      {state?.error ? (
        <p role="alert" className="rounded-2xl border border-coral/40 bg-coral/10 px-4 py-3 text-sm text-coral">
          {state.error}
        </p>
      ) : null}
      <label className="block text-sm">
        Email
        <input
          name="email"
          type="email"
          required
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          autoComplete="email"
          className="mt-1.5 w-full rounded-2xl border border-white/15 bg-black/40 px-4 py-3.5 text-base"
        />
      </label>
      <label className="block text-sm">
        Password
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="mt-1.5 w-full rounded-2xl border border-white/15 bg-black/40 px-4 py-3.5 text-base"
        />
      </label>
      <button
        disabled={pending}
        className="velour w-full !py-4 !text-base"
      >
        {pending ? "Logging in…" : "Log in"}
      </button>
      <p className="flex flex-wrap justify-between gap-3 text-sm">
        <Link href="/forgot-password" className="text-volt">Forgot password</Link>
        <Link href="/register" className="text-volt">Make a student account</Link>
      </p>
    </form>
  );
}
