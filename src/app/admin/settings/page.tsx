import { requireFounder } from "@/lib/auth";
import { getOrgSettings } from "@/lib/settings";
import { prisma } from "@/lib/prisma";
import { saveOrgSettings, testEmailSettings, addShowcaseClip, deleteShowcaseClip } from "@/actions/admin";
import { saveRecordingDoc, uploadGuidePdf, uploadGuideVideo } from "@/actions/guides";
import { getTeamLinks } from "@/lib/team-links";
import { SubmitButton } from "@/components/ui/submit-button";

export const metadata = { title: "Settings" };

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ note?: string }> }) {
  await requireFounder();
  const { note } = await searchParams;
  const links = await getTeamLinks();
  const s = await getOrgSettings();
  const clips = await prisma.showcaseClip.findMany({ orderBy: { sortOrder: "asc" } });
  const emailReady = Boolean(s.smtpHost && s.smtpUser && s.smtpPass);
  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-4xl md:text-6xl">Settings</h1>

      <section id="team-links" className="mt-6 scroll-mt-6 space-y-6 rounded-3xl border border-white/10 bg-navy p-5 md:p-7">
        <div>
          <h2 className="font-display text-2xl">Team docs</h2>
          <p className="mt-1 text-sm text-paper/60">Shown in the welcome slideshow, on How to record, and in the sidebar.</p>
        </div>
        {note ? (
          <p role="status" className="rounded-2xl bg-volt/15 px-4 py-3 text-sm">
            {note}
          </p>
        ) : null}
        <form action={saveRecordingDoc} className="space-y-3">
          <Field name="url" label="Recording doc link (Google Docs share link)" defaultValue={links.recordingDoc} />
          <SubmitButton className="velour" pendingLabel="Saving…">
            Save the link
          </SubmitButton>
        </form>
        <form action={uploadGuidePdf} className="space-y-3 border-t border-white/10 pt-6">
          <label className="block text-sm">
            New member guide PDF, up to 4 MB
            <input name="pdf" type="file" accept="application/pdf,.pdf" required className="mt-2 block w-full text-sm" />
          </label>
          <div className="flex flex-wrap items-center gap-4">
            <SubmitButton className="velour" pendingLabel="Uploading…">
              {links.guidePdf ? "Replace the PDF" : "Upload the PDF"}
            </SubmitButton>
            <a href="/api/guide-pdf" target="_blank" rel="noopener noreferrer" className="text-sm text-volt underline underline-offset-4">
              {links.guidePdf ? "Open the current one" : "See what shows until you upload it"}
            </a>
          </div>
        </form>
        <a href="/welcome?again=1" className="inline-block border-t border-white/10 pt-6 text-sm text-volt underline underline-offset-4">
          Preview the welcome slideshow
        </a>
      </section>
      <form action={saveOrgSettings} className="mt-6 space-y-3 rounded-3xl border border-white/10 bg-navy p-5">
        <Field name="orgName" label="Org name" defaultValue={s.orgName} />
        <Field name="brandTagline" label="Tagline" defaultValue={s.brandTagline} />
        <Field name="founderName" label="Founder name" defaultValue={s.founderName} />
        <Field name="founderTitle" label="Founder title" defaultValue={s.founderTitle} />
        <label className="block text-sm">
          Founder bio
          <textarea name="founderBio" defaultValue={s.founderBio} className="mt-1 w-full rounded-xl bg-ink px-3 py-2" />
        </label>
        <Field name="contactEmail" label="Contact email" defaultValue={s.contactEmail} />
        <Field name="contactPhone" label="Contact phone" defaultValue={s.contactPhone} />
        <Field name="founderVideoUrl" label="Founder video URL (YouTube, Vimeo, or mp4)" defaultValue={s.founderVideoUrl} />
        <label className="block text-sm">
          Video type
          <select name="founderVideoType" defaultValue={s.founderVideoType} className="mt-1 w-full rounded-xl bg-ink px-3 py-2">
            <option value="youtube">YouTube</option>
            <option value="vimeo">Vimeo / iframe</option>
            <option value="file">Direct file</option>
          </select>
        </label>
        <Field name="defaultMeetingLink" label="Default meeting link" defaultValue={s.defaultMeetingLink} />
        <Field name="instagramUrl" label="Instagram profile URL (https://www.instagram.com/...)" defaultValue={s.instagramUrl} />

        <h2 className="pt-4 font-display text-2xl">Email delivery</h2>
        <p className="text-sm text-paper/60">
          Applications, acceptances, and rejections email the student&apos;s personal address.
          For Gmail: smtp.gmail.com, port 587, your Gmail, and a Google{" "}
          <strong>App Password</strong> (not your normal password).
        </p>
        <p className={`text-sm ${emailReady ? "text-emerald-400" : "text-coral"}`}>
          {emailReady
            ? "SMTP is saved. Outgoing mail should reach inboxes."
            : "SMTP is not set yet — accept/reject still works, but emails will not leave the server until you save this."}
        </p>
        <Field name="smtpHost" label="SMTP host" defaultValue={s.smtpHost || "smtp.gmail.com"} />
        <Field name="smtpPort" label="SMTP port" defaultValue={s.smtpPort || "587"} />
        <Field name="smtpUser" label="SMTP username / Gmail" defaultValue={s.smtpUser} />
        <label className="block text-sm">
          SMTP password / Gmail app password
          <input
            name="smtpPass"
            type="password"
            placeholder={s.smtpPass ? "Saved — leave blank to keep" : "App password"}
            className="mt-1 w-full rounded-xl bg-ink px-3 py-2"
          />
        </label>
        <button className="velour">Save settings</button>
      </form>

      <section className="mt-4 rounded-3xl border border-white/10 bg-navy p-5">
      <form action={addShowcaseClip} className="space-y-3">
        <h2 className="font-display text-2xl">Homepage examples</h2>
        <p className="text-sm text-paper/60">
          Paste Instagram reel links (or YouTube shorts) so visitors can see what AP Blitz actually posts.
        </p>
        <Field name="title" label="Title" defaultValue="" />
        <Field name="url" label="Instagram reel / YouTube URL" defaultValue="" />
        <SubmitButton className="rounded-full border border-white/20 px-4 py-2 text-sm">Add example</SubmitButton>
      </form>
        <div className="space-y-2 pt-2">
          {clips.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-3 rounded-xl bg-ink px-3 py-2 text-sm">
              <span className="truncate">
                {c.title} · {c.url}
              </span>
              <form action={deleteShowcaseClip}>
                <input type="hidden" name="id" value={c.id} />
                <SubmitButton className="text-xs text-coral">Remove</SubmitButton>
              </form>
            </div>
          ))}
        </div>
      </section>

      <form action={uploadGuideVideo} className="mt-4 space-y-3 rounded-3xl border border-white/10 bg-navy p-5">
        <h2 className="font-display text-2xl">How to record</h2>
        <p className="text-sm text-paper/60">
          For educational video takers. Upload an MP4, MOV, or WEBM from your computer. This is not posted to Instagram.
        </p>
        <input type="hidden" name="which" value="record" />
        <input name="video" type="file" accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm" required className="w-full text-sm" />
        <p className="text-sm text-paper/60">
          {s.howToRecordFileId ? "A video is already on the How to record page. Uploading replaces it." : "Nothing uploaded yet. The page is ready and will play this once you upload it."}
        </p>
        <button className="velour">Upload how to record</button>
      </form>

      <form action={uploadGuideVideo} className="mt-4 space-y-3 rounded-3xl border border-white/10 bg-navy p-5">
        <h2 className="font-display text-2xl">How to record and edit</h2>
        <p className="text-sm text-paper/60">
          For promotional video takers. Upload the video where you explain how to record and how to edit. From your computer, not an Instagram link.
        </p>
        <input type="hidden" name="which" value="promo" />
        <input name="video" type="file" accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm" required className="w-full text-sm" />
        <p className="text-sm text-paper/60">
          {s.promoGuideFileId ? "A video is already on the How to record and edit page. Uploading replaces it." : "Nothing uploaded yet. The page is ready and will play this once you upload it."}
        </p>
        <button className="velour">Upload how to record and edit</button>
      </form>

      <form action={testEmailSettings} className="mt-4 space-y-3 rounded-3xl border border-white/10 bg-navy p-5">
        <h2 className="font-display text-xl">Send a test email</h2>
        <input
          name="testTo"
          type="email"
          defaultValue={s.contactEmail}
          className="w-full rounded-xl bg-ink px-3 py-2"
        />
        <button className="rounded-full border border-white/20 px-4 py-2 text-sm">Send test</button>
      </form>
    </div>
  );
}

function Field({ name, label, defaultValue }: { name: string; label: string; defaultValue: string }) {
  return (
    <label className="block text-sm">
      {label}
      <input name={name} defaultValue={defaultValue} className="mt-1 w-full rounded-xl bg-ink px-3 py-2" />
    </label>
  );
}
