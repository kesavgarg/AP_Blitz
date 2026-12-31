import Link from "next/link";
import { BrandMark } from "@/components/brand";

export function PublicFooter({
  email,
  phone,
  instagramUrl,
}: {
  email: string;
  phone: string;
  instagramUrl?: string;
}) {
  return (
    <footer className="relative mt-10 border-t border-white/10 bg-black/35 backdrop-blur-md">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-3">
        <div>
          <BrandMark href="/?view=site" />
          <p className="mt-3 max-w-sm text-sm text-muted">
            Student-run AP review. We write, film and edit every video ourselves.
          </p>
        </div>
        <div className="text-sm">
          <p className="mb-3 font-semibold">Join</p>
          <div className="flex flex-col gap-2 text-muted">
            <Link href="/videos" className="hover:text-volt">
              Watch videos
            </Link>
            <Link href="/exams" className="hover:text-volt">
              Exam countdown
            </Link>
            <Link href="/register" className="hover:text-volt">
              Become a Blitzer
            </Link>
            <Link href="/join" className="hover:text-volt">
              Apply to the team
            </Link>
            <Link href="/about" className="hover:text-volt">
              About
            </Link>
            {instagramUrl ? (
              <a href={instagramUrl} className="hover:text-volt" target="_blank" rel="noopener noreferrer">
                Instagram
              </a>
            ) : null}
          </div>
        </div>
        <div className="text-sm">
          <p className="mb-3 font-semibold">Questions?</p>
          <p className="text-muted">
            Email{" "}
            <a className="text-volt" href={`mailto:${email}`}>
              {email}
            </a>
          </p>
          <p className="mt-2 text-muted">
            Text{" "}
            <a className="text-volt" href={`tel:${phone.replace(/[^\d+]/g, "")}`}>
              {phone}
            </a>
          </p>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-muted">
        © {new Date().getFullYear()} AP Blitz
      </div>
    </footer>
  );
}
