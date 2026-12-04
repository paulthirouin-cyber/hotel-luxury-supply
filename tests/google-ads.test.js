// Google Ads ships only when config/google-ads.id holds an AW- id. This suite checks
// the committed id, the snippet (consent before config, preview guard), an empty
// build, and that the quote form fires one conversion only after a Formspree 2xx.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { JSDOM } = require("jsdom");
const googleAds = require("../scripts/google-ads");
const { ROOT, harness, catalogDom, click, type, spyFormspree, flush } = require("./helpers");

const t = harness("GOOGLE ADS SUITE");
const DIST = path.join(ROOT, "dist");
const ID_FILE = path.join(ROOT, "config", "google-ads.id");
const AW = "AW-18614064761";
const LABEL = "kU_YCJexqsUdEPms8KtF";
const SEND_TO = AW + "/" + LABEL;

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

(async () => {
if (!fs.existsSync(path.join(DIST, "index.html"))) {
  console.log("FAIL: dist/ not built — run `node build.js` first");
  t.ok(false, "dist exists");
  t.done();
}

function disclosurePresent(html) {
  return /The Google Ads tag \(Google LLC\)/.test(html) && /adssettings\.google\.com/.test(html) && /_gcl_au/.test(html);
}
/* ---------- dist follows config/google-ads.id, whatever it contains ---------- */
{
  const cfg = googleAds.readConfig(ROOT);
  const html = textFiles(DIST).filter((p) => p.endsWith(".html"));
  const bad = [];
  const sendTo = cfg.label ? cfg.id + "/" + cfg.label : "";
  for (const file of html) {
    const body = fs.readFileSync(file, "utf8");
    const n = (body.match(/https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=/g) || []).length;
    if (!cfg.id) {
      if (n !== 0 || /HL_GOOGLE_ADS|gtag\(/.test(body)) bad.push(path.relative(DIST, file));
      continue;
    }
    const sendN = sendTo ? (body.match(new RegExp(sendTo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g")) || []).length : 0;
    const consentAt = body.indexOf('gtag("consent","default"');
    const configAt = body.indexOf('gtag("config"');
    const idOk = body.includes(JSON.stringify(cfg.id));
    const sendOk = sendTo ? sendN === 1 : !body.includes("HL_GOOGLE_ADS");
    if (n !== 1 || !sendOk || !idOk || !body.includes("s.async=true") || consentAt < 0 || configAt < 0 || consentAt > configAt || !body.includes("pages.dev") || !body.includes('ad_storage:"denied"') || !body.includes("globalPrivacyControl===true") || body.includes("analytics_storage")) {
      bad.push(path.relative(DIST, file) + " n=" + n + " send=" + sendN);
    }
  }
  t.ok(html.length > 80 && bad.length === 0, "dist matches config/google-ads.id " + (cfg.id || "(empty)") + " (" + html.length + " html, " + bad.slice(0, 6).join("; ") + ")");
  const leaks = [];
  for (const file of textFiles(DIST)) {
    if (file.endsWith(".html")) continue;
    const body = fs.readFileSync(file, "utf8");
    if (/googletagmanager\.com/.test(body)) leaks.push(path.relative(DIST, file));
    if (cfg.id && body.includes(cfg.id)) leaks.push(path.relative(DIST, file) + " id");
    if (cfg.label && body.includes(cfg.label)) leaks.push(path.relative(DIST, file) + " label");
  }
  t.ok(leaks.length === 0, "tag id is not copied into non-HTML dist files (" + leaks.join(", ") + ")");
  const quote = fs.readFileSync(path.join(DIST, "quote", "index.html"), "utf8");
  const quoteDom = new JSDOM(quote);
  t.ok((/googletagmanager\.com\/gtag\/js/.test(quoteDom.window.document.head.innerHTML)) === !!cfg.id, "quote head carries the tag only when an id is configured");
  t.ok(!/googletagmanager|HL_GOOGLE_ADS|gtag\(/.test(quoteDom.window.document.body.innerHTML), "quote body is unchanged by the tag");
  const privacy = fs.readFileSync(path.join(DIST, "privacy", "index.html"), "utf8");
  const cookie = fs.readFileSync(path.join(DIST, "cookie-policy", "index.html"), "utf8");
  t.ok(/Formspree/.test(privacy) && /formspree\.io\/legal\/privacy-policy/.test(privacy), "privacy page still names Formspree");
  t.ok((/The Google Ads tag \(Google LLC\)/.test(privacy) && /loads on every page/.test(privacy) && /off by default/.test(privacy) && /policies\.google\.com\/technologies\/partner-sites/.test(privacy) && /adssettings\.google\.com/.test(privacy)) === !!cfg.id, "privacy Google Ads sentence follows the config");
  t.ok(!/without receiving the contents of the form/.test(privacy) && (privacy.match(/Advertising Measurement/g) || []).length === (cfg.id ? 1 : 0), "privacy has one Google Ads item when configured, and the old sentence is gone");
  t.ok((/_gcl_au/.test(cookie) && /_gcl_aw/.test(cookie) && /test_cookie/.test(cookie) && /doubleclick\.net/.test(cookie) && /IDE/.test(cookie)) === !!cfg.id, "cookie policy Google Ads entry follows the config");
  t.ok(!cfg.id || !disclosurePresent(fs.readFileSync(path.join(DIST, "about", "index.html"), "utf8")), "the disclosure is not copied onto unrelated pages");
  t.ok(!/Content-Security-Policy/i.test(fs.readFileSync(path.join(DIST, "_headers"), "utf8")), "_headers still has no Content-Security-Policy");
  for (const rel of ["robots.txt", "sitemap.xml", "llms.txt", "_headers", "_redirects"]) {
    const body = fs.readFileSync(path.join(DIST, rel), "utf8");
    t.ok(!/googletagmanager|HL_GOOGLE_ADS/.test(body) && !(cfg.label && body.includes(cfg.label)), rel + " has no Google Ads tag");
  }
  const quoteJs = fs.readFileSync(path.join(DIST, "js", "quote-page.js"), "utf8");
  t.ok(/transaction_id/.test(quoteJs) && /reportQuoteConversion/.test(quoteJs) && !quoteJs.includes("analytics_storage"), "quote handler sends a transaction_id and does not set analytics_storage");
  if (cfg.id) t.ok(!quoteJs.includes(cfg.id) && !(cfg.label && quoteJs.includes(cfg.label)), "quote handler does not embed the configured id or label");
}

/* ---------- snippet: async loader, consent, preview guard ---------- */
{
  t.ok(googleAds.snippet("", LABEL, {}) === "" && googleAds.snippet("G-ABCDEF", LABEL, {}) === "" && googleAds.snippet("AW-12", LABEL, {}) === "", "missing or invalid ids emit nothing");
  const tag = googleAds.snippet(AW, LABEL, { allowPreview: false });
  t.ok((tag.match(/https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=/g) || []).length === 1 && tag.includes(JSON.stringify(AW)), "loader URL and conversion id are present");
  t.ok(tag.includes("s.async=true") && !/<script[^>]+src=/.test(tag), "remote tag is created with async and is not a parser-blocking script src");
  const consentAt = tag.indexOf('gtag("consent","default"');
  const scriptAt = tag.indexOf("createElement(\"script\")");
  const jsAt = tag.indexOf('gtag("js"');
  const configAt = tag.indexOf('gtag("config"');
  t.ok(consentAt > 0 && consentAt < scriptAt && scriptAt < jsAt && jsAt < configAt, "consent default is queued before the loader, gtag('js'), and gtag('config')");
  t.ok(tag.includes('ad_storage:"denied"') && tag.includes('ad_user_data:"denied"') && tag.includes('ad_personalization:"denied"'), "all three ad consent types have a denied default");
  t.ok(tag.includes('ad_storage:"granted"') && tag.includes('ad_user_data:"granted"') && tag.includes('ad_personalization:"granted"'), "the same three types are granted outside the region list");
  t.ok(!tag.includes("analytics_storage"), "analytics_storage stays unset because this site has no GA4 tag");
  t.ok(tag.includes("globalPrivacyControl===true") && tag.includes(googleAds.SKIP_EXPR), "GPC check and the shared preview guard are in the snippet");
  t.ok(tag.includes('sendTo:"' + SEND_TO + '"') && (tag.match(new RegExp(LABEL, "g")) || []).length === 1, "conversion label appears once, only as send_to");
  googleAds.EEA_UK_CH.forEach((code) => { t.ok(tag.includes('"' + code + '"'), "region list includes " + code); });
  t.ok(googleAds.EEA_UK_CH.length === 32 && googleAds.EEA_UK_CH.includes("GB") && googleAds.EEA_UK_CH.includes("CH") && googleAds.EEA_UK_CH.includes("IS") && googleAds.EEA_UK_CH.includes("NO") && !googleAds.EEA_UK_CH.includes("US") && !googleAds.EEA_UK_CH.includes("UK"), "region list is EEA + UK (GB) + Switzerland, 32 codes");
  const open = googleAds.snippet(AW, LABEL, { allowPreview: true });
  t.ok(!open.includes("pages.dev") && open.includes("s.async=true") && open.includes('gtag("consent","default"') && open.includes(SEND_TO), "GOOGLE_ADS_ON_PREVIEW omits the host guard and still wires consent and send_to");
  t.ok(googleAds.snippet(AW, "", {}) .includes('gtag("config"') && !googleAds.snippet(AW, "", {}).includes("HL_GOOGLE_ADS"), "a missing label still loads the tag and does not arm a conversion");
  t.ok(googleAds.snippet(AW, "not a label", {}).includes("HL_GOOGLE_ADS") === false, "an invalid label does not arm a conversion");

  const hosts = {
    "localhost": true,
    "127.0.0.1": true,
    "[::1]": true,
    "::1": true,
    "pages.dev": true,
    "hotel-luxury-supply.pages.dev": true,
    "dev.hotel-luxury-supply.pages.dev": true,
    "cursor-google-ads-quote-8f0d.hotel-luxury-supply.pages.dev": true,
    "hotelluxurysupply.com": false,
    "www.hotelluxurysupply.com": false,
    "notpages.dev": false,
    "pages.dev.evil.com": false
  };
  for (const [host, skip] of Object.entries(hosts)) {
    t.ok(googleAds.skipHost(host) === skip, "skipHost " + host + " → " + skip);
  }

  function boot(source, url, before) {
    const dom = new JSDOM("<!DOCTYPE html><html><head></head><body></body></html>", { url: url, runScripts: "outside-only" });
    if (before) before(dom.window);
    const inner = source.replace(/^<script>/, "").replace(/<\/script>$/, "");
    let err = null;
    try { dom.window.eval(inner); } catch (e) { err = e; }
    return { dom, err };
  }
  function layer(dom) {
    return dom.window.dataLayer ? Array.from(dom.window.dataLayer).map((args) => Array.from(args)) : [];
  }
  const live = boot(tag, "https://hotelluxurysupply.com/");
  t.ok(!live.err, "snippet throws nothing on the production host" + (live.err ? ": " + live.err.message : ""));
  const remote = live.dom.window.document.querySelector('script[src="https://www.googletagmanager.com/gtag/js?id=' + AW + '"]');
  t.ok(remote && remote.async === true, "production host inserts one async googletagmanager script");
  const liveLayer = layer(live.dom);
  const liveConsent = liveLayer.filter((c) => c[0] === "consent");
  t.ok(liveConsent.length === 2 && liveConsent[0][2].region && liveConsent[0][2].region.indexOf("DE") >= 0 && liveConsent[0][2].ad_storage === "denied" && liveConsent[0][2].ad_user_data === "denied" && liveConsent[0][2].ad_personalization === "denied", "production host denies the three ad types for EEA/UK/CH");
  t.ok(!liveConsent[1][2].region && liveConsent[1][2].ad_storage === "granted" && liveConsent[1][2].ad_user_data === "granted" && liveConsent[1][2].ad_personalization === "granted", "production host grants the three ad types everywhere else");
  t.ok(liveLayer.findIndex((c) => c[0] === "consent") < liveLayer.findIndex((c) => c[0] === "config") && liveLayer.some((c) => c[0] === "config" && c[1] === AW), "config is queued after consent and uses the AW- id");
  t.ok(live.dom.window.HL_GOOGLE_ADS && live.dom.window.HL_GOOGLE_ADS.sendTo === SEND_TO, "production host publishes send_to and nothing else");
  t.ok(Object.keys(live.dom.window.HL_GOOGLE_ADS).join(",") === "sendTo", "the ads config object has no form fields");

  const gpc = boot(tag, "https://hotelluxurysupply.com/", (win) => {
    Object.defineProperty(win.navigator, "globalPrivacyControl", { value: true, configurable: true });
  });
  const gpcLayer = layer(gpc.dom);
  const gpcConsent = gpcLayer.filter((c) => c[0] === "consent");
  t.ok(!gpc.err && gpcConsent.length === 1 && gpcConsent[0][2].ad_storage === "denied" && gpcConsent[0][2].ad_user_data === "denied" && gpcConsent[0][2].ad_personalization === "denied" && !gpcConsent[0][2].region, "Global Privacy Control denies all three ad types with no regional grant");
  t.ok(!gpcLayer.some((c) => c[2] && c[2].ad_storage === "granted"), "Global Privacy Control never grants ad storage");

  const preview = boot(tag, "https://cursor-google-ads-quote-8f0d.hotel-luxury-supply.pages.dev/");
  t.ok(!preview.err && !preview.dom.window.document.querySelector("script[src*='googletagmanager']") && !preview.dom.window.gtag && !preview.dom.window.HL_GOOGLE_ADS, "pages.dev does not load Google Ads unless the build flag is set");
  const local = boot(tag, "http://127.0.0.1:8765/");
  t.ok(!local.err && !local.dom.window.gtag && !local.dom.window.HL_GOOGLE_ADS, "localhost does not load Google Ads");
  const flagged = boot(open, "http://127.0.0.1:8765/");
  t.ok(!flagged.err && flagged.dom.window.document.querySelector("script[src*='googletagmanager.com/gtag/js?id=" + AW + "']") && flagged.dom.window.HL_GOOGLE_ADS.sendTo === SEND_TO, "the preview flag loads the tag on localhost");
}

/* ---------- tagHTML reads the file and the preview flag ---------- */
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hl-gads-id-"));
  const prev = process.env.GOOGLE_ADS_ON_PREVIEW;
  try {
    fs.mkdirSync(path.join(dir, "config"));
    fs.writeFileSync(path.join(dir, "config", "google-ads.id"), "\n# note\n\n");
    t.ok(googleAds.tagHTML(dir) === "", "blank file emits nothing");
    fs.writeFileSync(path.join(dir, "config", "google-ads.id"), "# comment\n" + AW + "\n" + LABEL + "\n");
    delete process.env.GOOGLE_ADS_ON_PREVIEW;
    const guarded = googleAds.tagHTML(dir);
    t.ok(guarded.includes("pages.dev") && guarded.includes(AW) && guarded.includes(LABEL), "file id is emitted with the preview guard");
    process.env.GOOGLE_ADS_ON_PREVIEW = "1";
    const opened = googleAds.tagHTML(dir);
    t.ok(!opened.includes("pages.dev") && opened.includes(SEND_TO), "GOOGLE_ADS_ON_PREVIEW=1 drops the guard");
    fs.writeFileSync(path.join(dir, "config", "google-ads.id"), "not a real id\n");
    t.ok(googleAds.tagHTML(dir) === "", "a sentence in the id file emits nothing");
  } finally {
    if (prev === undefined) delete process.env.GOOGLE_ADS_ON_PREVIEW;
    else process.env.GOOGLE_ADS_ON_PREVIEW = prev;
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/* ---------- quote submit fires once, and only on a real 2xx ---------- */
function arm(win) {
  const calls = [];
  win.HL_GOOGLE_ADS = { sendTo: SEND_TO };
  win.gtag = function () {
    const args = Array.from(arguments);
    calls.push(args);
  };
  return calls;
}
function conversions(calls) {
  return calls.filter((c) => c[0] === "event" && c[1] === "conversion");
}
function payloadOk(call) {
  const p = call && call[2];
  if (!p) return false;
  const keys = Object.keys(p).sort().join(",");
  return keys === "send_to,transaction_id" && p.send_to === SEND_TO && /^[a-f0-9]{32}$/.test(p.transaction_id);
}
function prepareQuote(win) {
  win.HLQuote.add("fairway-golf-cap", 200);
  win.HLQuote.setDetail("name", "Paul Laurent");
  win.HLQuote.setDetail("email", "paul@grandriviera.com");
  win.HLQuote.setDetail("property", "Grand Riviera Hotel");
  win.HLQuotePage.render();
}

{
  const dom = catalogDom("#/quote");
  const win = dom.window, doc = win.document;
  const calls = arm(win);
  const sent = spyFormspree(win);
  prepareQuote(win);
  click(win, doc.getElementById("btnPdf"));
  t.ok(conversions(calls).length === 0, "downloading the instant quote PDF does not fire a conversion");
  click(win, doc.getElementById("btnSubmit"));
  click(win, doc.getElementById("btnSubmit"));
  await flush();
  const fired = conversions(calls);
  t.ok(sent.length === 1 && sent[0].type === "quote", "a double click sends one Formspree request");
  t.ok(fired.length === 1 && payloadOk(fired[0]), "one conversion after a 2xx, send_to plus a random transaction_id (" + (fired[0] && fired[0][2] ? fired[0][2].transaction_id : "") + ")");
  t.ok(!JSON.stringify(fired).includes("paul@grandriviera.com") && !JSON.stringify(fired).includes("Grand Riviera") && !JSON.stringify(fired).includes("HLQ-"), "the conversion payload has no email, property, quote reference, or other form fields");
  const firstId = fired[0] && fired[0][2] ? fired[0][2].transaction_id : "";
  if (firstId) {
    click(win, doc.getElementById("btnReset"));
    prepareQuote(win);
    click(win, doc.getElementById("btnSubmit"));
    await flush();
    const again = conversions(calls);
    t.ok(again.length === 2 && payloadOk(again[1]) && again[1][2].transaction_id !== firstId, "a second successful submit gets a new transaction_id");
  }
  t.ok(doc.getElementById("quoteMount").textContent.includes("Your selections have been sent to your project lead."), "quote success state still renders");
}
{
  const dom = catalogDom("#/quote");
  const win = dom.window, doc = win.document;
  const calls = arm(win);
  const sent = spyFormspree(win);
  sent.mode = "500";
  prepareQuote(win);
  click(win, doc.getElementById("btnSubmit"));
  await flush();
  t.ok(sent.length === 1 && conversions(calls).length === 0 && doc.getElementById("upError") && !doc.getElementById("upError").hidden, "a failed submit fires no conversion and keeps the error");
  sent.mode = "network";
  click(win, doc.getElementById("btnSubmit"));
  await flush();
  t.ok(conversions(calls).length === 0, "a network failure fires no conversion");
  sent.mode = "ok";
  click(win, doc.getElementById("btnSubmit"));
  await flush();
  t.ok(conversions(calls).length === 1 && payloadOk(conversions(calls)[0]), "retry after a failure fires exactly one conversion, with its own transaction_id");
}
{
  const dom = catalogDom("#/quote");
  const win = dom.window, doc = win.document;
  const calls = arm(win);
  const sent = spyFormspree(win);
  win.HLQuote.add("fairway-golf-cap", 200);
  win.HLQuotePage.render();
  click(win, doc.getElementById("btnSubmit"));
  await flush();
  t.ok(sent.length === 0 && conversions(calls).length === 0 && !doc.getElementById("pdError").hidden, "validation failure fires no conversion and does not post");
}
{
  const dom = catalogDom("#/quote");
  const win = dom.window, doc = win.document;
  const calls = arm(win);
  const sent = spyFormspree(win);
  prepareQuote(win);
  doc.getElementById("q-website").value = "http://spam.example";
  click(win, doc.getElementById("btnSubmit"));
  await flush();
  t.ok(sent.length === 0 && conversions(calls).length === 0, "honeypot success is not a Formspree 2xx and fires no conversion");
}
{
  const dom = catalogDom("#/quote");
  const win = dom.window, doc = win.document;
  const calls = [];
  win.gtag = function () { calls.push(Array.from(arguments)); };
  delete win.HL_GOOGLE_ADS;
  const sent = spyFormspree(win);
  prepareQuote(win);
  click(win, doc.getElementById("btnSubmit"));
  await flush();
  t.ok(sent.length === 1 && conversions(calls).length === 0 && doc.getElementById("quoteMount").textContent.includes("Your selections have been sent"), "without the ads config the quote still submits and fires nothing");
}
{
  const dom = catalogDom("#/bespoke");
  const win = dom.window, doc = win.document;
  const calls = arm(win);
  const sent = spyFormspree(win);
  type(win, doc.getElementById("bf-name"), "Paul");
  type(win, doc.getElementById("bf-email"), "paul@grandriviera.com");
  type(win, doc.getElementById("bf-property"), "Grand Riviera");
  const pt = doc.getElementById("bf-projectType"); pt.value = "Develop a new custom product"; pt.dispatchEvent(new win.Event("input", { bubbles: true }));
  const pc = doc.getElementById("bf-category"); pc.value = "Bags"; pc.dispatchEvent(new win.Event("input", { bubbles: true }));
  type(win, doc.getElementById("bf-quantity"), "500");
  type(win, doc.getElementById("bf-notes"), "Private-label arrival tote.");
  click(win, doc.getElementById("bfSubmit"));
  await flush();
  t.ok(sent.length === 1 && sent[0].type === "bespoke" && conversions(calls).length === 0, "bespoke is a different form, even on the same Formspree id, and fires no quote conversion");
}
{
  const dom = catalogDom("#/products/hats/fairway-golf-cap");
  const win = dom.window, doc = win.document;
  const calls = [];
  win.gtag = function () { calls.push(Array.from(arguments)); };
  win.HL_GOOGLE_ADS = { sendTo: SEND_TO };
  delete win.plausible;
  click(win, doc.querySelector('[data-add="fairway-golf-cap"]'));
  t.ok(calls.length === 0, "Add to Quote does not call gtag while only the Ads tag is present");
  win.HL_GA4 = true;
  click(win, doc.querySelector('[data-add="fairway-golf-cap"]'));
  t.ok(calls.length === 1 && calls[0][0] === "event" && calls[0][1] === "Add to Quote", "GA4 still receives custom events when its snippet set HL_GA4");
}

/* ---------- full build with an empty id ---------- */
{
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "hl-gads-empty-"));
  const original = fs.readFileSync(ID_FILE);
  const prev = process.env.GOOGLE_ADS_ON_PREVIEW;
  try {
    fs.writeFileSync(ID_FILE, "# Google Ads off\n\n");
    delete process.env.GOOGLE_ADS_ON_PREVIEW;
    const res = spawnSync(process.execPath, ["build.js", "--out", out], {
      cwd: ROOT,
      env: Object.assign({}, process.env, { GOOGLE_ADS_ON_PREVIEW: "" }),
      encoding: "utf8",
      timeout: 180000
    });
    t.ok(res.status === 0, "empty-id build exited 0" + (res.status === 0 ? "" : "\n" + (res.stderr || res.stdout || res.error)));
    if (res.status === 0) {
      const html = textFiles(out).filter((p) => p.endsWith(".html"));
      const bad = [];
      for (const file of html) {
        const body = fs.readFileSync(file, "utf8");
        if (/googletagmanager|HL_GOOGLE_ADS|AW-\d|kU_YCJexqsUdEPms8KtF|gtag\(/.test(body)) bad.push(path.relative(out, file));
      }
      t.ok(html.length > 80 && bad.length === 0, "empty-id build emits no Google code (" + html.length + " html, " + bad.slice(0, 6).join(", ") + ")");
      for (const rel of ["robots.txt", "sitemap.xml", "llms.txt", "_headers", "_redirects"]) {
        const body = fs.readFileSync(path.join(out, rel), "utf8");
        t.ok(!/googletagmanager|Content-Security-Policy|kU_YCJexqsUdEPms8KtF/i.test(body), rel + " has no Google Ads tag and no new CSP");
      }
      const privacy = fs.readFileSync(path.join(out, "privacy", "index.html"), "utf8");
      const cookie = fs.readFileSync(path.join(out, "cookie-policy", "index.html"), "utf8");
      t.ok(!/The Google Ads tag|adssettings\.google\.com|_gcl_au/.test(privacy), "empty-id build omits the privacy Google Ads sentence");
      t.ok(!/_gcl_au|adssettings\.google\.com|test_cookie/.test(cookie), "empty-id build omits the cookie policy Google Ads entry");
      t.ok(/Formspree/.test(privacy) && /Global Privacy Control/.test(cookie), "empty-id build keeps the rest of the legal pages");
    }
  } finally {
    fs.writeFileSync(ID_FILE, original);
    if (prev === undefined) delete process.env.GOOGLE_ADS_ON_PREVIEW;
    else process.env.GOOGLE_ADS_ON_PREVIEW = prev;
    fs.rmSync(out, { recursive: true, force: true });
  }
  t.ok(fs.readFileSync(ID_FILE).equals(original), "config/google-ads.id was restored after the empty build");
}

t.done();
})().catch((err) => { console.log("FAIL:", err && err.stack || err); process.exit(1); });
