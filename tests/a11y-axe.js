// Opt-in axe pass: npm run test:a11y
// Not part of npm test. puppeteer-core and @axe-core/puppeteer are not project
// dependencies; install them locally if you want this script. Exits 0 with a
// skip note when those packages or Chrome/Chromium are missing.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { serve } = require("../scripts/serve");

const ROOT = path.join(__dirname, "..");
const DIST = path.join(ROOT, "dist");
const OUT = process.env.A11Y_OUT_DIR || path.join(os.tmpdir(), "hl-a11y");
let ORIGIN = "";
let AxePuppeteer = null;

const PAGES = [
  ["/", "home"],
  ["/quote/", "quote"],
  ["/contact/", "contact"],
  ["/bespoke/", "bespoke"],
  ["/products/bags/", "bags"],
  ["/products/bags/signature-tote/", "product"],
  ["/guides/custom-hotel-flip-flops/", "guide"],
  ["/accessibility/", "accessibility"]
];

const QUOTE_STATE = JSON.stringify({
  items: [{ slug: "signature-tote", quantity: 200, notes: "", addedAt: 1 }],
  details: {}
});

function log(msg) { console.log(msg); }

function findChrome() {
  const named = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "chrome"];
  const fromEnv = [process.env.CHROME_PATH, process.env.PUPPETEER_EXECUTABLE_PATH].filter(Boolean);
  const fromPath = String(process.env.PATH || "").split(path.delimiter).filter(Boolean).flatMap((dir) => named.map((n) => path.join(dir, n)));
  const list = fromEnv.concat(fromPath);
  for (let i = 0; i < list.length; i++) {
    try { if (list[i] && fs.statSync(list[i]).isFile()) return list[i]; } catch (e) { /* missing */ }
  }
  return "";
}

function loadBrowser() {
  let puppeteer;
  let axe;
  try { puppeteer = require("puppeteer-core"); }
  catch (e) {
    console.log("skipped: puppeteer-core is not installed. For the opt-in axe pass: npm install --no-save puppeteer-core @axe-core/puppeteer");
    return null;
  }
  try { axe = require("@axe-core/puppeteer"); }
  catch (e) {
    console.log("skipped: @axe-core/puppeteer is not installed. For the opt-in axe pass: npm install --no-save puppeteer-core @axe-core/puppeteer");
    return null;
  }
  return { puppeteer: puppeteer, AxePuppeteer: axe.AxePuppeteer || axe };
}

async function axePage(browser, url) {
  const page = await browser.newPage();
  const failures = [];
  for (const width of [1280, 390]) {
    await page.setViewport({ width, height: width === 390 ? 844 : 900 });
    await page.goto(ORIGIN + url, { waitUntil: "networkidle0", timeout: 60000 });
    // The homepage fades category cards in. Measure the settled, fully opaque state.
    await page.evaluate(() => {
      document.querySelectorAll(".will-reveal").forEach((el) => el.classList.add("is-inview"));
    });
    await new Promise((r) => setTimeout(r, 700));
    const results = await new AxePuppeteer(page).analyze();
    const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    bad.forEach((v) => {
      const nodes = v.nodes.slice(0, 5).map((n) => n.target.join(" ")).join("; ");
      failures.push(url + " @" + width + " [" + v.impact + "] " + v.id + ": " + v.help + (nodes ? " — " + nodes : ""));
    });
  }
  await page.close();
  return failures;
}

async function tabSequence(page, steps) {
  const seen = [];
  for (let i = 0; i < steps; i++) {
    await page.keyboard.press("Tab");
    const info = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el) return null;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        tag: el.tagName.toLowerCase(),
        id: el.id || "",
        className: String(el.className || "").slice(0, 80),
        text: (el.innerText || el.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim().slice(0, 80),
        off: cs.transform !== "none" && cs.transform.indexOf("matrix(1, 0, 0, 1, 0, -") === 0,
        top: Math.round(r.top),
        width: Math.round(r.width),
        height: Math.round(r.height),
        bg: cs.backgroundColor,
        color: cs.color
      };
    });
    seen.push(info);
  }
  return seen;
}

async function shootSkip(page, filename) {
  await page.keyboard.press("Tab");
  const box = await page.evaluate(() => {
    const el = document.activeElement;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return {
      isSkip: el.classList && el.classList.contains("skip-link"),
      text: (el.textContent || "").trim(),
      top: r.top,
      height: r.height,
      width: r.width,
      bg: cs.backgroundColor,
      color: cs.color
    };
  });
  await page.screenshot({ path: path.join(OUT, filename) });
  return box;
}

async function shootQuoteError(page, filename) {
  await page.evaluateOnNewDocument((state) => {
    try { localStorage.setItem("hl_quote_v2", state); } catch (e) { /* ignore */ }
  }, QUOTE_STATE);
  await page.goto(ORIGIN + "/quote/", { waitUntil: "networkidle0", timeout: 60000 });
  await page.waitForSelector("#btnPdf", { timeout: 10000 });
  await page.click("#btnPdf");
  await page.waitForSelector("#pdError:not([hidden])", { timeout: 5000 });
  const state = await page.evaluate(() => {
    const err = document.getElementById("pdError");
    const name = document.getElementById("pd-name");
    return {
      text: err ? err.textContent : "",
      invalid: name && name.getAttribute("aria-invalid"),
      focused: document.activeElement && document.activeElement.id
    };
  });
  await page.evaluate(() => {
    const header = document.getElementById("header");
    if (header) header.style.position = "relative";
    const name = document.getElementById("pd-name");
    if (name && name.scrollIntoView) name.scrollIntoView({ block: "center" });
  });
  const card = await page.evaluateHandle(() => document.getElementById("pdError").closest("section"));
  await card.asElement().screenshot({ path: path.join(OUT, filename) });
  await card.dispose();
  return state;
}

(async () => {
  const chrome = findChrome();
  if (!chrome) {
    console.log("skipped: no Chrome");
    process.exit(0);
  }
  const libs = loadBrowser();
  if (!libs) process.exit(0);
  AxePuppeteer = libs.AxePuppeteer;
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve(DIST, 0);
  ORIGIN = "http://127.0.0.1:" + server.address().port;
  const browser = await libs.puppeteer.launch({
    executablePath: chrome,
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"]
  });
  let failed = 0;
  try {
    const axeFailures = [];
    for (const [url] of PAGES) {
      log("axe " + url);
      const found = await axePage(browser, url);
      found.forEach((line) => { axeFailures.push(line); log("FAIL: " + line); });
    }
    if (axeFailures.length) failed += axeFailures.length;
    else log("axe: no serious or critical violations on " + PAGES.length + " pages at 1280 and 390");

    const home = await browser.newPage();
    await home.setViewport({ width: 1280, height: 900 });
    await home.goto(ORIGIN + "/", { waitUntil: "networkidle0", timeout: 60000 });
    const before = await home.evaluate(() => {
      const el = document.querySelector(".skip-link");
      const r = el.getBoundingClientRect();
      return { top: r.top, height: r.height };
    });
    if (!(before.top + before.height <= 2)) {
      failed++;
      log("FAIL: skip link is visible before it is focused (top " + before.top + ")");
    }
    const skipDesktop = await shootSkip(home, "a11y-skip-link-desktop.png");
    if (!skipDesktop.isSkip || skipDesktop.text !== "Skip to main content" || skipDesktop.top < 0 || skipDesktop.height < 24) {
      failed++;
      log("FAIL: desktop skip link focus state " + JSON.stringify(skipDesktop));
    } else log("keyboard: desktop first Tab is the skip link");
    const homeTabs = await tabSequence(home, 12);
    fs.writeFileSync(path.join(OUT, "a11y-keyboard-home.txt"), ["first-tab " + JSON.stringify(skipDesktop), ...homeTabs.map((s) => JSON.stringify(s))].join("\n") + "\n");
    await home.setViewport({ width: 390, height: 844 });
    await home.goto(ORIGIN + "/", { waitUntil: "networkidle0", timeout: 60000 });
    const skipMobile = await shootSkip(home, "a11y-skip-link-mobile.png");
    if (!skipMobile.isSkip || skipMobile.height < 24 || skipMobile.top < 0) {
      failed++;
      log("FAIL: mobile skip link focus state " + JSON.stringify(skipMobile));
    } else log("keyboard: mobile first Tab is the skip link");
    await home.close();

    const quote = await browser.newPage();
    await quote.setViewport({ width: 1280, height: 900 });
    await quote.evaluateOnNewDocument((state) => {
      try { localStorage.setItem("hl_quote_v2", state); } catch (e) { /* ignore */ }
    }, QUOTE_STATE);
    await quote.goto(ORIGIN + "/quote/", { waitUntil: "networkidle0", timeout: 60000 });
    await quote.waitForSelector("#btnPdf", { timeout: 10000 });
    const quoteTabs = await tabSequence(quote, 18);
    if (!quoteTabs[0] || quoteTabs[0].className.indexOf("skip-link") === -1) {
      failed++;
      log("FAIL: first Tab on /quote/ was not the skip link: " + JSON.stringify(quoteTabs[0]));
    } else log("keyboard: first Tab on /quote/ is the skip link");
    const errDesktop = await shootQuoteError(quote, "a11y-quote-error-desktop.png");
    if (!/Name/.test(errDesktop.text) || errDesktop.invalid !== "true" || errDesktop.focused !== "pd-name") {
      failed++;
      log("FAIL: desktop quote error state " + JSON.stringify(errDesktop));
    } else log("keyboard: desktop quote error names fields and focuses #pd-name");
    fs.writeFileSync(path.join(OUT, "a11y-keyboard-quote.txt"), ["tabs-from-top", ...quoteTabs.map((s) => JSON.stringify(s)), "error " + JSON.stringify(errDesktop)].join("\n") + "\n");
    await quote.setViewport({ width: 390, height: 844 });
    const errMobile = await shootQuoteError(quote, "a11y-quote-error-mobile.png");
    if (!/Email/.test(errMobile.text) || errMobile.focused !== "pd-name") {
      failed++;
      log("FAIL: mobile quote error state " + JSON.stringify(errMobile));
    } else     log("keyboard: mobile quote error focuses #pd-name");
    await quote.close();

    const contact = await browser.newPage();
    await contact.setViewport({ width: 1280, height: 800 });
    await contact.evaluateOnNewDocument(() => { try { localStorage.removeItem("hl_quote_v2"); } catch (e) { /* ignore */ } });
    await contact.goto(ORIGIN + "/contact/", { waitUntil: "networkidle0", timeout: 60000 });
    const obscured = await contact.evaluate(() => {
      const input = document.getElementById("cf-name");
      input.focus();
      const field = input.getBoundingClientRect();
      const header = document.getElementById("header").getBoundingClientRect();
      return { fieldTop: field.top, fieldBottom: field.bottom, headerBottom: header.bottom };
    });
    if (obscured.fieldTop < obscured.headerBottom - 1) {
      failed++;
      log("FAIL: contact name is covered by the header " + JSON.stringify(obscured));
    } else log("keyboard: contact name sits below the header at 1280x800");
    await contact.screenshot({ path: path.join(OUT, "a11y-contact-focus-1280.png") });
    await contact.close();
  } finally {
    await browser.close();
    server.close();
  }
  if (failed) {
    log("\nA11Y AXE: " + failed + " FAILURES");
    process.exit(1);
  }
  log("\nA11Y AXE: ALL PASSED");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
