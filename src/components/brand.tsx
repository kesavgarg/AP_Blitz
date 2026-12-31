import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

const SIZES = { xs: 48, sm: 64, md: 104, lg: 180 };

export function BrandMark({
  className,
  size = "sm",
  href = "/",
}: {
  className?: string;
  size?: keyof typeof SIZES;
  href?: string;
}) {
  const dim = SIZES[size];
  return (
    <Link href={href} className={cn("inline-flex shrink-0 items-center", className)} aria-label="AP Blitz home">
      <Image
        src="/logo-ap-blitz.png"
        alt="AP Blitz"
        width={dim}
        height={dim}
        style={{ width: dim, height: dim }}
        className="rounded-full object-contain"
        priority
      />
    </Link>
  );
}
