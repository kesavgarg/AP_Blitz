import { Archivo, Instrument_Sans } from "next/font/google";
import localFont from "next/font/local";

/** Headlines, buttons and big numbers. The wide cut is the closest match to the logo's lettering. */
export const displayFont = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
});

/** Everything you read. */
export const bodyFont = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument",
});

/** Archivo at its widest and heaviest, as one fixed file so canvases can draw it: AP BLITZ and the fluid letters. */
export const wordmarkFont = localFont({
  src: "../fonts/archivo-expanded-black.woff2",
  weight: "900",
  variable: "--font-wordmark",
});
