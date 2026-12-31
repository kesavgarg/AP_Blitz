"use client";

import { startTransition, useActionState, useEffect, useRef, type FormEvent } from "react";
import { createMemberDirectly, type CreateMemberState } from "@/actions/admin";
import { RolePicker } from "@/components/admin/role-picker";

const field = "mt-1.5 w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3";

export function AddMemberForm({ roles }: { roles: Array<{ key: string; name: string }> }) {
  const [state, action, pending] = useActionState(createMemberDirectly, undefined as CreateMemberState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.added) formRef.current?.reset();
  }, [state]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    // Sending it ourselves keeps what was typed when something needs fixing.
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  }

  return (
    <form ref={formRef} action={action} onSubmit={onSubmit} className="grid gap-4 md:grid-cols-2">
      <p className="text-paper/65 md:col-span-2">They skip the application and log in with the password you set here.</p>
      <label className="text-sm">First name<input name="firstName" required className={field} /></label>
      <label className="text-sm">Last name<input name="lastName" required className={field} /></label>
      <label className="text-sm">Email<input name="email" type="email" required className={field} /></label>
      <label className="text-sm">Phone<input name="phone" type="tel" required className={field} /></label>
      <label className="text-sm md:col-span-2">
        Password, at least 8 characters
        <input name="password" type="text" required minLength={8} autoComplete="off" className={field} />
      </label>
      <fieldset className="md:col-span-2">
        <legend className="mb-2 text-sm">Roles. Pick one or more.</legend>
        <RolePicker roles={roles} />
      </fieldset>
      <label className="flex items-center gap-3 text-sm md:col-span-2">
        <input type="checkbox" name="sendLink" defaultChecked className="h-5 w-5 accent-[#ff8f4a]" />
        Email them a link to log in
      </label>
      <div className="flex flex-wrap items-center gap-4 md:col-span-2">
        <button type="submit" disabled={pending} className="velour !px-6 !py-3.5">
          {pending ? "Adding…" : "Add to the team"}
        </button>
        {state?.error ? <p role="alert" className="text-sm text-coral">{state.error}</p> : null}
        {state?.added ? <p role="status" className="text-sm text-volt">{state.added}</p> : null}
      </div>
    </form>
  );
}
