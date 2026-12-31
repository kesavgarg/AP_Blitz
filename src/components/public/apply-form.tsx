"use client";

import { useActionState, useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { submitApplication, type ApplyState } from "@/actions/applications";
import { APPLY_LANES, type ApplyLaneId } from "@/lib/roles";
import { SUBJECTS } from "@/lib/subjects";
import { Icon } from "@/components/ui/icon";

const inputClass =
  "mt-2 w-full rounded-2xl border border-white/12 bg-black/40 px-4 py-3.5 text-base text-paper transition focus:border-volt/60";
const sectionClass = "glass rounded-[2rem] p-6 md:p-8";

function isNextRedirect(err: unknown) {
  return (
    typeof err === "object" &&
    err !== null &&
    "digest" in err &&
    typeof err.digest === "string" &&
    err.digest.startsWith("NEXT_REDIRECT")
  );
}

function isPhonePhoto(file: File) {
  if (file.type === "image/gif") return false;
  if (file.type.startsWith("image/")) return true;
  if (/\.(jpe?g|png|webp|hei[cf])$/i.test(file.name)) return true;
  // iPhone's photo picker often leaves the file type blank.
  return file.type === "" && file.size > 0;
}

async function loadPhoto(file: File) {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (bitmap) {
    return {
      source: bitmap as CanvasImageSource,
      width: bitmap.width,
      height: bitmap.height,
      close: () => bitmap.close(),
    };
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("decode"));
      img.src = url;
    });
    return {
      source: img as CanvasImageSource,
      width: img.naturalWidth,
      height: img.naturalHeight,
      close: () => URL.revokeObjectURL(url),
    };
  } catch {
    URL.revokeObjectURL(url);
    return null;
  }
}

async function jpegFile(source: CanvasImageSource, width: number, height: number) {
  const scale = Math.min(1, 1200 / Math.max(width, height, 1));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  for (const quality of [0.72, 0.55, 0.4]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size > 0) return new File([blob], "photo.jpg", { type: "image/jpeg" });
  }
  return null;
}

async function preparePhoto(file: File): Promise<{ file: File } | { error: string }> {
  const heic = file.type === "image/heic" || file.type === "image/heif" || /\.hei[cf]$/i.test(file.name);
  const unreadable = "This browser couldn't read that photo. Save it as a JPG, or take a screenshot of it, and upload that.";
  if (!isPhonePhoto(file) && file.size <= 3_500_000) return { file };
  // Any big photo gets shrunk to a small JPG here, so its size never blocks the form.
  const loaded = await loadPhoto(file);
  if (!loaded) {
    if (heic || file.size > 3_500_000 || !file.type) return { error: unreadable };
    return { file };
  }
  try {
    const next = await jpegFile(loaded.source, loaded.width, loaded.height);
    if (!next) return { error: unreadable };
    return { file: next };
  } finally {
    loaded.close();
  }
}

async function submitWithSmallPhoto(prev: ApplyState, formData: FormData): Promise<ApplyState> {
  try {
    const photo = formData.get("photo");
    if (photo instanceof File && photo.size > 0) {
      const prepared = await preparePhoto(photo);
      if ("error" in prepared) return { error: prepared.error, fieldErrors: { photo: [prepared.error] } };
      formData.set("photo", prepared.file);
    }
    return await submitApplication(prev, formData);
  } catch (err) {
    if (isNextRedirect(err)) throw err;
    console.error("[apply:form]", err);
    return { error: "The application did not send. Use a JPG or PNG photo and try again." };
  }
}

type Errors = Record<string, string>;

const FIELD_LABELS: Record<string, string> = {
  lane: "Role",
  videoLane: "Kind of videos",
  firstName: "First name",
  lastName: "Last name",
  gradeLevel: "Grade level",
  highSchool: "High school",
  cityCounty: "City / County",
  email: "Personal email",
  phone: "Phone number",
  photo: "Photo of yourself",
  keepSiteOpen: "Keep the website open",
  canBeRemoved: "You can get kicked",
  weeklyDeadline: "Weekly deadline",
  deadlineScenario: "Missed deadline answer",
};

const FIELD_ORDER = Object.keys(FIELD_LABELS);

/**
 * Checks the whole form at once so every missing answer is flagged together.
 * One-video applicants only answer the short list: who they are, the role, experience, anything else.
 */
function findProblems(data: FormData, choosesVideos: boolean, oneVideo: boolean): Errors {
  const text = (name: string) => String(data.get(name) ?? "").trim();
  const errors: Errors = {};
  if (!text("firstName")) errors.firstName = "Add your first name.";
  if (!text("lastName")) errors.lastName = "Add your last name.";
  if (!text("gradeLevel")) errors.gradeLevel = "Pick your grade.";
  if (!text("highSchool")) errors.highSchool = "Add your high school.";
  if (!oneVideo && !text("cityCounty")) errors.cityCounty = "Add your city or county.";
  const email = text("email");
  if (!email) errors.email = "Add your email.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "That email doesn't look right.";
  const phone = text("phone");
  if (!phone) errors.phone = "Add your phone number.";
  else if (phone.length < 7) errors.phone = "That phone number looks too short.";
  const photo = data.get("photo");
  if (!(photo instanceof File) || photo.size < 1) errors.photo = "Upload a photo of yourself.";
  if (!text("lane")) errors.lane = "Pick a role.";
  if (choosesVideos && !text("videoLane")) errors.videoLane = "Pick educational or promotional.";
  if (oneVideo) return errors;
  for (const name of ["keepSiteOpen", "canBeRemoved", "weeklyDeadline"]) {
    const answer = text(name);
    if (!answer) errors[name] = "Answer this one.";
    else if (answer !== "YES") errors[name] = "You need to answer Yes to apply.";
  }
  const scenario = text("deadlineScenario");
  if (!scenario) errors.deadlineScenario = "Answer this one.";
  else if (scenario.length < 12) errors.deadlineScenario = "Write a little more here.";
  return errors;
}

function focusField(name: string) {
  const el = document.querySelector<HTMLElement>(`[data-field="${name}"]`);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  el.querySelector<HTMLElement>("input:not([type=hidden]), select, textarea")?.focus({ preventScroll: true });
}

export function ApplyForm({ defaultLane }: { defaultLane?: ApplyLaneId }) {
  const [errors, setErrors] = useState<Errors>({});
  const [state, action, pending] = useActionState(async (prev: ApplyState, data: FormData) => {
    const result = await submitWithSmallPhoto(prev, data);
    // Errors the server sends back get the same highlighting as the ones caught here.
    const fromServer: Errors = {};
    for (const [name, messages] of Object.entries(result?.fieldErrors ?? {})) {
      if (messages?.[0]) fromServer[name] = messages[0];
    }
    setErrors(fromServer);
    return result;
  }, undefined as ApplyState);
  const [, startTransition] = useTransition();
  const [lane, setLane] = useState<ApplyLaneId>(
    APPLY_LANES.some((item) => item.id === defaultLane) ? (defaultLane as ApplyLaneId) : "one-video",
  );
  const [checked, setChecked] = useState(false);
  const [preview, setPreview] = useState("");
  const chosen = APPLY_LANES.find((item) => item.id === lane);
  const oneVideo = lane === "one-video";
  const alertRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!state?.error) return;
    const first = FIELD_ORDER.find((name) => state.fieldErrors?.[name]?.length);
    if (first) focusField(first);
    else alertRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [state]);

  // The photo preview is a local object URL; let the old one go when it changes.
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const missing = FIELD_ORDER.filter((name) => errors[name]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    // Sending it ourselves stops React from clearing the form when there's an error.
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const classes = [...data.getAll("apPick").map(String), String(data.get("apOther") ?? "").trim()].filter(Boolean);
    data.delete("apPick");
    data.delete("apOther");
    data.set("apClasses", classes.join(", "));
    const problems = findProblems(data, Boolean(chosen?.choosesVideos), oneVideo);
    setChecked(true);
    setErrors(problems);
    const first = FIELD_ORDER.find((name) => problems[name]);
    if (first) {
      focusField(first);
      return;
    }
    startTransition(() => action(data));
  }

  function clearError(event: FormEvent<HTMLFormElement>) {
    const name = (event.target as HTMLInputElement).name;
    if (!name || !errors[name]) return;
    setErrors((current) => {
      const next = { ...current };
      delete next[name];
      return next;
    });
  }

  return (
    <form action={action} onSubmit={onSubmit} onChange={clearError} noValidate className="space-y-5">
      <section className={sectionClass}>
        <h2 className="font-display text-3xl">What do you want to do?</h2>
        <div className="mt-6 grid gap-3" data-field="lane">
          {APPLY_LANES.map((item) => (
            <label
              key={item.id}
              className="flex cursor-pointer items-center gap-4 rounded-3xl border border-white/12 bg-black/25 p-5 transition has-checked:border-volt has-checked:bg-volt/15 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-volt"
            >
              <input
                type="radio"
                name="lane"
                value={item.id}
                checked={lane === item.id}
                onChange={() => setLane(item.id)}
                required
                className="h-5 w-5 shrink-0 accent-[#ff8f4a]"
              />
              <span>
                <span className="block font-display text-xl font-bold">{item.name}</span>
                <span className="mt-0.5 block text-paper/70">{item.description}</span>
              </span>
            </label>
          ))}
          <ErrorText message={errors.lane} />
        </div>
        {chosen?.choosesVideos ? (
          <fieldset data-field="videoLane" className="mt-7">
            <legend className="font-semibold">What kind of videos?</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              <Pill type="radio" name="videoLane" value="EDUCATIONAL">Educational and promotional</Pill>
              <Pill type="radio" name="videoLane" value="PROMOTIONAL">Only promotional</Pill>
            </div>
            <ErrorText message={errors.videoLane} />
          </fieldset>
        ) : (
          <input type="hidden" name="videoLane" value="" />
        )}
      </section>

      <section className={sectionClass}>
        <h2 className="font-display text-3xl">Who are you?</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <Field label="First name" name="firstName" autoComplete="given-name" error={errors.firstName} />
          <Field label="Last name" name="lastName" autoComplete="family-name" error={errors.lastName} />
          <Field label="Email you check" name="email" type="email" autoComplete="email" error={errors.email} />
          <Field label="Phone number" name="phone" type="tel" autoComplete="tel" error={errors.phone} />
          <Field label="High school" name="highSchool" error={errors.highSchool} />
          {oneVideo ? null : <Field label="City or county" name="cityCounty" error={errors.cityCounty} />}
          <fieldset data-field="gradeLevel" className="md:col-span-2">
            <legend className="text-sm font-medium">Grade</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {[9, 10, 11, 12].map((grade) => (
                <Pill key={grade} type="radio" name="gradeLevel" value={`GRADE_${grade}`}>{`${grade}th`}</Pill>
              ))}
            </div>
            <ErrorText message={errors.gradeLevel} />
          </fieldset>
          <div className="md:col-span-2" data-field="photo">
            <label
              className={`flex cursor-pointer items-center gap-5 rounded-3xl border border-dashed p-4 transition hover:border-volt/70 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-volt ${errors.photo ? "border-coral/70 bg-coral/5" : "border-white/25 bg-black/25"}`}
            >
              <span className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-2xl bg-white/8 text-paper/60">
                {preview ? (
                  // A photo straight from the visitor's device, shown before it is sent.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preview} alt="Your photo" className="h-full w-full object-cover" onError={() => setPreview("")} />
                ) : (
                  <Icon name="camera" className="h-8 w-8" />
                )}
              </span>
              <span>
                <span className="block font-semibold">{preview ? "Change the photo" : "Add a photo of yourself"}</span>
                <span className="mt-0.5 block text-sm text-paper/65">Any size works. Only Kesav&apos;s team sees it.</span>
              </span>
              <input
                name="photo"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic"
                required
                aria-invalid={Boolean(errors.photo)}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  setPreview(file ? URL.createObjectURL(file) : "");
                }}
                className="sr-only"
              />
            </label>
            <ErrorText message={errors.photo} />
          </div>
        </div>
      </section>

      {oneVideo ? null : (
        <section className={sectionClass}>
          <h2 className="font-display text-3xl">
            Which APs are you taking? <span className="text-xl font-medium text-paper/55">Optional</span>
          </h2>
          <p className="mt-2 text-paper/70">Tap any that fit, or skip this.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {SUBJECTS.map((subject) => (
              <Pill key={subject.slug} type="checkbox" name="apPick" value={subject.name}>
                {subject.name.replace(/^AP /, "")}
              </Pill>
            ))}
          </div>
          <label className="mt-5 block text-sm font-medium">
            Any others?
            <input name="apOther" className={inputClass} />
          </label>
        </section>
      )}

      <section className={sectionClass}>
        <h2 className="font-display text-3xl">
          Done this before? <span className="text-xl font-medium text-paper/55">Optional</span>
        </h2>
        <p className="mt-2 text-paper/70">It helps, but you don&apos;t need experience. If you&apos;re new, say why you want to learn it here.</p>
        <textarea name="experience" aria-label="Your experience" rows={4} className={`${inputClass} !mt-5`} />
      </section>

      {oneVideo ? null : (
        <section className={sectionClass}>
          <h2 className="font-display text-3xl">What we need from you</h2>
          <div className="mt-4 divide-y divide-white/10">
            <YesNo
              name="keepSiteOpen"
              question="Keep the AP Blitz site open. That's how you get notifications."
              error={errors.keepSiteOpen}
            />
            <YesNo
              name="canBeRemoved"
              question="You can get kicked if you disappear, miss the work, or stop showing up."
              error={errors.canBeRemoved}
            />
            <YesNo
              name="weeklyDeadline"
              question="Make at least one thing every week, by the deadline you're given."
              error={errors.weeklyDeadline}
            />
          </div>
          <label className="mt-6 block font-medium" data-field="deadlineScenario">
            You realize you won&apos;t make a deadline. What do you do?
            <textarea
              name="deadlineScenario"
              required
              rows={4}
              aria-invalid={Boolean(errors.deadlineScenario)}
              className={inputCls(errors.deadlineScenario)}
            />
            <span className="mt-2 block text-sm font-normal text-paper/60">Hint: disappearing is the wrong answer.</span>
            <ErrorText message={errors.deadlineScenario} />
          </label>
        </section>
      )}

      <section className={sectionClass}>
        <h2 className="font-display text-3xl">
          Anything else? <span className="text-xl font-medium text-paper/55">Optional</span>
        </h2>
        <textarea name="additionalInfo" aria-label="Anything else" rows={3} className={`${inputClass} !mt-5`} />
      </section>

      {missing.length > 0 ? (
        <div role="alert" className="rounded-2xl border border-coral/40 bg-coral/10 px-4 py-3 text-sm text-coral">
          <p className="font-semibold">
            {missing.length === 1 ? "One thing left before you can submit:" : `${missing.length} things left before you can submit:`}
          </p>
          <p className="mt-1 text-paper/70">Everything else you filled in is saved on this page.</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {missing.map((name) => (
              <li key={name}>
                <button
                  type="button"
                  onClick={() => focusField(name)}
                  className="rounded-full border border-coral/50 px-3 py-1 text-xs font-semibold text-coral hover:bg-coral/15"
                >
                  {FIELD_LABELS[name]}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : state?.error && checked ? (
        <div ref={alertRef} role="alert" className="rounded-2xl border border-coral/40 bg-coral/10 px-4 py-3 text-sm text-coral">
          {state.error} Your answers are still here.
        </div>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="velour w-full !py-5 !text-lg md:w-auto md:!px-12"
      >
        {pending ? "Sending…" : "Submit application"}
      </button>
    </form>
  );
}

function inputCls(error?: string) {
  return error ? `${inputClass} border-coral/70 bg-coral/5 focus:border-coral focus:ring-coral/15` : inputClass;
}

function ErrorText({ message }: { message?: string }) {
  return message ? <p className="mt-2 text-sm font-medium text-coral">{message}</p> : null;
}

function Field({
  label,
  name,
  type = "text",
  autoComplete,
  error,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  error?: string;
}) {
  return (
    <label className="block text-sm font-medium" data-field={name}>
      {label}
      <input name={name} type={type} autoComplete={autoComplete} required aria-invalid={Boolean(error)} className={inputCls(error)} />
      <ErrorText message={error} />
    </label>
  );
}

function Pill({
  type,
  name,
  value,
  children,
}: {
  type: "radio" | "checkbox";
  name: string;
  value: string;
  children: React.ReactNode;
}) {
  return (
    <label className="cursor-pointer rounded-full border border-white/15 bg-black/25 px-4 py-2.5 text-sm font-medium transition has-checked:border-volt has-checked:bg-volt has-checked:text-[#1a0d07] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-volt">
      <input type={type} name={name} value={value} className="sr-only" />
      {children}
    </label>
  );
}

function YesNo({ name, question, error }: { name: string; question: string; error?: string }) {
  return (
    <fieldset data-field={name} className="py-5">
      <legend className="float-left mb-3 w-full text-paper/90 md:mb-0 md:w-[calc(100%-13rem)]">{question}</legend>
      <div className="flex gap-2 md:justify-end">
        <Pill type="radio" name={name} value="YES">I understand</Pill>
        <Pill type="radio" name={name} value="NO">No</Pill>
      </div>
      <div className="clear-both">
        <ErrorText message={error} />
      </div>
    </fieldset>
  );
}
