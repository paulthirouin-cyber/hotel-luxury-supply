// The Turndown — posts from content/blog (or a fixture dir), rendered with
// the same Markdown pipeline as the guides. Node only.
//
// A post is published when its publishDate is on or before today in
// America/New_York. Future posts are validated, then omitted from every
// public surface.

const fs = require("fs");
const path = require("path");
const md = require("./markdown");
const content = require("./content");
const perf = require("./perf");
const { JOURNAL } = require("../js/journal");

const ROOT = path.join(__dirname, "..");
const SITE = "https://hotelluxurysupply.com";
const esc = md.esc;

const ALLOWED_KEYS = new Set(["title", "description", "publishDate", "category", "image", "imageAlt", "related", "updated", "slug", "tags", "author", "seoTitle"]);
const AUTHOR = "Hotel Luxury Supply";

// The filter is hidden until this runs. Without it, every card stays visible.
const FILTER_SCRIPT = [
  "(function () {",
  "  var nav = document.querySelector('.jfilters');",
  "  if (nav) nav.removeAttribute('hidden');",
  "  var params = null;",
  "  try { params = new URLSearchParams(window.location.search); } catch (e) { params = null; }",
  "  var q = params ? (params.get('category') || '') : '';",
  "  var buttons = document.querySelectorAll('[data-journal-filter]');",
  "  var known = q === '';",
  "  for (var i = 0; i < buttons.length; i++) {",
  "    if ((buttons[i].getAttribute('data-journal-filter') || '') === q) known = true;",
  "  }",
  "  if (!known) q = '';",
  "  for (var j = 0; j < buttons.length; j++) {",
  "    var on = (buttons[j].getAttribute('data-journal-filter') || '') === q;",
  "    buttons[j].setAttribute('aria-pressed', on ? 'true' : 'false');",
  "    if (!buttons[j].getAttribute('data-journal-key')) {",
  "      buttons[j].setAttribute('data-journal-key', '');",
  "      buttons[j].addEventListener('keydown', function (e) {",
  "        if (e.key !== ' ' && e.key !== 'Spacebar') return;",
  "        e.preventDefault();",
  "        e.currentTarget.click();",
  "      });",
  "    }",
  "  }",
  "  var cards = document.querySelectorAll('[data-journal-card]');",
  "  for (var k = 0; k < cards.length; k++) {",
  "    var show = !q || cards[k].getAttribute('data-category') === q;",
  "    if (show) cards[k].removeAttribute('hidden');",
  "    else cards[k].setAttribute('hidden', '');",
  "  }",
  "})();"
].join("\n");

function assertJournal(j) {
  if (!j || j.slug !== JOURNAL.slug) throw new Error("journal config missing");
  if (!/^\/[a-z0-9-]+\/$/.test(j.slug)) throw new Error("journal slug must look like /journal/");
  if (!j.name || !j.navLabel || !j.subtitle || !j.rssTitle) throw new Error("journal name, subtitle, nav label, and RSS title are required");
  if (!j.title.endsWith(j.brandSuffix)) throw new Error("journal document title must end with the brand suffix");
  if (j.title.length < 44 || j.title.length > 60) throw new Error("journal document title must be 44–60 characters (" + j.title.length + ")");
  if (j.description.length < 120 || j.description.length > 155) throw new Error("journal description must be 120–155 characters (" + j.description.length + ")");
}

function nyToday(now) {
  const d = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(d.getTime())) throw new Error("invalid now");
  const s = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit"
  }).format(d);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error("could not format New York date: " + s);
  return s;
}

function validDate(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function categorySlug(label) {
  return String(label).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function effectiveDate(post) {
  if (post.updated && post.updated > post.publishDate) return post.updated;
  return post.publishDate;
}

// 07:00 America/New_York on a calendar date, with the offset that date uses (EST or EDT).
function nyOffsetMinutes(date) {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York", hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit"
  });
  const parts = {};
  dtf.formatToParts(date).forEach((p) => { if (p.type !== "literal") parts[p.type] = p.value; });
  const asUTC = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return Math.round((asUTC - date.getTime()) / 60000);
}

function publishedAt(isoDate) {
  const guess = new Date(isoDate + "T12:00:00Z");
  const off = nyOffsetMinutes(guess);
  const sign = off < 0 ? "-" : "+";
  const abs = Math.abs(off);
  const hh = String(Math.floor(abs / 60)).padStart(2, "0");
  const mm = String(abs % 60).padStart(2, "0");
  return isoDate + "T07:00:00" + sign + hh + ":" + mm;
}

function nyMinutes(now) {
  const d = now instanceof Date ? now : new Date(now);
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York", hourCycle: "h23", hour: "2-digit", minute: "2-digit"
  });
  const parts = {};
  dtf.formatToParts(d).forEach((p) => { if (p.type !== "literal") parts[p.type] = p.value; });
  return Number(parts.hour) * 60 + Number(parts.minute);
}

// A note dated today is published at 07:00 America/New_York, not at midnight.
function isReleased(publishDate, now) {
  const today = nyToday(now || new Date());
  if (publishDate < today) return true;
  if (publishDate > today) return false;
  return nyMinutes(now || new Date()) >= 7 * 60;
}

// Future notes, for a Cloudflare preview branch only. Refused on main, when
// the branch is unset, and in any other production context.
function previewAllEnabled(env) {
  env = env || process.env;
  if (String(env.BLOG_PREVIEW_ALL || "") !== "1") return false;
  if (env.NODE_ENV === "production") {
    throw new Error("BLOG_PREVIEW_ALL is only allowed when CF_PAGES_BRANCH is set to a preview branch");
  }
  const branch = typeof env.CF_PAGES_BRANCH === "string" ? env.CF_PAGES_BRANCH.trim().toLowerCase() : "";
  if (!branch || branch === "main" || branch === "master" || branch === "production") {
    throw new Error("BLOG_PREVIEW_ALL is only allowed when CF_PAGES_BRANCH is set to a preview branch");
  }
  return true;
}

function documentTitle(title, seoTitle, file) {
  const label = file || "note";
  if (seoTitle) {
    if (seoTitle.length > 60) throw new Error(label + ": seoTitle is over 60 characters (" + seoTitle.length + ")");
    if (!/\| Hotel Luxury Supply$/.test(seoTitle)) throw new Error(label + ": seoTitle must end with | Hotel Luxury Supply");
    return seoTitle;
  }
  const full = title + " | Hotel Luxury Supply";
  if (full.length >= 44 && full.length <= 60) return full;
  throw new Error(label + ": seoTitle is required; the title plus the brand suffix is " + full.length + " characters");
}

function unquote(v) {
  v = String(v == null ? "" : v).trim();
  if (v.length >= 2 && ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'")))) v = v.slice(1, -1);
  return v;
}

function parseBlogFrontMatter(src, file) {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) throw new Error(file + ": missing front matter");
  const meta = {};
  let key = null;
  let list = null;
  const flush = () => { if (key && list) meta[key] = list; list = null; key = null; };
  m[1].split(/\r?\n/).forEach((line) => {
    if (!line.trim()) return;
    const item = line.match(/^\s+-\s+(.*)$/);
    if (item) {
      if (!key) throw new Error(file + ": list item without a field");
      if (!list) list = [];
      list.push(unquote(item[1]));
      return;
    }
    flush();
    const i = line.indexOf(":");
    if (i < 0) throw new Error(file + ": bad front matter line: " + line);
    key = line.slice(0, i).trim();
    const rest = line.slice(i + 1).trim();
    if (!rest) { list = []; return; }
    meta[key] = unquote(rest);
    key = null;
  });
  flush();
  return { meta, body: src.slice(m[0].length) };
}

function asList(v) {
  if (Array.isArray(v)) return v.map((s) => String(s).trim()).filter(Boolean);
  if (v == null || !String(v).trim()) return [];
  return String(v).split(",").map((s) => s.trim()).filter(Boolean);
}

function relatedSlug(entry, file) {
  const s = String(entry).trim();
  const m = s.match(/^(?:https?:\/\/[^/]+)?\/journal\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/) || s.match(/^([a-z0-9]+(?:-[a-z0-9]+)*)$/);
  if (!m) throw new Error(file + ": related entry is not a note slug or /journal/<slug>/ path: " + entry);
  return m[1];
}

function journalSlugFromHref(href) {
  const pathOnly = String(href).replace(/^https?:\/\/[^/]+/i, "").split("#")[0].split("?")[0].toLowerCase();
  const m = pathOnly.match(/^\/journal\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/);
  return m ? m[1] : null;
}

// Unpublished notes stay in the sentence and leave the related list. A link to one is never emitted.
function unwrapUnpublished(html, published, known) {
  return html.replace(/<a href="([^"]+)">([\s\S]*?)<\/a>/g, (full, href, inner) => {
    const slug = journalSlugFromHref(href);
    if (!slug) return full;
    if (known && !known.has(slug)) throw new Error("unknown journal link: " + href);
    if (published.has(slug)) return full;
    return inner;
  });
}

function parseFile(dir, file) {
  const slug = file.replace(/\.md$/, "");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error(file + ": slug must be lowercase words joined by hyphens");
  let src = fs.readFileSync(path.join(dir, file), "utf8");
  if (src.includes("Do not publish this comment")) throw new Error(file + ": remove the draft comment before publishing");
  src = src.replace(/<!--[\s\S]*?-->/g, "");
  if (!src.startsWith("---")) throw new Error(file + ": missing front matter");
  const parsed = parseBlogFrontMatter(src, file);
  const meta = parsed.meta || {};
  Object.keys(meta).forEach((k) => {
    if (!ALLOWED_KEYS.has(k)) throw new Error(file + ": unknown front matter field: " + k);
  });
  if (meta.slug != null && String(meta.slug).trim() !== slug) throw new Error(file + ": slug does not match the filename");
  const title = String(meta.title || "").trim();
  const seoTitle = meta.seoTitle != null ? String(meta.seoTitle).trim() : "";
  const description = String(meta.description || "").trim();
  const publishDate = String(meta.publishDate || "").trim();
  const category = String(meta.category || "").trim();
  const image = String(meta.image || "").trim().replace(/^\//, "");
  const imageAlt = String(meta.imageAlt || "").trim();
  const updated = meta.updated != null && String(meta.updated).trim() ? String(meta.updated).trim() : null;
  const author = meta.author != null ? String(meta.author).trim() : AUTHOR;
  if (author !== AUTHOR) throw new Error(file + ": author must be Hotel Luxury Supply");
  const tags = asList(meta.tags);
  tags.forEach((tag) => { if (tag.length > 60) throw new Error(file + ": tag is too long: " + tag); });
  if (!title) throw new Error(file + ": title is required");
  if (title.includes("|")) throw new Error(file + ": title must not include a brand suffix; the build adds one");
  const metaTitle = documentTitle(title, seoTitle, file);
  if (description.length < 120 || description.length > 155) {
    throw new Error(file + ": description must be 120–155 characters (" + description.length + ")");
  }
  if (!validDate(publishDate)) throw new Error(file + ": publishDate must be a real YYYY-MM-DD date");
  if (updated && !validDate(updated)) throw new Error(file + ": updated must be a real YYYY-MM-DD date");
  if (updated && updated < publishDate) throw new Error(file + ": updated is earlier than publishDate");
  if (!/^[A-Za-z][A-Za-z0-9 &'’.-]{0,48}$/.test(category)) throw new Error(file + ": category must be a short label");
  const catSlug = categorySlug(category);
  if (!catSlug) throw new Error(file + ": category slug is empty");
  if (!/^assets\/catalog\/[a-z0-9]+(?:-[a-z0-9]+){2,}\.(?:webp|jpe?g)$/.test(image) || image.includes("..")) {
    throw new Error(file + ": image must be an existing catalog photograph under assets/catalog/ with a descriptive filename");
  }
  const imageFile = path.join(ROOT, image);
  const assetsRoot = path.join(ROOT, "assets") + path.sep;
  if (!imageFile.startsWith(assetsRoot) || !fs.existsSync(imageFile)) throw new Error(file + ": image does not exist: " + image);
  const dims = perf.readDims(imageFile);
  if (!dims || !dims.width || !dims.height) throw new Error(file + ": could not read image dimensions");
  if (imageAlt.length < 12 || imageAlt.length > 220) throw new Error(file + ": imageAlt must be 12–220 characters (" + imageAlt.length + ")");
  const related = asList(meta.related).map((entry) => relatedSlug(entry, file));
  if (new Set(related).size !== related.length) throw new Error(file + ": related lists a note twice");
  if (related.includes(slug)) throw new Error(file + ": related cannot include itself");
  const h1s = [...parsed.body.matchAll(/^#\s+(.+)\s*$/gm)];
  if (h1s.length > 1) throw new Error(file + ": the body has more than one H1; the template prints the title");
  const words = parsed.body.split(/\s+/).filter(Boolean).length;
  if (words < 40) throw new Error(file + ": the note is too short to publish");

  const datePublished = publishedAt(publishDate);
  const dateModified = updated && updated > publishDate ? publishedAt(updated) : datePublished;
  return {
    slug,
    path: JOURNAL.slug + slug + "/",
    title,
    metaTitle,
    description,
    publishDate,
    datePublished,
    dateModified,
    updated,
    category,
    categorySlug: catSlug,
    image,
    imageAbs: "/" + image,
    imageAlt,
    width: dims.width,
    height: dims.height,
    related,
    tags,
    author,
    src,
    lastmod: updated && updated > publishDate ? updated : publishDate
  };
}

function loadPosts(options) {
  options = options || {};
  assertJournal(JOURNAL);
  const dir = options.dir || path.join(ROOT, "content", "blog");
  const now = options.now || new Date();
  if (!fs.existsSync(dir)) return [];
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".md") && !f.startsWith("_") && !/^readme\.md$/i.test(f));
  const all = files.map((f) => parseFile(dir, f));
  const slugs = new Set(all.map((p) => p.slug));
  const labels = new Map();
  all.forEach((p) => {
    p.related.forEach((s) => {
      if (!slugs.has(s)) throw new Error(p.slug + ": related slug not found: " + s);
    });
    const prev = labels.get(p.categorySlug);
    if (prev && prev !== p.category) throw new Error("category labels share a slug: " + prev + " / " + p.category);
    labels.set(p.categorySlug, p.category);
  });
  const released = options.previewAll ? all : all.filter((p) => isReleased(p.publishDate, now));
  return released.sort((a, b) => {
    if (a.publishDate !== b.publishDate) return a.publishDate < b.publishDate ? 1 : -1;
    return a.slug.localeCompare(b.slug);
  });
}

// Same category first (newest first), then any other published note.
// Slugs named in `related` lead their group. Unpublished notes are absent
// because `published` is already the released set.
function selectRelated(post, published) {
  const others = published.filter((p) => p.slug !== post.slug);
  const explicit = new Set(post.related || []);
  const rank = (a, b) => {
    const ae = explicit.has(a.slug) ? 0 : 1;
    const be = explicit.has(b.slug) ? 0 : 1;
    if (ae !== be) return ae - be;
    if (a.publishDate !== b.publishDate) return a.publishDate < b.publishDate ? 1 : -1;
    return a.slug.localeCompare(b.slug);
  };
  const same = others.filter((p) => p.categorySlug === post.categorySlug).sort(rank);
  const rest = others.filter((p) => p.categorySlug !== post.categorySlug).sort(rank);
  return same.concat(rest).slice(0, 3);
}

function cardHTML(post, hub) {
  const href = esc(post.path);
  const attrs = hub ? ' data-journal-card data-category="' + esc(post.categorySlug) + '"' : "";
  return '<article class="jcard"' + attrs + ">" +
    '<a class="jcard__media" href="' + href + '">' +
    '<div class="ph pcard__media ph--flat">' +
    '<img class="ph__img" src="' + esc(post.imageAbs) + '" alt="' + esc(post.imageAlt) + '" width="' + post.width + '" height="' + post.height + '" loading="lazy" decoding="async">' +
    "</div></a>" +
    '<div class="jcard__body">' +
    '<p class="jcard__cat"><a href="' + esc(JOURNAL.slug + "?category=" + post.categorySlug) + '">' + esc(post.category) + "</a></p>" +
    "<h3><a href=\"" + href + "\">" + esc(post.title) + "</a></h3>" +
    '<p class="jcard__date"><time datetime="' + esc(post.publishDate) + '">' + esc(content.fmtDate(post.publishDate)) + "</time></p>" +
    '<p class="jcard__desc">' + esc(post.description) + "</p>" +
    "</div></article>";
}

function filterHTML(posts) {
  const labels = new Map();
  posts.forEach((p) => { if (!labels.has(p.categorySlug)) labels.set(p.categorySlug, p.category); });
  const cats = [...labels.entries()].sort((a, b) => a[1].localeCompare(b[1], "en"));
  if (!cats.length) return "";
  const btn = (slug, label, pressed) =>
    '<a class="jfilter" role="button" href="' + esc(slug ? JOURNAL.slug + "?category=" + slug : JOURNAL.slug) + '"' +
    ' data-journal-filter="' + esc(slug) + '" aria-pressed="' + (pressed ? "true" : "false") + '" aria-controls="journalGrid">' +
    esc(label) + "</a>";
  return '<nav class="jfilters" aria-label="Categories" hidden>' +
    btn("", "All", true) +
    cats.map(([slug, label]) => btn(slug, label, false)).join("") +
    "</nav>";
}

function renderHub(posts) {
  const crumbs = content.crumbs([
    { name: "Home", href: "/" },
    { name: JOURNAL.name }
  ]);
  const intro = '<header class="page-intro">' +
    '<span class="eyebrow">Hotel Luxury Supply / ' + esc(JOURNAL.name) + "</span>" +
    "<h1>" + esc(JOURNAL.name) + "</h1>" +
    '<p class="page-intro__lede">' + esc(JOURNAL.subtitle) + "</p>" +
    "</header>";
  const head = '<div class="section-head"><span class="eyebrow">Latest</span><h2>Notes from the studio</h2></div>';
  if (!posts.length) {
    return crumbs + intro + head +
      '<p class="page-note">Notes are added as they are published. The pieces they refer to are in the <a href="/products/">catalog</a>.</p>';
  }
  return crumbs + intro + filterHTML(posts) + head +
    '<div class="pgrid" id="journalGrid">' + posts.map((p) => cardHTML(p, true)).join("") + "</div>";
}

function renderPost(post, ctx) {
  ctx = ctx || {};
  const r = md.render(post.src, {
    resolver: ctx.resolver,
    terms: ctx.terms || [],
    glossaryHref: "/glossary/",
    maxAutoLinks: 12
  });
  let body = r.html.replace(/^<h1>[\s\S]*?<\/h1>\n?/, "");
  if (/<h1[\s>]/.test(body)) throw new Error(post.slug + ": body has an extra H1");
  const published = new Set((ctx.published || []).map((p) => p.slug));
  const known = ctx.known ? new Set(ctx.known.map((p) => p.slug)) : null;
  body = unwrapUnpublished(body, published, known);
  const related = selectRelated(post, ctx.published || []);
  const updated = post.updated && post.updated !== post.publishDate
    ? '<span>Updated <time datetime="' + esc(post.updated) + '">' + esc(content.fmtDate(post.updated)) + "</time></span>"
    : "";
  const relatedHTML = related.length
    ? '<section class="journal-related" aria-labelledby="journalRelated">' +
      '<div class="section-head"><span class="eyebrow">' + esc(JOURNAL.name) + '</span><h2 id="journalRelated">Related notes</h2></div>' +
      '<div class="pgrid">' + related.map((p) => cardHTML(p, false)).join("") + "</div></section>"
    : "";
  return content.crumbs([
    { name: "Home", href: "/" },
    { name: JOURNAL.name, href: JOURNAL.slug },
    { name: post.title }
  ]) +
    "<article class=\"journal-article\">" +
    '<header class="page-intro">' +
    '<span class="eyebrow">' + esc(post.category) + "</span>" +
    "<h1>" + esc(post.title) + "</h1>" +
    '<p class="guide-meta"><span>Published <time datetime="' + esc(post.publishDate) + '">' + esc(content.fmtDate(post.publishDate)) + "</time></span>" +
    updated +
    "<span>" + content.readingTime(r.words) + " min read</span><span>By Hotel Luxury Supply</span></p>" +
    "</header>" +
    '<figure class="journal-hero"><img src="' + esc(post.imageAbs) + '" alt="' + esc(post.imageAlt) + '" width="' + post.width + '" height="' + post.height + '" decoding="async"></figure>' +
    '<div class="guide-body">' + body + "</div></article>" +
    relatedHTML;
}

function xml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function rfc822(post) {
  const stamp = post.datePublished || publishedAt(post.publishDate);
  return new Date(stamp).toUTCString();
}

function rssXml(posts, journal) {
  journal = journal || JOURNAL;
  const items = posts.map((p) => {
    const link = SITE + p.path;
    return [
      "    <item>",
      "      <title>" + xml(p.title) + "</title>",
      "      <link>" + xml(link) + "</link>",
      "      <guid isPermaLink=\"true\">" + xml(link) + "</guid>",
      "      <pubDate>" + rfc822(p) + "</pubDate>",
      "      <category>" + xml(p.category) + "</category>",
      "      <description>" + xml(p.description) + "</description>",
      "    </item>"
    ].join("\n");
  }).join("\n");
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0">',
    "  <channel>",
    "    <title>" + xml(journal.rssTitle) + "</title>",
    "    <link>" + xml(SITE + journal.slug) + "</link>",
    "    <description>" + xml(journal.subtitle) + "</description>",
    "    <language>en-us</language>",
    items,
    "  </channel>",
    "</rss>",
    ""
  ].join("\n");
}

function indexJson(posts) {
  const rows = posts.map((p) => ({
    url: SITE + p.path,
    slug: p.slug,
    title: p.title,
    publishDate: p.publishDate,
    updated: p.updated,
    category: p.category
  }));
  return JSON.stringify(rows, null, 2) + "\n";
}

module.exports = {
  JOURNAL, FILTER_SCRIPT, SITE, AUTHOR, nyToday, effectiveDate, isReleased, publishedAt,
  previewAllEnabled, documentTitle, loadPosts, selectRelated, unwrapUnpublished,
  renderHub, renderPost, rssXml, indexJson, categorySlug
};
