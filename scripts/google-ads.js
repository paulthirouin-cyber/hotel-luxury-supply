// Google Ads conversion tag, injected by build.js when config/google-ads.id holds an AW- id.
//
// Install (async loader + gtag config), on every page so a landing-page gclid can be read:
//   https://support.google.com/google-ads/answer/7548399
// Consent Mode v2 defaults, before any config or event command:
//   https://developers.google.com/tag-platform/security/guides/consent
// The conversion event is not in this snippet. quote-page.js calls
//   gtag('event', 'conversion', { send_to, transaction_id })
// only after Formspree returns 2xx for a /quote/ submit. transaction_id is a
// random client id for dedupe. No form fields, no enhanced conversions.
// analytics_storage is intentionally unset: there is no GA4 tag on this site.
//
// No banner. ad_storage, ad_user_data, and ad_personalization are denied for the EEA, UK, and
// Switzerland (region-scoped default) and granted elsewhere. Global Privacy Control denies all
// three everywhere. analytics_storage is left unset: this tag is not Google Analytics.
// GOOGLE_ADS_ON_PREVIEW=1 is the only way the tag runs on *.pages.dev or localhost.
//
// The loader is created with async and the official googletagmanager.com URL, rather than a
// static <script src>, so the host guard can run before any request. A static src would also
// be marked defer by scripts/perf.js. CSP, only if a policy exists: googletagmanager.com,
// google.com, googleadservices.com, doubleclick.net.

const fs = require("fs");
const path = require("path");

const ID_RE = /^AW-\d{5,20}$/;
const LABEL_RE = /^[A-Za-z0-9_-]{6,64}$/;
// location.hostname has no port. ".pages.dev" is 10 characters. Same expression as Clarity.
const SKIP_EXPR = 'h==="localhost"||h==="127.0.0.1"||h==="[::1]"||h==="::1"||h==="pages.dev"||h.slice(-10)===".pages.dev"';

// ISO 3166-1 alpha-2. EEA (EU 27 + Iceland, Liechtenstein, Norway), the UK (GB), and Switzerland.
// Google matches these against the visitor's region. UK is GB, not the non-ISO code UK.
const EEA_UK_CH = [
  "AT", "BE", "BG", "CH", "CY", "CZ", "DE", "DK", "EE", "ES", "FI", "FR", "GB", "GR",
  "HR", "HU", "IE", "IS", "IT", "LI", "LT", "LU", "LV", "MT", "NL", "NO", "PL", "PT",
  "RO", "SE", "SI", "SK"
];

let warned = false;
function warn(msg) {
  if (warned) return;
  warned = true;
  console.warn("google-ads: " + msg);
}

function skipHost(hostname) {
  const h = String(hostname || "").trim().toLowerCase().replace(/\.$/, "");
  return new Function("h", "return (" + SKIP_EXPR + ")")(h);
}

function readConfig(root) {
  const file = path.join(root, "config", "google-ads.id");
  if (!fs.existsSync(file)) return { id: "", label: "" };
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/).map((s) => s.trim()).filter((s) => s && s.charAt(0) !== "#");
  if (!lines.length) return { id: "", label: "" };
  const id = lines[0];
  if (!ID_RE.test(id)) {
    warn("ignoring config/google-ads.id (" + JSON.stringify(id) + ") — expected an AW- id. No Google Ads tag was emitted.");
    return { id: "", label: "" };
  }
  const label = lines[1] || "";
  if (!label || !LABEL_RE.test(label)) {
    if (label) warn("ignoring conversion label (" + JSON.stringify(label) + ") — the tag will load, and the conversion event will not fire.");
    else warn("config/google-ads.id has no conversion label — the tag will load, and the conversion event will not fire.");
    return { id: id, label: "" };
  }
  return { id: id, label: label };
}

function snippet(id, label, opts) {
  const aw = String(id || "").trim();
  if (!ID_RE.test(aw)) return "";
  const rawLabel = String(label || "").trim();
  const sendTo = LABEL_RE.test(rawLabel) ? aw + "/" + rawLabel : "";
  const allowPreview = !!(opts && opts.allowPreview);
  const guard = allowPreview ? "" : "if(" + SKIP_EXPR + ")return;";
  const regions = JSON.stringify(EEA_UK_CH);
  // Consent defaults are queued before gtag('config') and before the async loader is inserted.
  // gtag() only pushes onto dataLayer; the library sends them in that order when it loads.
  return "<script>(function(){" +
    "var h=location.hostname;" +
    guard +
    "window.dataLayer=window.dataLayer||[];" +
    "function gtag(){window.dataLayer.push(arguments);}" +
    "window.gtag=gtag;" +
    "var gpc=navigator.globalPrivacyControl===true;" +
    "if(gpc){gtag(\"consent\",\"default\",{ad_storage:\"denied\",ad_user_data:\"denied\",ad_personalization:\"denied\"});}" +
    "else{" +
    "gtag(\"consent\",\"default\",{ad_storage:\"denied\",ad_user_data:\"denied\",ad_personalization:\"denied\",region:" + regions + "});" +
    "gtag(\"consent\",\"default\",{ad_storage:\"granted\",ad_user_data:\"granted\",ad_personalization:\"granted\"});" +
    "}" +
    "var s=document.createElement(\"script\");s.async=true;s.src=\"https://www.googletagmanager.com/gtag/js?id=\"+" + JSON.stringify(aw) + ";" +
    "var n=document.getElementsByTagName(\"script\")[0];" +
    "if(n&&n.parentNode)n.parentNode.insertBefore(s,n);else document.head.appendChild(s);" +
    "gtag(\"js\",new Date());" +
    "gtag(\"config\"," + JSON.stringify(aw) + ");" +
    (sendTo ? "window.HL_GOOGLE_ADS={sendTo:" + JSON.stringify(sendTo) + "};" : "") +
    "})();</script>";
}

function tagHTML(root) {
  const cfg = readConfig(root);
  if (!cfg.id) return "";
  return snippet(cfg.id, cfg.label, { allowPreview: process.env.GOOGLE_ADS_ON_PREVIEW === "1" });
}

module.exports = { ID_RE, LABEL_RE, SKIP_EXPR, EEA_UK_CH, skipHost, readConfig, snippet, tagHTML };
