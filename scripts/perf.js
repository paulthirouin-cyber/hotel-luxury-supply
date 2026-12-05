// HL Supply — build-time performance pass (Phase 2.4).
// - inline every template stylesheet (minified) so no CSS request blocks render
// - preload the two primary self-hosted font files
// - defer every script
// - width/height on every local image (CLS) read from the file headers

const fs = require("fs");
const path = require("path");

const PRELOAD_FONTS = ["/assets/fonts/cormorant-garamond-latin.woff2", "/assets/fonts/hanken-grotesk-latin.woff2"];

function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([{}:;,>])\s*/g, "$1")
    .replace(/;}/g, "}")
    .trim();
}

// Inline CSS is resolved against the page URL, so relative asset urls must become root-absolute.
function absolutizeCssUrls(css) {
  return css.replace(/url\((["']?)(?:\.\.\/)+(assets|css|js)\//g, "url($1/$2/");
}

function inlineStyles(doc, distDir) {
  const links = [...doc.querySelectorAll('link[rel="stylesheet"][href^="/"]')];
  if (!links.length) return;
  const css = links.map((l) => {
    const file = path.join(distDir, l.getAttribute("href"));
    return absolutizeCssUrls(minifyCss(fs.readFileSync(file, "utf8")));
  }).join("");
  const style = doc.createElement("style");
  style.textContent = css;
  links[0].replaceWith(style);
  links.slice(1).forEach((l) => l.remove());
}

function preloadFonts(doc) {
  const head = doc.head;
  const anchor = head.querySelector("style") || head.lastElementChild;
  PRELOAD_FONTS.forEach((href) => {
    const link = doc.createElement("link");
    link.setAttribute("rel", "preload");
    link.setAttribute("as", "font");
    link.setAttribute("type", "font/woff2");
    link.setAttribute("href", href);
    link.setAttribute("crossorigin", "");
    head.insertBefore(link, anchor);
  });
}

function deferScripts(doc) {
  doc.querySelectorAll("script[src]").forEach((s) => s.setAttribute("defer", ""));
}

/* ---------------- image dimensions ---------------- */

function readDims(file) {
  const buf = fs.readFileSync(file);
  if (buf.length < 30) return null;
  // WebP
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
    const chunk = buf.toString("ascii", 12, 16);
    if (chunk === "VP8X") {
      return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
    }
    if (chunk === "VP8L") {
      const b = buf.readUInt32LE(21);
      return { width: 1 + (b & 0x3fff), height: 1 + ((b >> 14) & 0x3fff) };
    }
    if (chunk === "VP8 ") {
      return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
    }
    return null;
  }
  // JPEG
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i < buf.length - 9) {
      if (buf[i] !== 0xff) { i++; continue; }
      const marker = buf[i + 1];
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
      const len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
      }
      i += 2 + len;
    }
    return null;
  }
  // PNG
  if (buf.readUInt32BE(0) === 0x89504e47) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  return null;
}

const dimCache = new Map();
function imageDims(doc, distDir) {
  doc.querySelectorAll("img[src^='/assets/']").forEach((img) => {
    if (img.hasAttribute("width") && img.hasAttribute("height")) return;
    const src = img.getAttribute("src");
    if (!dimCache.has(src)) {
      const file = path.join(distDir, src);
      dimCache.set(src, fs.existsSync(file) ? readDims(file) : null);
    }
    const d = dimCache.get(src);
    if (d && d.width && d.height) {
      img.setAttribute("width", String(d.width));
      img.setAttribute("height", String(d.height));
    }
  });
}

// The largest above-the-fold image must not be lazy-loaded (LCP).
function eagerHero(doc) {
  const hero = doc.querySelector(".hero__img, .page-hero img, .pd__ph img, .bhero__ph img, .journal-hero img");
  if (!hero) return;
  hero.removeAttribute("loading");
  hero.setAttribute("fetchpriority", "high");
  hero.setAttribute("decoding", "async");
}

// Responsive sources: use generated variants (scripts/images.js) when present.
//   /assets/catalog/x.jpg      → src = largest x-<w>.webp present, srcset of every width present (hero, full-bleed)
//   /assets/catalog/x.webp     → srcset of the -480/-720/-1080 variants that exist, plus the master (cards and product heroes)
// Product hero (.pd__ph). The photograph fills the first column of .pd__grid.
// ≤900px the page is one column inside .wrap, so the image is the viewport minus
// the wrap's side padding (clamp(20px, 5vw, 64px)). Above that, the column is
// 1.65fr of (the content box − the grid gap), and the content box stops at 1240px.
// Ask for that rendered width. The hover loupe scales the same file in CSS; inflating
// sizes to feed the loupe makes a phone download the full master (mobile LCP).
const PRODUCT_HERO_SIZES = "(max-width: 900px) calc(100vw - 2 * clamp(20px, 5vw, 64px)), calc((min(100vw, 1240px) - 2 * clamp(20px, 5vw, 64px) - clamp(28px, 4vw, 56px)) * 165 / 265)";

// The slot each lifestyle image renders into (so the browser picks a file near 1:1 and leaves the
// downscale to the pipeline's resampler: browser downscaling of fine textures produces moiré).
function sizesFor(img) {
  if (img.classList.contains("hero__img")) return "100vw";
  if (img.closest(".at-card--small")) return "(max-width: 900px) 100vw, 260px";
  if (img.closest(".at-card")) return "(max-width: 900px) 100vw, 540px";
  if (img.closest(".catalog-cover")) return "170px"; // the miniature catalog cover on /catalog/ (62% of a 264px card)
  return "(max-width: 900px) 100vw, 50vw";
}

function responsiveImages(doc, distDir) {
  doc.querySelectorAll("img[src^='/assets/catalog/']").forEach((img) => {
    const src = img.getAttribute("src");
    const m = src.match(/^\/assets\/catalog\/([a-z0-9-]+)\.(jpg|jpeg|png)$/); // lifestyle photography (JPEG masters with -<w>.webp variants)
    if (m) {
      const variants = [2600, 1600, 1200, 960, 640, 480, 320]
        .map((w) => ({ w, url: "/assets/catalog/" + m[1] + "-" + w + ".webp" }))
        .filter((v) => fs.existsSync(path.join(distDir, v.url)))
        .map((v) => ({ url: v.url, width: (readDims(path.join(distDir, v.url)) || { width: v.w }).width }))
        .filter((v, i, arr) => arr.findIndex((o) => o.width === v.width) === i) // drop duplicates capped at the source size
        .sort((x, y) => x.width - y.width);
      if (variants.length) {
        const big = variants[variants.length - 1];
        img.setAttribute("src", big.url);
        img.setAttribute("srcset", variants.map((v) => v.url + " " + v.width + "w").join(", "));
        img.setAttribute("sizes", sizesFor(img));
        const d = readDims(path.join(distDir, big.url));
        if (d) { img.setAttribute("width", String(d.width)); img.setAttribute("height", String(d.height)); }
      }
      return;
    }
    const p = src.match(/^\/assets\/catalog\/([a-z0-9-]+)\.webp$/);
    if (p && !/-\d+$/.test(p[1])) {
      const small = "/assets/catalog/" + p[1] + "-480.webp";
      if (!fs.existsSync(path.join(distDir, small))) return;
      const d = readDims(path.join(distDir, src));
      const w = d ? d.width : 800;
      // 480 card, 720 detail, 1080 hero (phones at 3× and the desktop column at 2×).
      // The master stays in the srcset so a wide desktop can still take it when the slot needs it.
      const candidates = [480, 720, 1080].map((width) => {
        const url = "/assets/catalog/" + p[1] + "-" + width + ".webp";
        if (!fs.existsSync(path.join(distDir, url))) return null;
        const measured = readDims(path.join(distDir, url));
        return { url, width: measured && measured.width ? measured.width : width };
      }).filter(Boolean);
      if (!candidates.some((v) => v.width === w)) candidates.push({ url: src, width: w });
      candidates.sort((a, b) => a.width - b.width);
      img.setAttribute("srcset", candidates.map((v) => v.url + " " + v.width + "w").join(", "));
      const main = img.closest(".pd__ph");
const journalHero = img.closest(".journal-hero");
      img.setAttribute("sizes", main ? PRODUCT_HERO_SIZES : journalHero ? "(max-width: 900px) 100vw, 820px" : "(max-width: 600px) 90vw, 400px");
    }
  });
}

// Cache busting: /assets/* and /css,/js ship with a one-year immutable cache (see _headers), so a
// replaced image with the same name would stay stale in browsers and at the edge. Every image URL
// carries a short content hash as a query string; a new file is a new URL.
const hashCache = new Map();
function fileHash(file) {
  if (!hashCache.has(file)) hashCache.set(file, fs.existsSync(file) ? require("crypto").createHash("sha1").update(fs.readFileSync(file)).digest("hex").slice(0, 8) : null);
  return hashCache.get(file);
}
function versioned(url, distDir) {
  const clean = url.split("?")[0];
  const h = fileHash(path.join(distDir, clean));
  return h ? clean + "?v=" + h : clean;
}
function versionImages(doc, distDir) {
  doc.querySelectorAll("img[src^='/assets/']").forEach((img) => {
    img.setAttribute("src", versioned(img.getAttribute("src"), distDir));
    const ss = img.getAttribute("srcset");
    if (ss) img.setAttribute("srcset", ss.split(",").map((c) => { const [u, w] = c.trim().split(/\s+/); return versioned(u, distDir) + (w ? " " + w : ""); }).join(", "));
  });
}

function versionScripts(doc, distDir) {
  doc.querySelectorAll("script[src^='/js/']").forEach((s) => s.setAttribute("src", versioned(s.getAttribute("src"), distDir)));
}

function apply(doc, distDir) {
  eagerHero(doc);
  responsiveImages(doc, distDir);
  inlineStyles(doc, distDir);
  preloadFonts(doc);
  deferScripts(doc);
  imageDims(doc, distDir);
  versionImages(doc, distDir);
  versionScripts(doc, distDir);
}

module.exports = { apply, minifyCss, absolutizeCssUrls, readDims, PRELOAD_FONTS, versioned, PRODUCT_HERO_SIZES };
