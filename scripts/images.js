#!/usr/bin/env node
// Image pipeline: generates responsive variants next to the originals in
// assets/catalog/ (committed, so Cloudflare needs no image tooling).
//   <photo>.jpg         → <photo>-2600/-1600/-960.webp              (lifestyle heroes; descriptive SEO filenames)
//   <slug>.webp         → <slug>-480.webp, -720.webp, -1080.webp       (card, detail, product-page hero)
//   <slug>.webp         → <slug>-print.jpg                             (catalog PDF: the full-resolution photo as a baseline JPEG, q92 4:4:4)
// perf.js adds srcset/sizes at build time whenever a variant exists;
// scripts/catalog-pdf.js embeds the -print.jpg files untouched (a PDF takes JPEG, not WebP).
// Run after dropping new photography into assets/catalog/:  npm run images
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const DIR = path.join(__dirname, "..", "assets", "catalog");
const HERO_WIDTHS = [2600, 1600, 1200, 960, 640, 480, 320]; // largest first. Small widths exist so cards and slides load an image near their rendered size: browser downscaling of fine weaves (cap twill) produces moiré. Capped at 2600: the masters carry no real detail above that, and a 2600 file downscaled on a 4K screen reads crisper than a 3400 file at 1:1.
// Mild unsharp mask after every downscale (resampling softens edges; this restores them without halos).
const HERO_SHARPEN = { sigma: 0.9, m1: 0.8, m2: 1.6, x1: 2, y2: 10, y3: 20 };
const CARD_WIDTH = 480;
const DETAIL_WIDTH = 720; // mid size between the card and the hero
const HERO_WIDTH = 1080; // product-page hero: a phone at 3× and the desktop column at 2×, so the browser need not jump from 720 to the 1600 master
const PRINT_QUALITY = 92; // catalog PDF photographs: no resize, no chroma subsampling, so the PDF shows every pixel the photo has
const CREAM = { r: 241, g: 236, b: 230 }; // product-frame beige #F1ECE6 (same as the bake behind every cutout)

const MIN_MARGIN = 0.1; // every product bake keeps 11%; see clearMargin()

async function main() {
  const files = fs.readdirSync(DIR);
  let made = 0, skipped = 0;
  const tight = [];
  const jobs = [];
  for (const f of files) {
    const full = path.join(DIR, f);
    const base = f.replace(/\.(jpg|jpeg|png|webp)$/i, "");
    if (/-\d+\.webp$/.test(f) || /-print\.jpg$/.test(f) || f === "cover.webp") continue; // already a variant / not referenced
    if (/\.(jpg|jpeg|png)$/i.test(f)) { // lifestyle photography: every JPEG master (product cutouts are WebP; -print.jpg was skipped above)
      const hmeta = await sharp(full).metadata();
      let built = false;
      const sw = hmeta.width || 0;
      HERO_WIDTHS.forEach((w, i) => {
        const out = path.join(DIR, `${base}-${w}.webp`);
        const next = HERO_WIDTHS[i + 1];
        // build widths the source can honour (~90%), plus the first width above the source size
        // (capped at the original) so a 1024px photo is never downscaled to 960
        const wanted = sw >= w * 0.9 || (!built && (next === undefined || sw > next));
        if (!wanted) { if (fs.existsSync(out)) fs.unlinkSync(out); skipped++; return; }
        built = true;
        if (fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(full).mtimeMs) { skipped++; return; }
        const sharpen = base === "luxury-hotel-suite-bespoke-guest-amenities"; // only the soft homepage hero; sharpening a weave at reduced size invites moiré
        jobs.push((sharpen ? sharp(full).resize({ width: w, withoutEnlargement: true }).sharpen(HERO_SHARPEN) : sharp(full).resize({ width: w, withoutEnlargement: true })).webp({ quality: 86 }).toFile(out).then(() => { made++; }));
      });
      await Promise.all(jobs.splice(0));
    } else if (/\.webp$/i.test(f)) {
      // print variant for the catalog PDF (alpha, if any, flattened on the product-frame beige)
      const print = path.join(DIR, `${base}-print.jpg`);
      if (!(fs.existsSync(print) && fs.statSync(print).mtimeMs >= fs.statSync(full).mtimeMs)) {
        await sharp(full).flatten({ background: CREAM }).jpeg({ quality: PRINT_QUALITY, chromaSubsampling: "4:4:4", progressive: false, trellisQuantisation: true, overshootDeringing: true, optimiseCoding: true }).toFile(print);
        made++;
      }
      // The catalog PDF crops 4% off each side of a product photo to show the piece larger (PHOTO_ZOOM in
      // scripts/catalog-pdf.js). That is only safe while every bake keeps its 11% margin, so measure it.
      const margin = await clearMargin(full);
      if (margin < MIN_MARGIN) tight.push(`${f} (${(margin * 100).toFixed(1)}%)`);
      const out = path.join(DIR, `${base}-${CARD_WIDTH}.webp`);
      const meta = await sharp(full).metadata();
      const sourceWidth = meta.width || 0;
      // Hero width is independent of the card variant: a fresh -480.webp must not skip it.
      if (await ensureCutout(full, base, HERO_WIDTH, sourceWidth, 90)) made++;
      else skipped++;
      if (sourceWidth <= CARD_WIDTH) { if (fs.existsSync(out)) fs.unlinkSync(out); skipped++; continue; }
      if (fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(full).mtimeMs) { skipped++; continue; }
      await sharp(full).resize({ width: CARD_WIDTH, withoutEnlargement: true }).webp({ quality: 86 }).toFile(out);
      await sharp(full).resize({ width: DETAIL_WIDTH, withoutEnlargement: true }).webp({ quality: 90 }).toFile(path.join(DIR, `${base}-${DETAIL_WIDTH}.webp`));
      made++;
    }
  }
  console.log(`images: ${made} variant(s) generated, ${skipped} up to date`);
  if (tight.length) throw new Error(`product photos fitted closer than ${MIN_MARGIN * 100}% to the edge of their frame (the catalog PDF would crop into them); re-fit with an 11% margin: ${tight.join(", ")}`);
}

// One resized WebP next to the master. Skips (and removes) a width the master cannot fill.
async function ensureCutout(full, base, width, sourceWidth, quality) {
  const out = path.join(DIR, `${base}-${width}.webp`);
  if (sourceWidth <= width) {
    if (fs.existsSync(out)) fs.unlinkSync(out);
    return false;
  }
  if (fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(full).mtimeMs) return false;
  await sharp(full).resize({ width, withoutEnlargement: true }).webp({ quality }).toFile(out);
  return true;
}

// Smallest clear distance between the item and the edge of its frame, as a fraction of the frame (the frame colour is read from the corner).
async function clearMargin(file) {
  const { data, info } = await sharp(file).flatten({ background: CREAM }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 3;
    if (Math.abs(data[i] - data[0]) + Math.abs(data[i + 1] - data[1]) + Math.abs(data[i + 2] - data[2]) > 18) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) return 1;
  return Math.min(x0 / w, 1 - (x1 + 1) / w, y0 / h, 1 - (y1 + 1) / h);
}

main().catch((e) => { console.error(e); process.exit(1); });
