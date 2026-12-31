// The picture people see when an AP Blitz link is shared. Needs Google Chrome.
// Run after adding a class or changing its color: npx tsx scripts/make-share-images.ts
import { execFile } from "node:child_process";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import sharp from "sharp";
import { SUBJECT_LOGOS, SUBJECTS } from "../src/lib/subjects";

const run = promisify(execFile);
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const file = (name: string) => pathToFileURL(path.resolve(name)).href;

type Card = { slug: string; title: string; line: string; color: string; ink: string; art: string; round: string };
const cards: Card[] = [
  { slug: "ap-blitz", title: "AP BLITZ", line: "Free AP review videos, by students", color: "#0b0b0d", ink: "#ffffff", art: file("public/logo-ap-blitz.png"), round: "0" },
  ...SUBJECTS.map((s) => ({
    slug: s.slug,
    title: s.name,
    line: "Free review videos",
    color: s.color,
    ink: s.ink,
    art: file(`public${SUBJECT_LOGOS[s.slug] ?? "/logo-ap-blitz.png"}`),
    round: SUBJECT_LOGOS[s.slug] ? "44px" : "0",
  })),
];

// The column is 564px wide and these letters are about 0.8 of their height across.
const fit = (title: string) => Math.floor(Math.min(title.length > 22 ? 62 : title.length > 13 ? 72 : 88, 564 / (0.8 * Math.max(...title.split(" ").map((word) => word.length)))));

const page = (c: Card) => `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:W;src:url(${file("src/fonts/archivo-expanded-black.woff2")})}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;overflow:hidden;background:${c.color};color:${c.ink};font-family:W;display:grid;grid-template-columns:minmax(0,1fr) 460px;gap:40px;align-items:center;padding:64px 64px 64px 72px}
h1{font-size:${fit(c.title)}px;line-height:1.02;letter-spacing:-.02em;text-wrap:balance;overflow-wrap:break-word}
p{margin-top:26px;font-size:28px;line-height:1.25}
b{display:block;margin-top:46px;font-size:26px;opacity:.75}
img{width:460px;max-height:460px;object-fit:contain;border-radius:${c.round}}
</style><div><h1>${c.title.replace(/&/g, "&amp;")}</h1><p>${c.line}</p><b>apblitz.com</b></div><img src="${c.art}">`;

async function main() {
  const dir = await mkdtemp(path.join(tmpdir(), "share-"));
  await mkdir("public/share", { recursive: true });
  const queue = [...cards];
  await Promise.all(
    Array.from({ length: 4 }, async (_, n) => {
      for (let card = queue.shift(); card; card = queue.shift()) {
        const html = path.join(dir, `${card.slug}.html`);
        const png = path.join(dir, `${card.slug}.png`);
        await writeFile(html, page(card));
        await run(CHROME, ["--headless=new", "--hide-scrollbars", "--allow-file-access-from-files", `--user-data-dir=${dir}/profile-${n}`, "--window-size=1200,630", "--virtual-time-budget=2000", `--screenshot=${png}`, pathToFileURL(html).href], { timeout: 40_000 });
        await sharp(png).resize(1200, 630, { fit: "cover", position: "top" }).jpeg({ quality: 86, mozjpeg: true }).toFile(`public/share/${card.slug}.jpg`);
      }
    }),
  );
  await rm(dir, { recursive: true, force: true });
  console.log(`${cards.length} share images written`);
}
main();
