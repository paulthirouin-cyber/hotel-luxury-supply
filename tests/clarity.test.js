// Clarity ships only when config/clarity.id holds a project id. This suite checks
// the committed id (znm3p9l74k) in dist, the snippet, an empty file, and a
// second build with a dummy id.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { JSDOM } = require("jsdom");
const clarity = require("../scripts/clarity");
const { ROOT, harness } = require("./helpers");

const t = harness("CLARITY SUITE");
const DIST = path.join(ROOT, "dist");
const ID_FILE = path.join(ROOT, "config", "clarity.id");
const DUMMY = "abcd123456";
const PROJECT = "znm3p9l74k";

function walk(dir, acc) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, acc);
    else acc.push(p);
  }
  return acc;
}

function textFiles(dir) {
  return walk(dir, []).filter((p) => /\.(html|js|css|txt|xml|json)$/.test(p) || /_(headers|redirects)$/.test(p));
}

if (!fs.existsSync(path.join(DIST, "index.html"))) {
  console.log("FAIL: dist/ not built — run `node build.js` first");
  t.ok(false, "dist exists");
  t.done();
}

/* ---------- committed id: one guarded tag per HTML page ---------- */
{
  t.ok(clarity.readProjectId(ROOT) === PROJECT, "committed config/clarity.id is " + PROJECT);
  const html = textFiles(DIST).filter((p) => p.endsWith(".html"));
  const bad = [];
  for (const file of html) {
    const body = fs.readFileSync(file, "utf8");
    const n = (body.match(/https:\/\/www\.clarity\.ms\/tag\//g) || []).length;
    const idN = (body.match(new RegExp('"' + PROJECT + '"', "g")) || []).length;
    if (n !== 1 || idN !== 1 || !body.includes("t.async=1") || !body.includes("consentv2") || !body.includes('ad_Storage:"denied"') || body.includes('"granted"') || !body.includes("pages.dev")) {
      bad.push(path.relative(DIST, file) + " n=" + n + " id=" + idN);
    }
  }
  t.ok(html.length > 80 && bad.length === 0, "dist has one async guarded tag per page (" + html.length + " html, " + bad.slice(0, 6).join("; ") + ")");
  const leaks = [];
  for (const file of textFiles(DIST)) {
    if (file.endsWith(".html")) continue;
    const body = fs.readFileSync(file, "utf8");
    if (/clarity\.ms|consentv2/.test(body)) leaks.push(path.relative(DIST, file));
  }
  t.ok(leaks.length === 0, "tag is not copied into non-HTML dist files (" + leaks.join(", ") + ")");
  const privacy = fs.readFileSync(path.join(DIST, "privacy", "index.html"), "utf8");
  t.ok(/Microsoft Clarity \(Microsoft Corporation/.test(privacy) && /https:\/\/privacy\.microsoft\.com\/en-us\/privacystatement/.test(privacy) && /form fields masked/.test(privacy) && /improve the site/.test(privacy), "privacy page discloses Clarity next to Formspree");
  const contact = fs.readFileSync(path.join(DIST, "contact", "index.html"), "utf8");
  t.ok(/<form id="contactForm"[^>]*data-clarity-mask="true"/.test(contact), "contact form is explicitly masked");
  const pagesJs = fs.readFileSync(path.join(DIST, "js", "pages.js"), "utf8");
  t.ok(/id="lookbookForm"[^"]*" data-clarity-mask="true"|id="lookbookForm" class="qd-form" data-clarity-mask="true"/.test(pagesJs), "lookbook form is explicitly masked");
  const quoteJs = fs.readFileSync(path.join(DIST, "js", "quote-page.js"), "utf8");
  t.ok(/id="logoFiles" data-clarity-mask="true"/.test(quoteJs) && /aria-labelledby="qpdTitle"/.test(quoteJs) && /data-clarity-mask="true" aria-labelledby="qpdTitle"|aria-labelledby="qpdTitle"/.test(quoteJs) && /class="qsuccess" data-clarity-mask="true"/.test(quoteJs) && /class="qline__notes" data-clarity-mask="true"/.test(quoteJs), "quote details, notes, file names, and success email are masked");
  t.ok(/data-clarity-mask="true" aria-labelledby="qpdTitle"/.test(quoteJs) && /data-clarity-mask="true" aria-labelledby="qupTitle"/.test(quoteJs), "quote project-details and upload sections are masked");
  const bespokeJs = fs.readFileSync(path.join(DIST, "js", "bespoke-page.js"), "utf8");
  const drawersJs = fs.readFileSync(path.join(DIST, "js", "bespoke-drawers.js"), "utf8");
  const bellJs = fs.readFileSync(path.join(DIST, "js", "concierge-bell.js"), "utf8");
  t.ok(/bform__grid" data-clarity-mask="true"/.test(bespokeJs) && /data-clarity-mask="true"/.test(drawersJs) && /id="cbellForm" data-clarity-mask="true"/.test(bellJs), "bespoke, drawer, and concierge fields are masked");
  t.ok(!/Content-Security-Policy/i.test(fs.readFileSync(path.join(DIST, "_headers"), "utf8")), "_headers still has no Content-Security-Policy");
  for (const rel of ["robots.txt", "sitemap.xml", "llms.txt"]) {
    t.ok(!/clarity\.ms|consentv2|Microsoft Clarity/.test(fs.readFileSync(path.join(DIST, rel), "utf8")), rel + " is unchanged by Clarity");
  }
}

/* ---------- snippet: async, consent, preview guard ---------- */
{
  t.ok(clarity.snippet("", {}) === "" && clarity.snippet("nope!", {}) === "" && clarity.snippet("short", {}) === "", "missing or invalid ids emit nothing");
  const tag = clarity.snippet(DUMMY, { allowPreview: false });
  t.ok((tag.match(/https:\/\/www\.clarity\.ms\/tag\//g) || []).length === 1 && tag.includes('"abcd123456"'), "loader URL and project id each appear once");
  t.ok(tag.includes("t.async=1") && !/<script[^>]+src=/.test(tag), "remote tag is created with async and is not a parser-blocking script src");
  t.ok(tag.indexOf("c[a]=c[a]||function") < tag.indexOf("consentv2"), "consentv2 is queued after the Clarity function exists");
  t.ok(tag.includes('ad_Storage:"denied"') && !tag.includes('"granted"'), "ad storage is denied and nothing is granted");
  t.ok(tag.includes('analytics_Storage:"denied"') && tag.includes("globalPrivacyControl===true"), "analytics storage is denied only when Global Privacy Control is set");
  t.ok(tag.includes(clarity.SKIP_EXPR), "preview guard is the shared host expression");
  const open = clarity.snippet(DUMMY, { allowPreview: true });
  t.ok(!open.includes("pages.dev") && open.includes("t.async=1") && open.includes("consentv2"), "CLARITY_ON_PREVIEW omits the host guard and still wires consent");

  const hosts = {
    "localhost": true,
    "127.0.0.1": true,
    "[::1]": true,
    "::1": true,
    "pages.dev": true,
    "hotel-luxury-supply.pages.dev": true,
    "dev.hotel-luxury-supply.pages.dev": true,
    "cursor-clarity-5bd3.hotel-luxury-supply.pages.dev": true,
    "hotelluxurysupply.com": false,
    "www.hotelluxurysupply.com": false,
    "notpages.dev": false,
    "pages.dev.evil.com": false
  };
  for (const [host, skip] of Object.entries(hosts)) {
    t.ok(clarity.skipHost(host) === skip, "skipHost " + host + " → " + skip);
  }

  function boot(url, before) {
    const dom = new JSDOM("<!DOCTYPE html><html><head><script></script></head><body></body></html>", { url: url, runScripts: "outside-only" });
    if (before) before(dom.window);
    const inner = tag.replace(/^<script>/, "").replace(/<\/script>$/, "");
    let err = null;
    try { dom.window.eval(inner); } catch (e) { err = e; }
    return { dom, err };
  }
  const live = boot("https://hotelluxurysupply.com/");
  t.ok(!live.err, "snippet throws nothing on the production host" + (live.err ? ": " + live.err.message : ""));
  const remote = live.dom.window.document.querySelector('script[src="https://www.clarity.ms/tag/abcd123456"]');
  t.ok(remote && remote.async == true, "production host inserts one async clarity.ms script");
  const queued = live.dom.window.clarity && live.dom.window.clarity.q && live.dom.window.clarity.q[0];
  t.ok(queued && queued[0] === "consentv2" && queued[1].ad_Storage === "denied" && queued[1].analytics_Storage === undefined, "production host queues ad_Storage denied and leaves analytics unset");
  const gpc = boot("https://hotelluxurysupply.com/", (win) => {
    Object.defineProperty(win.navigator, "globalPrivacyControl", { value: true, configurable: true });
  });
  const gq = gpc.dom.window.clarity && gpc.dom.window.clarity.q && gpc.dom.window.clarity.q[0];
  t.ok(!gpc.err && gq && gq[1].analytics_Storage === "denied" && gq[1].ad_Storage === "denied", "Global Privacy Control denies analytics storage too");
  const preview = boot("https://cursor-clarity-5bd3.hotel-luxury-supply.pages.dev/");
  t.ok(!preview.err && !preview.dom.window.document.querySelector("script[src*='clarity.ms']") && !preview.dom.window.clarity, "pages.dev does not load Clarity unless the build flag is set");
  const local = boot("http://127.0.0.1:8765/");
  t.ok(!local.err && !local.dom.window.clarity, "localhost does not load Clarity");
}

/* ---------- tagHTML reads the file and the preview flag ---------- */
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hl-clarity-id-"));
  const prev = process.env.CLARITY_ON_PREVIEW;
  try {
    fs.mkdirSync(path.join(dir, "config"));
    fs.writeFileSync(path.join(dir, "config", "clarity.id"), "\n# note\n\n");
    t.ok(clarity.tagHTML(dir) === "", "blank file emits nothing");
    fs.writeFileSync(path.join(dir, "config", "clarity.id"), "# comment\n" + DUMMY + "\n");
    delete process.env.CLARITY_ON_PREVIEW;
    const guarded = clarity.tagHTML(dir);
    t.ok(guarded.includes("pages.dev") && guarded.includes(DUMMY), "file id is emitted with the preview guard");
    process.env.CLARITY_ON_PREVIEW = "1";
    const opened = clarity.tagHTML(dir);
    t.ok(!opened.includes("pages.dev") && opened.includes(DUMMY), "CLARITY_ON_PREVIEW=1 drops the guard");
    fs.writeFileSync(path.join(dir, "config", "clarity.id"), "not a real id\n");
    t.ok(clarity.tagHTML(dir) === "", "a sentence in the id file emits nothing");
  } finally {
    if (prev === undefined) delete process.env.CLARITY_ON_PREVIEW;
    else process.env.CLARITY_ON_PREVIEW = prev;
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/* ---------- full build with the dummy id ---------- */
{
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "hl-clarity-build-"));
  const original = fs.readFileSync(ID_FILE);
  try {
    fs.writeFileSync(ID_FILE, DUMMY + "\n");
    const res = spawnSync(process.execPath, ["build.js", "--out", out], {
      cwd: ROOT,
      env: Object.assign({}, process.env, { CLARITY_ON_PREVIEW: "" }),
      encoding: "utf8",
      timeout: 180000
    });
    t.ok(res.status === 0, "dummy-id build exited 0" + (res.status === 0 ? "" : "\n" + (res.stderr || res.stdout || res.error)));
    if (res.status === 0) {
      const html = textFiles(out).filter((p) => p.endsWith(".html"));
      t.ok(html.length > 80, "dummy build wrote " + html.length + " html files");
      const bad = [];
      for (const file of html) {
        const body = fs.readFileSync(file, "utf8");
        const n = (body.match(/https:\/\/www\.clarity\.ms\/tag\//g) || []).length;
        const idN = (body.match(/"abcd123456"/g) || []).length;
        if (n !== 1 || idN !== 1 || !body.includes("t.async=1") || !body.includes("consentv2") || !body.includes('ad_Storage:"denied"') || body.includes('"granted"') || !body.includes("pages.dev")) {
          bad.push(path.relative(out, file) + " n=" + n + " id=" + idN);
        }
      }
      t.ok(bad.length === 0, "each page has one async snippet, consent denied for ads, and the preview guard (" + bad.slice(0, 8).join("; ") + ")");
      const privacy = fs.readFileSync(path.join(out, "privacy", "index.html"), "utf8");
      t.ok(/Microsoft Clarity/.test(privacy) && /privacy\.microsoft\.com\/en-us\/privacystatement/.test(privacy), "dummy build still renders the privacy sentence");
      const contact = fs.readFileSync(path.join(out, "contact", "index.html"), "utf8");
      t.ok(/data-clarity-mask="true"/.test(contact) && /id="contactForm"/.test(contact), "dummy build contact form stays masked");
      t.ok(/www\.clarity\.ms\/tag\/"\+i/.test(fs.readFileSync(path.join(out, "quote", "index.html"), "utf8")) && /"abcd123456"/.test(fs.readFileSync(path.join(out, "quote", "index.html"), "utf8")), "quote page (noindex) still gets the tag");
      for (const rel of ["robots.txt", "sitemap.xml", "llms.txt", "_headers", "_redirects"]) {
        const body = fs.readFileSync(path.join(out, rel), "utf8");
        t.ok(!/clarity\.ms|consentv2|Content-Security-Policy/i.test(body), rel + " has no Clarity tag and no new CSP");
      }
    }
  } finally {
    fs.writeFileSync(ID_FILE, original);
    fs.rmSync(out, { recursive: true, force: true });
  }
  t.ok(clarity.readProjectId(ROOT) === PROJECT, "dummy id was not left in config/clarity.id");
}

t.done();
