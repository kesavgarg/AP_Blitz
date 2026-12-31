"use client";

import { useActionState } from "react";
import Link from "next/link";
import { requestPasswordResetAction } from "@/actions/account";
import type { ActionState } from "@/actions/auth";

export default function ForgotPasswordPage() {
  const [state, action, pending] = useActionState(requestPasswordResetAction, undefined as ActionState);
  return (
    <div className="glass mx-auto my-16 w-[calc(100%-2rem)] max-w-md rounded-[2.2rem] p-7 md:p-9">
      <h1 className="font-display text-4xl">Reset your password</h1>
      <form action={action} className="mt-6 space-y-3">
        {state?.error ? <p className="text-sm text-coral">{state.error}</p> : null}
        {state?.success ? <p className="text-sm text-paper/80">{state.success}</p> : null}
        <label className="block text-sm">Email
          <input name="email" type="email" required className="mt-1 w-full rounded-2xl border border-white/15 bg-black/40 px-4 py-3.5 text-base" />
        </label>
        <button disabled={pending} className="velour w-full !py-4 !text-base">
          {pending ? "Sending…" : "Send reset link"}
        </button>
      </form>
      <Link href="/login" className="mt-4 inline-block text-sm text-volt">Back to log in</Link>
    </div>
  );
}
