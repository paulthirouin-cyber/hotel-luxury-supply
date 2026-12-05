#!/usr/bin/env node
// Headless Chrome check for the Google Ads quote conversion.
// Not part of npm test (it needs Chrome and the network).
//
//   GOOGLE_ADS_ON_PREVIEW=1 node build.js --out /tmp/hl-gads-live
//   node tests/google-ads-chrome.js --guarded dist --live /tmp/hl-gads-live
//
// Writes screenshots and a network log under /opt/cursor/artifacts/google-ads/.
const fs = require("fs");
const path = require("path");
const { serve } = require("../scripts/serve");

const AW = "AW-18614064761";
const LABEL = "kU_YCJexqsUdEPms8KtF";
const SEND_TO = AW + "/" + LABEL;
const CHROME = process.env.CHROME_PATH || "/opt/google/chrome/chrome";
const OUT = process.env.GADS_ARTIFACTS || "/opt/cursor/artifacts/google-ads";

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const QUOTE = {
  items: [{ slug: "fairway-golf-cap", quantity: 200, notes: "", addedAt: Date.now() }],
  details: {
    name: "Claire Laurent",
    email: "claire@grandriviera.com",
    phone: "",
    property: "Grand Riviera Hotel",
    propertyType: "",
    destination: "",
    deliveryDate: "",
    notes: ""
  },
  ref: null,
  pdfDownloaded: false,
  lead: null,
  submission: null
};

function isGoogle(url) {
  return /googletagmanager\.com|googleadservices\.com|google\.com|doubleclick\.net|googlesyndication\.com/.test(url);
}
function carriesLabel(entry) {
  const blob = entry.url + "\n" + (entry.post || "");
  return blob.includes(LABEL) || blob.includes(encodeURIComponent(LABEL));
}
// The conversion event is the googleadservices.com (or google.com/pagead) hit.
// gtag.js also mirrors that one event to doubleclick.net. Both carry the label.
function isPrimaryConversion(entry) {
  return carriesLabel(entry) && (/googleadservices\.com\/pagead\/conversion\//.test(entry.url) || /google\.com\/pagead\/(?:1p-)?conversion/.test(entry.url));
}
function isMirrorConversion(entry) {
  return carriesLabel(entry) && /doubleclick\.net/.test(entry.url) && /en=conversion/.test(entry.url + (entry.post || ""));
}
function hasPii(entry) {
  const blob = decodeURIComponent(entry.url + "\n" + (entry.post || ""));
  return /claire@grandriviera\.com|Grand Riviera|Claire Laurent/i.test(blob);
}

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function waitConversions(log, ms) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    if (log.some(isPrimaryConversion)) {
      await sleep(1500);
      return log.filter(isPrimaryConversion);
    }
    await sleep(200);
  }
  return log.filter(isPrimaryConversion);
}

async function main() {
  let puppeteer;
  try { puppeteer = require("puppeteer-core"); }
  catch (e) { puppeteer = require("/tmp/pptr/node_modules/puppeteer-core"); }
  const skipGuarded = process.argv.includes("--skip-guarded");
  const guardedDir = path.resolve(arg("--guarded", path.join(__dirname, "..", "dist")));
  const liveDir = path.resolve(arg("--live", "/tmp/hl-gads-live"));
  fs.mkdirSync(OUT, { recursive: true });
  const lines = [];
  const note = (s) => { lines.push(s); console.log(s); };

  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: "new",
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"]
  });

  async function session(dir, port) {
    const server = await serve(dir, port);
    const base = "http://127.0.0.1:" + port;
    return {
      base,
      close: () => new Promise((resolve) => server.close(resolve))
    };
  }

  const results = { ok: true, fail: (msg) => { results.ok = false; note("FAIL: " + msg); } };

  // --- guarded build: tag is in the HTML, host check skips it on 127.0.0.1 ---
  if (!skipGuarded) {
    const { base, close } = await session(guardedDir, 8791);
    const page = await browser.newPage();
    const log = [];
    const errors = [];
    page.on("pageerror", (err) => errors.push(String(err)));
    page.on("console", (msg) => { if (msg.type() === "error") errors.push(msg.text()); });
    await page.setRequestInterception(true);
    page.on("request", (req) => {
      log.push({ url: req.url(), method: req.method(), post: req.postData() || "" });
      req.continue();
    });
    await page.setViewport({ width: 1280, height: 900 });
    for (const pathName of ["/", "/contact/", "/quote/"]) {
      await page.goto(base + pathName, { waitUntil: "domcontentloaded", timeout: 30000 });
      await sleep(2000);
    }
    const html = await page.content();
    const googleHits = log.filter((e) => isGoogle(e.url));
    note("GUARDED host " + new URL(base).host + " google requests: " + googleHits.length);
    googleHits.slice(0, 8).forEach((e) => note("  " + e.method + " " + e.url.slice(0, 180)));
    if (googleHits.length) results.fail("guarded localhost build requested Google (" + googleHits.length + ")");
    if (!html.includes(AW) || !html.includes("pages.dev")) results.fail("guarded quote HTML is missing the id or the pages.dev guard");
    if (errors.length) results.fail("guarded pages console errors: " + errors.slice(0, 4).join(" | "));
    else note("GUARDED console errors: 0");
    await page.screenshot({ path: path.join(OUT, "quote-guarded-desktop.png") });
    await page.close();
    await close();
  }

  // --- live build: flag on, successful submit fires one conversion, failure fires none ---
  {
    const { base, close } = await session(liveDir, 8792);
    async function openQuote(formspreeStatus) {
      const page = await browser.newPage();
      const log = [];
      const errors = [];
      page.on("pageerror", (err) => errors.push(String(err)));
      page.on("console", (msg) => {
        if (msg.type() !== "error") return;
        const text = msg.text();
        // Chrome logs the stubbed Formspree 500 as a resource error. That is the failed submit.
        if (/Failed to load resource/.test(text) && /500/.test(text)) return;
        errors.push(text);
      });
      await page.setUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36");
      await page.setViewport({ width: 1280, height: 900 });
      await page.evaluateOnNewDocument((state) => {
        localStorage.setItem("hl_quote_v2", JSON.stringify(state));
      }, QUOTE);
      await page.setRequestInterception(true);
      page.on("request", (req) => {
        const url = req.url();
        log.push({ url, method: req.method(), post: req.postData() || "" });
        if (url.includes("formspree.io")) {
          const headers = {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "*",
            "Access-Control-Allow-Methods": "POST, OPTIONS",
            "Content-Type": "application/json"
          };
          if (req.method() === "OPTIONS") {
            req.respond({ status: 204, headers });
            return;
          }
          req.respond({
            status: formspreeStatus,
            headers,
            body: formspreeStatus === 200 ? '{"ok":true}' : '{"error":"stub"}'
          });
          return;
        }
        req.continue();
      });
      await page.goto(base + "/quote/", { waitUntil: "domcontentloaded", timeout: 30000 });
      await page.waitForSelector("#btnSubmit", { timeout: 15000 });
      await sleep(1500);
      return { page, log, errors };
    }

    const success = await openQuote(200);
    const before = success.log.filter((e) => isPrimaryConversion(e) || isMirrorConversion(e));
    note("LIVE before submit, conversion hits: " + before.length);
    const gtag = success.log.filter((e) => e.url.includes("googletagmanager.com/gtag/js"));
    note("LIVE gtag.js requests before submit: " + gtag.length);
    gtag.forEach((e) => note("  " + e.url));
    if (gtag.length < 1) results.fail("live build did not request gtag.js");
    if (before.length) results.fail("conversion fired before submit");
    await success.page.screenshot({ path: path.join(OUT, "quote-desktop.png") });
    const box = await success.page.evaluate(() => {
      const btn = document.getElementById("btnSubmit");
      const h1 = document.querySelector("#quoteMount h1");
      const r = btn.getBoundingClientRect();
      return {
        h1: h1 ? h1.textContent : "",
        btn: btn ? btn.textContent : "",
        top: Math.round(r.top),
        width: Math.round(r.width),
        banners: document.body.innerText.includes("cookie") || !!document.querySelector("[class*='consent'], [id*='consent']")
      };
    });
    note("LIVE layout: h1=" + JSON.stringify(box.h1) + " button=" + JSON.stringify(box.btn) + " top=" + box.top + " width=" + box.width + " consentBanner=" + box.banners);
    await success.page.setViewport({ width: 390, height: 844 });
    await sleep(300);
    await success.page.screenshot({ path: path.join(OUT, "quote-mobile.png") });
    await success.page.setViewport({ width: 1280, height: 900 });
    await sleep(200);
    await success.page.evaluate(() => document.getElementById("btnSubmit").scrollIntoView({ block: "center" }));
    await success.page.screenshot({ path: path.join(OUT, "quote-submit.png") });
    await success.page.evaluate(() => {
      const orig = window.gtag;
      window.__hlConversions = [];
      window.gtag = function () {
        if (arguments[0] === "event" && arguments[1] === "conversion") window.__hlConversions.push(JSON.parse(JSON.stringify(arguments[2] || {})));
        return orig.apply(this, arguments);
      };
    });
    await success.page.click("#btnSubmit");
    try {
      await success.page.waitForFunction(() => {
        const root = document.getElementById("quoteMount");
        return root && /sent to your project lead/i.test(root.textContent);
      }, { timeout: 10000 });
    } catch (err) {
      const diag = await success.page.evaluate(() => {
        const root = document.getElementById("quoteMount");
        const up = document.getElementById("upError");
        const pd = document.getElementById("pdError");
        const btn = document.getElementById("btnSubmit");
        return {
          h1: root ? root.querySelector("h1") && root.querySelector("h1").textContent : "",
          name: (document.getElementById("pd-name") || {}).value || "",
          email: (document.getElementById("pd-email") || {}).value || "",
          property: (document.getElementById("pd-property") || {}).value || "",
          up: up ? (up.hidden ? "" : up.textContent) : "missing",
          pd: pd ? (pd.hidden ? "" : pd.textContent) : "missing",
          btn: btn ? btn.textContent + " disabled=" + btn.disabled : "missing",
          store: (function () { try { return localStorage.getItem("hl_quote_v2"); } catch (e) { return String(e); } })()
        };
      });
      note("LIVE submit did not reach success: " + JSON.stringify(diag));
      note("LIVE requests so far: " + success.log.map((e) => e.method + " " + e.url.slice(0, 140)).join("\n  "));
      note("LIVE page errors: " + success.errors.join(" | "));
      throw err;
    }
    const hits = await waitConversions(success.log, 10000);
    const mirrors = success.log.filter(isMirrorConversion);
    const calls = await success.page.evaluate(() => window.__hlConversions || []);
    note("LIVE gtag('event','conversion') calls: " + calls.length + " " + JSON.stringify(calls));
    note("LIVE googleadservices/google.com conversion hits: " + hits.length);
    hits.forEach((e) => note("  " + e.method + " " + e.url));
    note("LIVE doubleclick mirror of that same event: " + mirrors.length);
    mirrors.forEach((e) => note("  " + e.method + " " + e.url));
    if (calls.length !== 1) results.fail("expected one gtag conversion call, got " + calls.length);
    const payload = calls[0] || {};
    const keys = Object.keys(payload).sort().join(",");
    if (keys !== "send_to,transaction_id" || payload.send_to !== SEND_TO || !/^[a-f0-9]{32}$/.test(payload.transaction_id || "")) {
      results.fail("conversion payload should be send_to plus a random transaction_id: " + JSON.stringify(payload));
    }
    if (hits[0] && payload.transaction_id && !((hits[0].url + (hits[0].post || "")).includes(payload.transaction_id))) {
      results.fail("conversion request did not carry transaction_id " + payload.transaction_id);
    }
    if (hits.length !== 1) results.fail("expected exactly one googleadservices/google.com conversion hit, got " + hits.length);
    if (hits.concat(mirrors).some(hasPii)) results.fail("conversion request contained form fields");
    const otherGoogle = success.log.filter((e) => isGoogle(e.url) && !isPrimaryConversion(e) && !isMirrorConversion(e));
    note("LIVE other Google requests (tag + page view, not the conversion label): " + otherGoogle.length);
    otherGoogle.slice(0, 12).forEach((e) => note("  " + e.method + " " + e.url.slice(0, 220)));
    if (success.errors.length) results.fail("success page console errors: " + success.errors.slice(0, 6).join(" | "));
    else note("LIVE success console errors: 0");
    await success.page.screenshot({ path: path.join(OUT, "quote-success.png") });
    await Promise.race([success.page.close({ runBeforeUnload: false }), sleep(4000)]);

    const failure = await openQuote(500);
    await failure.page.evaluate(() => {
      const orig = window.gtag;
      window.__hlConversions = [];
      if (typeof orig !== "function") return;
      window.gtag = function () {
        if (arguments[0] === "event" && arguments[1] === "conversion") window.__hlConversions.push(JSON.parse(JSON.stringify(arguments[2] || {})));
        return orig.apply(this, arguments);
      };
    });
    await failure.page.click("#btnSubmit");
    await failure.page.waitForFunction(() => {
      const err = document.getElementById("upError");
      return err && !err.hidden && /didn't reach us/i.test(err.textContent);
    }, { timeout: 10000 });
    await sleep(4000);
    const failHits = failure.log.filter((e) => isPrimaryConversion(e) || isMirrorConversion(e));
    const failCalls = await failure.page.evaluate(() => window.__hlConversions || null);
    note("LIVE failed submit conversion hits: " + failHits.length + " gtag calls wrapped: " + JSON.stringify(failCalls));
    if (failHits.length || (failCalls && failCalls.length)) results.fail("failed submit fired a conversion");
    const formspree = failure.log.filter((e) => e.url.includes("formspree.io"));
    note("LIVE failed submit Formspree requests: " + formspree.length + (formspree[0] ? " status stub 500" : ""));
    if (failure.errors.length) results.fail("failure page console errors: " + failure.errors.slice(0, 6).join(" | "));
    else note("LIVE failure console errors: 0");
    await failure.page.screenshot({ path: path.join(OUT, "quote-failure.png") });
    await Promise.race([failure.page.close({ runBeforeUnload: false }), sleep(4000)]);
    await Promise.race([close(), sleep(4000)]);
  }

  fs.writeFileSync(path.join(OUT, "network-log.txt"), lines.join("\n") + "\n");
  await Promise.race([browser.close(), sleep(4000)]);
  if (!results.ok) process.exit(1);
  note("CHROME: ALL PASSED");
  fs.writeFileSync(path.join(OUT, "network-log.txt"), lines.join("\n") + "\n");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
