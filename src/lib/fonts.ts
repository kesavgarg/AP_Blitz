import { Bricolage_Grotesque, Geist, Inter } from "next/font/google";

/** Headlines, buttons and big numbers. */
export const displayFont = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
});

/** Everything you read. */
export const bodyFont = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
});

/** Only the big AP BLITZ wordmark and the letters in the fluid. */
export const wordmarkFont = Inter({
  subsets: ["latin"],
  weight: "800",
  variable: "--font-wordmark",
});
