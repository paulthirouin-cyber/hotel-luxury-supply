// Suite: Formspree delivery — success only on 2xx, failure keeps everything,
// honeypots, file validation, real file upload, and the slipper form id is never used.
const fs = require("fs");
const path = require("path");
const { catalogDom, harness, click, type, spyFormspree, flush, read, ROOT } = require("./helpers");
const t = harness("FORMSPREE SUITE");

function fillContact(win, doc) {
  type(win, doc.getElementById("cf-name"), "Paul");
  type(win, doc.getElementById("cf-email"), "paul@grandriviera.com");
  type(win, doc.getElementById("cf-message"), "TEST message to keep.");
}

(async () => {
  /* contact: server error, then network error, then success on retry — entries stay */
  {
    const win = catalogDom("#/contact").window, doc = win.document;
    const sent = spyFormspree(win);
    fillContact(win, doc);
    sent.mode = "500";
    click(win, doc.getElementById("cfSubmit"));
    await flush();
    const err = doc.getElementById("cfError"), btn = doc.getElementById("cfSubmit");
    t.ok(doc.getElementById("contactSuccess").hidden && !doc.getElementById("contactForm").hidden, "500: no success state");
    t.ok(!err.hidden && err.textContent.includes("Your request didn't reach us. Please try again in a moment, or write to us at info@hotelluxurysupply.com") && err.textContent.includes("Everything you entered is still here.") && err.querySelector('a[href="mailto:info@hotelluxurysupply.com"]'), "500: failure copy + mailto link");
    t.ok(!/!/.test(err.textContent), "failure copy has no exclamation marks");
    t.ok(doc.getElementById("cf-message").value === "TEST message to keep." && doc.getElementById("cf-name").value === "Paul", "500: entries intact");
    t.ok(!btn.disabled && btn.textContent !== "Sending\u2026", "500: button restored");
    sent.mode = "network";
    click(win, btn); await flush();
    t.ok(!err.hidden && doc.getElementById("contactSuccess").hidden, "network error: failure state");
    sent.mode = "ok";
    click(win, btn); await flush();
    t.ok(!doc.getElementById("contactSuccess").hidden && err.hidden && sent.length === 3, "retry succeeds and clears the error");
  }
  /* honeypots */
  {
    const win = catalogDom("#/contact").window, doc = win.document;
    const sent = spyFormspree(win);
    fillContact(win, doc);
    const hp = doc.querySelector('input[name="website"]'); if (hp) hp.value = "http://spam.example";
    click(win, doc.getElementById("cfSubmit")); await flush();
    t.ok(hp && sent.length === 0, "filled website honeypot: nothing is sent");
    hp.value = "";
    click(win, doc.getElementById("cfSubmit")); await flush();
    t.ok(sent.length === 1 && sent[0].fields._gotcha === "" && sent[0].fields.page !== undefined && sent[0].fields.subject && sent[0].fields.form_type === "contact", "_gotcha present and empty, subject + form_type + page sent");
  }
  /* quote: failure keeps cart + file; oversize file blocked; success uploads */
  {
    const win = catalogDom("#/products/hats/fairway-golf-cap").window, doc = win.document;
    const sent = spyFormspree(win);
    type(win, doc.querySelector('[data-qty-for="fairway-golf-cap"]'), "300");
    click(win, doc.querySelector('[data-add="fairway-golf-cap"]'));
    click(win, [...doc.getElementById("hlToast").querySelectorAll("button")].find((b) => b.textContent === "View Quote"));
    await flush(); // let the hashchange render settle
    type(win, doc.getElementById("pd-name"), "Paul");
    type(win, doc.getElementById("pd-email"), "paul@grandriviera.com");
    type(win, doc.getElementById("pd-property"), "TEST Property");
    type(win, doc.getElementById("pd-phone"), "+1 212 555 0100");
    const sel = doc.getElementById("pd-propertyType"); sel.value = "Hotel / Resort"; sel.dispatchEvent(new win.Event("input", { bubbles: true }));
    type(win, doc.getElementById("pd-destination"), "New York, USA");
    type(win, doc.getElementById("pd-deliveryDate"), "2027-03-01");
    click(win, doc.getElementById("btnPdf")); click(win, doc.getElementById("qdocClose"));
    const q = doc.getElementById("quoteMount");
    const fi = doc.getElementById("logoInput");
    const big = new win.File(["x"], "huge.png"); Object.defineProperty(big, "size", { value: 26 * 1024 * 1024 });
    Object.defineProperty(fi, "files", { configurable: true, value: [big] });
    fi.dispatchEvent(new win.Event("change", { bubbles: true }));
    t.ok(sent.length === 0 && !doc.getElementById("upError").hidden && /This file is over 25 MB\. Please upload a smaller version, or send it to info@hotelluxurysupply\.com after you submit\./.test(doc.getElementById("upError").textContent), "oversize logo: Copy Director message shown at selection, not queued, nothing sent");
    const ok = new win.File(["<svg/>"], "logo.svg", { type: "image/svg+xml" });
    Object.defineProperty(fi, "files", { configurable: true, value: [ok] });
    fi.dispatchEvent(new win.Event("change", { bubbles: true }));
    sent.mode = "500";
    click(win, doc.getElementById("btnSubmit")); await flush();
    t.ok(sent.length === 1 && !q.textContent.includes("Your selections have been sent") && q.textContent.includes("Fairway Golf Cap") && doc.getElementById("pd-property").value === "TEST Property", "quote 500: cart + fields intact, no success");
    t.ok(/didn't reach us/.test(doc.getElementById("upError").textContent), "quote 500: failure message shown");
    sent.mode = "ok";
    click(win, doc.getElementById("btnSubmit")); await flush();
    const s = sent[1];
    t.ok(q.textContent.includes("Your selections have been sent to the concierge.") && s.files.length === 1 && s.files[0].field === "logo" && s.files[0].name === "logo.svg" && s.fields.email === "paul@grandriviera.com" && /^HL Supply \u2014 Quote HLQ-/.test(s.fields.subject) && s.fields.form_type === "quote" && /quantity: 300/i.test(s.fields.Items), "quote success: logo uploaded as a file, email/subject/form_type/items present");
  }
  /* the slipper form must never appear */
  {
    const bad = [];
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
      if (e.name === "node_modules" || e.name === ".git") return;
      const f = path.join(d, e.name);
      if (e.isDirectory()) return walk(f);
      if (/\.(js|html|css|json|md)$/.test(e.name) && !/tests[\\/]formspree\.test\.js$/.test(f) && fs.readFileSync(f, "utf8").includes("xjgdzjoo")) bad.push(f);
    });
    walk(ROOT);
    t.ok(bad.length === 0, "slipper form id never referenced: " + bad.join(","));
    const L = read("js/leads.js");
    t.ok(["xoedgglz", "mgakggzj", "mvkaeeqe"].every((id) => L.includes(id)), "all three Formspree ids configured");
  }
})().then(() => t.done()).catch((e) => { console.error(e); process.exit(1); });
