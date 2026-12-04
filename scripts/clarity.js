// Microsoft Clarity, injected by build.js only when config/clarity.id holds a project id.
//
// The tag is the manual install snippet (async loader, www.clarity.ms/tag/{id}):
//   https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-setup
// Consent uses consentv2, not the deprecated consent API:
//   https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-consent-api-v2
//   https://learn.microsoft.com/en-us/clarity/setup-and-installation/consent-mode
//   https://learn.microsoft.com/en-us/clarity/setup-and-installation/consent-management
//   https://learn.microsoft.com/en-us/clarity/setup-and-installation/cmp-integration-guide
// Masking (data-clarity-mask; inputs are masked in every mode):
//   https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-masking
// CSP, only if a policy exists: https://*.clarity.ms and https://c.bing.com
//   https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-csp
// Cookies written only after the matching consent: _clck and _clsk (analytics), MUID (ads)
//   https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-cookies
//
// No banner and no consent-management library. ad_Storage is always "denied", so Clarity
// does not share data with Microsoft Ads. analytics_Storage is omitted unless the browser
// sends Global Privacy Control, in which case it is "denied". Clarity's Consent Mode is
// on by default for the EEA, UK, and Switzerland and stays denied there until a grant
// we never send, so those visits stay cookieless. Other regions keep the project default.
// We never send "granted". CLARITY_ON_PREVIEW=1 is the only way the tag runs on
// *.pages.dev or localhost; production hosts are unaffected by that flag.

const fs = require("fs");
const path = require("path");

const ID_RE = /^[a-z0-9]{7,32}$/i;
// location.hostname has no port. ".pages.dev" is 10 characters.
const SKIP_EXPR = 'h==="localhost"||h==="127.0.0.1"||h==="[::1]"||h==="::1"||h==="pages.dev"||h.slice(-10)===".pages.dev"';

let warned = false;

function skipHost(hostname) {
  const h = String(hostname || "").trim().toLowerCase().replace(/\.$/, "");
  return new Function("h", "return (" + SKIP_EXPR + ")")(h);
}

function readProjectId(root) {
  const file = path.join(root, "config", "clarity.id");
  if (!fs.existsSync(file)) return "";
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/).map((s) => s.trim()).filter((s) => s && s.charAt(0) !== "#");
  if (!lines.length) return "";
  const id = lines[0];
  if (!ID_RE.test(id)) {
    if (!warned) {
      warned = true;
      console.warn("clarity: ignoring config/clarity.id (" + JSON.stringify(id) + ") — expected letters and digits only. No Clarity tag was emitted.");
    }
    return "";
  }
  return id;
}

function snippet(projectId, opts) {
  const id = String(projectId || "").trim();
  if (!ID_RE.test(id)) return "";
  const allowPreview = !!(opts && opts.allowPreview);
  const guard = allowPreview ? "" : "if(" + SKIP_EXPR + ")return;";
  // Official loader, then one consentv2 call queued before the async script runs.
  return "<script>(function(c,l,a,r,i,t,y){" +
    "var h=l.location.hostname;" +
    guard +
    "c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};" +
    "t=l.createElement(r);t.async=1;t.src=\"https://www.clarity.ms/tag/\"+i;" +
    "y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);" +
    "var g=c.navigator&&c.navigator.globalPrivacyControl===true;" +
    "c[a](\"consentv2\",g?{ad_Storage:\"denied\",analytics_Storage:\"denied\"}:{ad_Storage:\"denied\"});" +
    "})(window,document,\"clarity\",\"script\"," + JSON.stringify(id) + ");</script>";
}

function tagHTML(root) {
  const id = readProjectId(root);
  if (!id) return "";
  return snippet(id, { allowPreview: process.env.CLARITY_ON_PREVIEW === "1" });
}

module.exports = { ID_RE, SKIP_EXPR, skipHost, readProjectId, snippet, tagHTML };
