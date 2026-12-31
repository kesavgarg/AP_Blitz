"use client";

import { useActionState, useState } from "react";
import { setMemberPassword, type PasswordState } from "@/actions/admin";
import { SubmitButton } from "@/components/ui/submit-button";

const WORDS = [
  "comet", "river", "maple", "rocket", "tiger", "ocean", "ember", "falcon", "cedar", "meteor", "canyon", "harbor",
  "planet", "silver", "thunder", "willow", "orbit", "summit", "lantern", "coral", "marble", "breeze", "copper", "galaxy",
];

function pick(max: number) {
  return crypto.getRandomValues(new Uint32Array(1))[0] % max;
}

/** Easy to read out loud or text, and still hard to guess. */
function suggest() {
  const word = () => WORDS[pick(WORDS.length)];
  return `${word()}-${word()}-${word()}-${String(pick(10000)).padStart(4, "0")}`;
}

/** Kesav sets a new password for someone who forgot theirs. */
export function PasswordForm({ userId, firstName, self }: { userId: string; firstName: string; self: boolean }) {
  const [password, setPassword] = useState("");
  const [copied, setCopied] = useState(false);
  const [state, action] = useActionState(setMemberPassword, undefined as PasswordState);

  function change(value: string) {
    setPassword(value);
    setCopied(false);
  }

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="userId" value={userId} />
      <label className="block text-sm text-paper/70">
        New password for {self ? "you" : firstName}
        <input
          name="password"
          value={password}
          onChange={(e) => change(e.target.value)}
          required
          minLength={8}
          maxLength={72}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="At least 8 characters"
          className="mt-1.5 w-full rounded-xl border border-white/15 bg-ink px-3.5 py-3 text-base text-paper outline-none"
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <SubmitButton className="velour" pendingLabel="Changing…">
          Change password
        </SubmitButton>
        <button type="button" onClick={() => change(suggest())} className="rounded-full border border-white/20 px-4 py-2.5 text-sm font-semibold">
          Make one up
        </button>
        {password ? (
          <button
            type="button"
            onClick={() => navigator.clipboard.writeText(password).then(() => setCopied(true), () => setCopied(false))}
            className="rounded-full border border-white/20 px-4 py-2.5 text-sm font-semibold"
          >
            {copied ? "Copied" : "Copy it"}
          </button>
        ) : null}
      </div>
      <p role="status" className="text-sm text-paper/65">
        {state?.error ? <span className="text-coral">{state.error}</span> : null}
        {state?.saved ? <span className="text-volt">{state.saved}</span> : null}
        {!state
          ? self
            ? "You stay logged in here."
            : `${firstName} gets logged out everywhere and uses this one next time.`
          : null}
      </p>
    </form>
  );
}
