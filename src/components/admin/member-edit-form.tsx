"use client";

import { useActionState } from "react";
import { updateMemberDetails, type MemberEditState } from "@/actions/admin";
import { SubmitButton } from "@/components/ui/submit-button";

const field = "mt-1 w-full rounded-xl border border-white/10 bg-ink px-3 py-2 text-sm text-paper outline-none focus:border-volt/50";

export type EditableMember = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  gradeLevel: string | null;
  highSchool: string | null;
  cityCounty: string | null;
  bio: string | null;
  role: string;
};

/** Every detail the founder can change about one person, saved together. */
export function MemberEditForm({ member }: { member: EditableMember }) {
  const [state, action] = useActionState(updateMemberDetails, undefined as MemberEditState);
  const founder = member.role === "FOUNDER";
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="userId" value={member.id} />
      <label className="text-xs text-paper/60">
        First name
        <input name="firstName" defaultValue={member.firstName} required className={field} />
      </label>
      <label className="text-xs text-paper/60">
        Last name
        <input name="lastName" defaultValue={member.lastName} required className={field} />
      </label>
      <label className="text-xs text-paper/60">
        Email
        <input name="email" type="email" defaultValue={member.email} required className={field} />
      </label>
      <label className="text-xs text-paper/60">
        Phone
        <input name="phone" type="tel" defaultValue={member.phone ?? ""} className={field} />
      </label>
      <label className="text-xs text-paper/60">
        Grade
        <select name="gradeLevel" defaultValue={member.gradeLevel ?? ""} className={field}>
          <option value="">Not set</option>
          <option value="GRADE_9">9th grade</option>
          <option value="GRADE_10">10th grade</option>
          <option value="GRADE_11">11th grade</option>
          <option value="GRADE_12">12th grade</option>
        </select>
      </label>
      <label className="text-xs text-paper/60">
        High school
        <input name="highSchool" defaultValue={member.highSchool ?? ""} className={field} />
      </label>
      <label className="text-xs text-paper/60">
        City / County
        <input name="cityCounty" defaultValue={member.cityCounty ?? ""} className={field} />
      </label>
      <label className="text-xs text-paper/60">
        Permission
        {founder ? (
          <input value="Founder" disabled className={`${field} opacity-60`} />
        ) : (
          <select name="role" defaultValue={member.role} className={field}>
            <option value="MEMBER">Member</option>
            <option value="TEAM_ADMIN">Team admin</option>
            <option value="BLITZER">Blitzer (student account)</option>
          </select>
        )}
      </label>
      <label className="text-xs text-paper/60 sm:col-span-2">
        Bio / notes
        <textarea name="bio" defaultValue={member.bio ?? ""} rows={2} className={field} />
      </label>
      <label className="text-xs text-paper/60 sm:col-span-2">
        New password <span className="text-paper/40">(leave blank to keep theirs)</span>
        <input name="password" type="text" minLength={8} autoComplete="off" className={field} />
      </label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <SubmitButton className="rounded-full bg-volt px-4 py-2 text-sm font-semibold text-ink" pendingLabel="Saving…">
          Save details
        </SubmitButton>
        {state?.error ? <p className="text-sm text-coral">{state.error}</p> : null}
        {state?.saved ? <p className="text-sm text-volt">{state.saved}</p> : null}
      </div>
    </form>
  );
}
