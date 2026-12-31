"use client";

import { useEffect } from "react";

/*
 * Bends what is behind a glass surface near its edges, the way thick glass does.
 *
 * The falloff comes from liquid-glass-js by Armagan Amcalar (MIT, (c) 2025),
 * https://github.com/dashersw/liquid-glass-js. That library samples one still picture of the page,
 * so here the same curve drives an SVG displacement map instead, which bends the live page.
 *
 * Only Chromium can use an SVG filter as a backdrop. Everywhere else `.glass` keeps its blur.
 */

const EDGE = 0.15; // edge band falloff per px, from liquid-glass-js
const RIM = 0.8; // thin outer rim falloff per px
const BEND = 58; // strongest shift in px

function displacementMap(w: number, h: number, radius: number) {
  const k = Math.min(1, 520 / Math.max(w, h)); // a smooth map loses nothing at a lower resolution
  const cw = Math.max(2, Math.round(w * k));
  const ch = Math.max(2, Math.round(h * k));
  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const img = ctx.createImageData(cw, ch);
  const r = Math.min(radius, w / 2, h / 2);
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const px = (x + 0.5) / k - w / 2;
      const py = (y + 0.5) / k - h / 2;
      const qx = Math.abs(px) - (w / 2 - r);
      const qy = Math.abs(py) - (h / 2 - r);
      const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
      const inset = Math.max(0, r - outside - Math.min(Math.max(qx, qy), 0));
      let nx = 0;
      let ny = 0;
      if (qx > 0 && qy > 0) {
        nx = (qx / (outside || 1)) * Math.sign(px);
        ny = (qy / (outside || 1)) * Math.sign(py);
      } else if (qx > qy) nx = Math.sign(px);
      else ny = Math.sign(py);
      const amount = Math.min(1, 0.8 * Math.exp(-inset * EDGE) + 0.2 * Math.exp(-inset * RIM));
      const i = (y * cw + x) * 4;
      img.data[i] = 128 - nx * amount * 127;
      img.data[i + 1] = 128 - ny * amount * 127;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL();
}

const SVG = "http://www.w3.org/2000/svg";

/** Upgrades every `.liquid` surface on the page. Mounted once, in the root layout. */
export function LiquidGlass() {
  useEffect(() => {
    const brands = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands;
    if (!brands?.some((b) => b.brand === "Chromium")) return;

    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.style.position = "absolute";
    document.body.append(svg);

    let next = 0;
    const known = new Map<HTMLElement, { filter: SVGFilterElement; size: string }>();

    const shape = (el: HTMLElement) => {
      const entry = known.get(el);
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (!entry || !w || !h || entry.size === `${w}x${h}`) return;
      entry.size = `${w}x${h}`;
      const map = displacementMap(w, h, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0);
      if (!map) return;
      entry.filter.innerHTML =
        `<feImage href="${map}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/>` +
        `<feGaussianBlur in="SourceGraphic" stdDeviation="5" result="soft"/>` +
        `<feDisplacementMap in="soft" in2="map" scale="${BEND * 2}" xChannelSelector="R" yChannelSelector="G"/>`;
      el.style.setProperty("backdrop-filter", `url(#${entry.filter.id}) saturate(1.35)`);
    };

    const resize = new ResizeObserver((entries) => entries.forEach((e) => shape(e.target as HTMLElement)));

    const scan = () => {
      for (const [el, entry] of known) {
        if (el.isConnected) continue;
        resize.unobserve(el);
        entry.filter.remove();
        known.delete(el);
      }
      document.querySelectorAll<HTMLElement>(".liquid").forEach((el) => {
        if (known.has(el)) return;
        const filter = document.createElementNS(SVG, "filter");
        filter.id = `liquid-${next++}`;
        for (const [name, value] of Object.entries({
          x: "0", y: "0", width: "100%", height: "100%", "color-interpolation-filters": "sRGB",
        })) filter.setAttribute(name, value);
        svg.append(filter);
        known.set(el, { filter, size: "" });
        resize.observe(el);
      });
    };

    scan();
    const watch = new MutationObserver(scan);
    watch.observe(document.body, { childList: true, subtree: true });
    return () => {
      watch.disconnect();
      resize.disconnect();
      known.forEach((_, el) => el.style.removeProperty("backdrop-filter"));
      svg.remove();
    };
  }, []);

  return null;
}
