import type { Metadata, Viewport } from "next";
import "./globals.css";
import { HapticRoot } from "@/components/haptic-root";
import { PwaRegister } from "@/components/pwa-register";
import { InteractiveStars } from "@/components/interactive-stars";
import { LiquidGlass } from "@/components/fx/liquid-glass";
import { SiteMotion } from "@/components/fx/site-motion";
import { SITE_URL } from "@/lib/site";
import { bodyFont, displayFont, wordmarkFont } from "@/lib/fonts";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "AP Blitz — your AP classes, explained by students",
    template: "%s · AP Blitz",
  },
  description:
    "AP Blitz makes free AP review videos and resources so students can understand hard concepts and prepare for exams.",
  applicationName: "AP Blitz",
  icons: {
    icon: [
      { url: "/icon-48.png", type: "image/png", sizes: "48x48" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
    ],
    apple: [{ url: "/icon-apple.png", sizes: "180x180" }],
  },
  openGraph: {
    type: "website",
    siteName: "AP Blitz",
    title: "AP Blitz",
    description: "Your AP classes. Explained by students, for students.",
    images: [{ url: "/share/ap-blitz.jpg", width: 1200, height: 630, alt: "AP Blitz" }],
  },
  twitter: { card: "summary_large_image" },
  appleWebApp: {
    capable: true,
    title: "AP Blitz",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b0b0d",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${bodyFont.variable} ${displayFont.variable} ${wordmarkFont.variable} h-full antialiased`}>
      <body className="min-h-full bg-ink font-sans text-paper">
        <HapticRoot />
        <PwaRegister />
        {children}
        <InteractiveStars />
        <LiquidGlass />
        <SiteMotion />
      </body>
    </html>
  );
}
