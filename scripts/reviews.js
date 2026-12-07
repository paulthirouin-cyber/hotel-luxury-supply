// Hotel Luxury Supply — customer reviews on product pages (build time only).
//
// Reviews live in data/reviews.json (see data/reviews.README.md). The build
// reads and validates that file, then, only for a product that has at least
// one review:
//   - inserts a visible "Client reviews" section before "More from <category>"
//   - adds `review` and `aggregateRating` to that page's existing Product JSON-LD
// A product with no reviews gets nothing: no HTML, no CSS, no JSON-LD change,
// so its page is byte-identical to a build without this module.
//
// Nothing here runs in the browser, and the data file is not copied into dist/.

const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const DEFAULT_FILE = path.join(ROOT, "data", "reviews.json");
const FIELDS = ["product", "credit", "date", "text", "rating"];
const BEST_RATING = 5;
const WORST_RATING = 1;
const CREDIT_MAX = 99; // Google: a reviewer's name must be shorter than 100 characters.

function reviewsFile() {
  return process.env.HL_REVIEWS_FILE ? path.resolve(ROOT, process.env.HL_REVIEWS_FILE) : DEFAULT_FILE;
}

function isIsoDate(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

function nonEmptyString(v) {
  return typeof v === "string" && v.trim().length > 0;
}

/**
 * Validate parsed review data.
 * products: array of product records that have a built page ({ slug }).
 * parked:   Set of slugs that exist in the catalog but are parked (no page).
 * Returns an array of human-readable error strings (empty = valid).
 */
function validate(data, products, parked) {
  const errors = [];
  const known = new Set(products.map((p) => p.slug));
  const parkedSet = parked || new Set();
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return ['root must be an object like { "reviews": [ ... ] }'];
  }
  Object.keys(data).forEach((k) => {
    if (k !== "reviews") errors.push('unknown top-level key "' + k + '" (only "reviews" is allowed)');
  });
  if (!Array.isArray(data.reviews)) {
    errors.push('"reviews" must be an array');
    return errors;
  }
  data.reviews.forEach((r, i) => {
    const at = "reviews[" + i + "]";
    if (!r || typeof r !== "object" || Array.isArray(r)) {
      errors.push(at + " must be an object with " + FIELDS.join(", "));
      return;
    }
    FIELDS.forEach((f) => {
      if (!(f in r)) errors.push(at + ' is missing "' + f + '"');
    });
    Object.keys(r).forEach((k) => {
      if (!FIELDS.includes(k)) errors.push(at + ' has unknown field "' + k + '" (allowed: ' + FIELDS.join(", ") + ")");
    });
    if ("product" in r) {
      if (!nonEmptyString(r.product)) errors.push(at + ' "product" must be a product slug, e.g. "atelier-woven-tote"');
      else if (parkedSet.has(r.product)) errors.push(at + ' product "' + r.product + '" is parked (its category is "coming soon", so it has no product page)');
      else if (!known.has(r.product)) errors.push(at + ' unknown product "' + r.product + '" (use the slug from the product URL /products/<category>/<slug>/)');
    }
    if ("credit" in r) {
      if (!nonEmptyString(r.credit)) errors.push(at + ' "credit" must be a non-empty reviewer credit, e.g. "Director of Rooms, luxury resort, Hawaii"');
      else if (r.credit.trim().length > CREDIT_MAX) errors.push(at + ' "credit" is ' + r.credit.trim().length + " characters; Google requires a reviewer name shorter than 100");
    }
    if ("date" in r && !isIsoDate(r.date)) errors.push(at + ' "date" must be a real calendar date as YYYY-MM-DD (got ' + JSON.stringify(r.date) + ")");
    if ("text" in r && !nonEmptyString(r.text)) errors.push(at + ' "text" must be the non-empty review text');
    if ("rating" in r && !(Number.isInteger(r.rating) && r.rating >= WORST_RATING && r.rating <= BEST_RATING)) {
      errors.push(at + ' "rating" must be a whole number from 1 to 5 (got ' + JSON.stringify(r.rating) + ")");
    }
  });
  return errors;
}

/** Load, parse and validate the reviews file. Throws one error listing every problem. */
function load(products, parked, file) {
  const f = file || reviewsFile();
  const label = path.relative(ROOT, f) || f;
  let data;
  try {
    data = JSON.parse(fs.readFileSync(f, "utf8"));
  } catch (e) {
    throw new Error("Reviews file " + label + " could not be read as JSON: " + e.message);
  }
  const errors = validate(data, products, parked);
  if (errors.length) {
    throw new Error("Reviews file " + label + " is invalid:\n  - " + errors.join("\n  - "));
  }
  const byProduct = new Map();
  data.reviews.forEach((r, i) => {
    const entry = { product: r.product, credit: r.credit.trim(), date: r.date, text: r.text.trim(), rating: r.rating, order: i };
    if (!byProduct.has(entry.product)) byProduct.set(entry.product, []);
    byProduct.get(entry.product).push(entry);
  });
  // Newest first; file order breaks ties.
  byProduct.forEach((list) => list.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.order - b.order)));
  return { file: f, count: data.reviews.length, byProduct };
}

function round1(n) {
  return Math.round(n * 10) / 10;
}

/** Aggregate shown on the page and in JSON-LD. ratingValue is the mean, rounded to one decimal. */
function aggregate(list) {
  const sum = list.reduce((a, r) => a + r.rating, 0);
  return { ratingValue: round1(sum / list.length), count: list.length };
}

function formatRating(n) {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function formatDate(iso) {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

const CSS = [
  "/* Client reviews on product pages (scripts/reviews.js). Only emitted on a product page that has reviews. */",
  ".pd__reviews{max-width:68ch;margin-top:clamp(40px,5vw,64px);padding-top:clamp(28px,3.5vw,40px);border-top:1px solid rgba(228,217,194,.8);overflow-wrap:break-word}",
  ".pd__reviews .eyebrow{display:block;margin-bottom:14px}",
  ".pd__reviews h2{font-family:var(--serif,\"Cormorant Garamond\",serif);font-weight:500;font-size:clamp(25.9px,2.8vw,34.6px);line-height:1.15;color:var(--navy,#11224B);margin:0 0 10px}",
  ".pd__reviews-summary{font-family:var(--sans,\"Hanken Grotesk\",sans-serif);font-weight:300;font-size:15px;line-height:1.6;color:var(--navy-soft,#2A3A66);margin:0 0 clamp(24px,3vw,36px)}",
  ".pd__reviews-avg{font-family:var(--serif,\"Cormorant Garamond\",serif);font-weight:500;font-size:1.35em;color:var(--navy,#11224B)}",
  ".pd__reviews-list{list-style:none;margin:0;padding:0}",
  ".pd__review{padding:clamp(20px,2.5vw,28px) 0;border-top:1px solid var(--hairline,rgba(17,34,75,.16))}",
  ".pd__review-rating{font-family:var(--sans,\"Hanken Grotesk\",sans-serif);font-size:11.5px;letter-spacing:.24em;text-transform:uppercase;color:var(--chrome-text,#56617A);margin:0 0 12px}",
  ".pd__review-text{margin:0}",
  ".pd__review-text p{font-family:var(--serif,\"Cormorant Garamond\",serif);font-weight:500;font-size:clamp(20.5px,2.2vw,25.9px);line-height:1.45;color:var(--navy,#11224B);margin:0 0 12px}",
  ".pd__review-credit{font-family:var(--sans,\"Hanken Grotesk\",sans-serif);font-weight:400;font-size:13.5px;line-height:1.6;color:var(--navy-soft,#2A3A66);margin:0}",
  ".pd__review-by,.pd__review-credit time{white-space:nowrap}",
  "@media (max-width:600px){.pd__review-by,.pd__review-credit time{white-space:normal}.pd__review-sep{display:none}.pd__review-credit time{display:block;margin-top:2px}}",
  "@media (max-width:430px){.pd__reviews h2{font-size:26px}}"
].join("");

function paragraphs(text) {
  return text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).map((p) => "<p>" + esc(p).replace(/\n/g, "<br>") + "</p>").join("");
}

/** Visible reviews section. Returns "" when the product has no reviews. */
function sectionHTML(list) {
  if (!list || !list.length) return "";
  const agg = aggregate(list);
  const n = agg.count;
  const items = list.map((r) =>
    '<li class="pd__review">' +
    '<p class="pd__review-rating">Rated ' + r.rating + " out of " + BEST_RATING + "</p>" +
    '<blockquote class="pd__review-text">' + paragraphs(r.text) + "</blockquote>" +
    '<p class="pd__review-credit"><span class="pd__review-by">' + esc(r.credit) + '</span><span class="pd__review-sep" aria-hidden="true"> · </span><time datetime="' + r.date + '">' + esc(formatDate(r.date)) + "</time></p>" +
    "</li>"
  ).join("");
  return '<section class="pd__reviews" aria-labelledby="pdReviewsTitle">' +
    '<span class="eyebrow">Client reviews</span>' +
    '<h2 id="pdReviewsTitle">Reviews from our clients</h2>' +
    '<p class="pd__reviews-summary"><span class="pd__reviews-avg">' + formatRating(agg.ratingValue) + "</span> out of " + BEST_RATING +
    " · " + n + (n === 1 ? " review" : " reviews") + "</p>" +
    '<ol class="pd__reviews-list">' + items + "</ol>" +
    "</section>";
}

/**
 * Add review + aggregateRating to the Product node of a page's JSON-LD graph.
 * Mutates and returns ld. No-op (returns ld untouched) when there are no reviews
 * or the graph has no Product node.
 */
function applyToLd(ld, list) {
  if (!list || !list.length || !ld || !Array.isArray(ld["@graph"])) return ld;
  const product = ld["@graph"].find((n) => n && n["@type"] === "Product");
  if (!product) return ld;
  const agg = aggregate(list);
  product.review = list.map((r) => ({
    "@type": "Review",
    author: { "@type": "Organization", name: r.credit },
    datePublished: r.date,
    reviewBody: r.text,
    reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: BEST_RATING, worstRating: WORST_RATING }
  }));
  product.aggregateRating = {
    "@type": "AggregateRating",
    ratingValue: agg.ratingValue,
    bestRating: BEST_RATING,
    worstRating: WORST_RATING,
    reviewCount: agg.count,
    ratingCount: agg.count
  };
  return ld;
}

/** Insert the visible section and its CSS into a rendered product page. No-op without reviews. */
function applyToPage(doc, list) {
  if (!list || !list.length) return false;
  const mount = doc.getElementById("productDetail");
  if (!mount) return false;
  const related = mount.querySelector(".pd__related");
  if (related) related.insertAdjacentHTML("beforebegin", sectionHTML(list));
  else mount.insertAdjacentHTML("beforeend", sectionHTML(list));
  if (!doc.getElementById("pd-reviews-css")) {
    const style = doc.createElement("style");
    style.id = "pd-reviews-css";
    style.textContent = CSS;
    doc.head.appendChild(style);
  }
  return true;
}

module.exports = { DEFAULT_FILE, reviewsFile, validate, load, aggregate, formatRating, formatDate, sectionHTML, applyToLd, applyToPage, CSS };
