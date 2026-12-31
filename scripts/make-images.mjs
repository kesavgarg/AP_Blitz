// Makes the small web copies of the big logo files. Run after changing a logo: node scripts/make-images.mjs
import sharp from "sharp";

const P = "public";
for (const name of ["hug", "world", "psych", "promotional"]) {
  await sharp(`${P}/logo-${name}.png`).resize(960, 720, { fit: "cover" }).webp({ quality: 82 }).toFile(`${P}/logo-${name}.webp`);
}

// App icons. The maskable one keeps the logo inside the circle Android cuts out.
const logo = `${P}/logo-ap-blitz.png`;
await sharp(logo).resize(48, 48).png().toFile(`${P}/icon-48.png`);
await sharp(logo).resize(192, 192).png({ palette: true }).toFile(`${P}/icon-192.png`);
await sharp(logo).resize(512, 512).png({ palette: true }).toFile(`${P}/icon-512.png`);
const flat = { background: "#0b0b0d" };
await sharp(logo).resize(180, 180).flatten(flat).png({ palette: true }).toFile(`${P}/icon-apple.png`);
const inner = await sharp(logo).resize(400, 400).toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: "#0b0b0d" } })
  .composite([{ input: inner }])
  .flatten(flat)
  .png({ palette: true })
  .toFile(`${P}/icon-maskable.png`);
