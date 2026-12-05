// Suite: Formspree delivery — success only on 2xx, failure keeps everything,
// honeypots, file validation, real file upload, and the slipper form id is never used.
const fs = require("fs");
const path = require("path");
const { catalogDom, harness, click, type, spyFormspree, flush, read, ROOT } = require("./helpers");
const t = harness("FORMSPREE SUITE");

function fillContact(win, doc) {
  type(win, doc.getElementById("cf-name"), "Claire");
  type(win, doc.getElementById("cf-email"), "claire@grandriviera.com");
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
    t.ok(doc.getElementById("cf-message").value === "TEST message to keep." && doc.getElementById("cf-name").value === "Claire", "500: entries intact");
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
    t.ok(sent.length === 1 && sent[0].fields._gotcha === "" && sent[0].fields.page !== undefined && sent[0].fields.subject === "HL Supply \u2014 Contact message from Claire" && sent[0].fields.form_type === "contact", "_gotcha present and empty, subject names the sender, form_type + page sent");
  }
  /* quote: failure keeps cart + file; oversize file blocked; success uploads */
  {
    const win = catalogDom("#/products/hats/fairway-golf-cap").window, doc = win.document;
    const sent = spyFormspree(win);
    type(win, doc.querySelector('[data-qty-for="fairway-golf-cap"]'), "300");
    click(win, doc.querySelector('[data-add="fairway-golf-cap"]'));
    click(win, [...doc.getElementById("hlToast").querySelectorAll("button")].find((b) => b.textContent === "View Quote"));
    await flush(); // let the hashchange render settle
    type(win, doc.getElementById("pd-name"), "Claire");
    type(win, doc.getElementById("pd-email"), "claire@grandriviera.com");
    type(win, doc.getElementById("pd-property"), "TEST Property");
    type(win, doc.getElementById("pd-phone"), "+1 212 555 0100");
    const sel = doc.getElementById("pd-propertyType"); sel.value = "Hotel / Resort"; sel.dispatchEvent(new win.Event("input", { bubbles: true }));
    type(win, doc.getElementById("pd-destination"), "New York, USA");
    type(win, doc.getElementById("pd-deliveryDate"), "2027-03-01");
    type(win, doc.getElementById("qline-notes-fairway-golf-cap"), "Left panel embroidery");
    type(win, doc.getElementById("pd-notes"), "Spring opening, tone on tone");
    click(win, doc.getElementById("btnPdf")); click(win, doc.getElementById("qdocClose"));
    const q = doc.getElementById("quoteMount");
    t.ok(doc.getElementById("q-website") && doc.getElementById("q-website").classList.contains("hp-field"), "quote form keeps the website honeypot");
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
    t.ok(q.textContent.includes("Your selections have been sent to your project lead.") && s.files.length === 1 && s.files[0].field === "logo" && s.files[0].name === "logo.svg" && s.fields.email === "claire@grandriviera.com" && /^HL Supply \u2014 Quote HLQ-/.test(s.fields.subject) && !("_subject" in s.fields) && s.fields.form_type === "quote" && /quantity: 300/i.test(s.fields.Items) && /Notes: Left panel embroidery/.test(s.fields.Items) && s.fields["Details notes"] === "Spring opening, tone on tone", "quote success: logo uploaded, and line notes plus project notes are in the payload");
    t.ok(!/Confirmation sent/i.test(q.textContent) && !/Project email/.test(q.textContent) && q.textContent.includes("We'll reply to") && q.textContent.includes("claire@grandriviera.com"), "quote success says we'll reply to the email and does not claim a confirmation was sent");
  }
  /* limits: never queue a file that would make the submission fail */
  {
    const HL = catalogDom("#/contact").window.HLLeads;
    const small = { name: "a.png", size: 100 };
    const queued = [];
    for (let i = 0; i < 10; i++) queued.push({ name: "f" + i + ".png", size: 10 });
    const eleventh = HL.takeFiles(queued, [{ name: "extra.png", size: 10 }]);
    t.ok(eleventh.files.length === 10 && eleventh.rejected && eleventh.rejected.reason === "too-many" && eleventh.rejected.html.includes("You can attach up to 10 files. Please remove a few, or send the rest to ") && eleventh.rejected.html.includes('href="mailto:info@hotelluxurysupply.com"'), "11th file is refused and not queued, with the file-count copy");
    const over = HL.takeFiles([], [{ name: "huge.png", size: 26 * 1024 * 1024 }, small]);
    t.ok(over.files.length === 1 && over.files[0].name === "a.png" && over.rejected.reason === "file-too-large", "oversize file is skipped; a smaller file in the same batch is kept");
    const chunk = { name: "c.bin", size: 20 * 1024 * 1024 };
    const total = HL.takeFiles([], [chunk, chunk, chunk, chunk, chunk]);
    t.ok(total.files.length === 4 && total.rejected.reason === "too-big" && total.rejected.html.includes("Together, these files are over 95 MB. Please remove one or two, or send the larger files to ") && total.rejected.html.includes('href="mailto:info@hotelluxurysupply.com"'), "combined files stay under the 95 MB request cap");
  }
  /* honeypots on the forms that did not used to carry one through: the catalog download */
  {
    const win = catalogDom("#/catalog").window, doc = win.document;
    const sent = spyFormspree(win);
    const downloads = []; win.HL_DOWNLOAD = (url) => downloads.push(url);
    t.ok(doc.getElementById("cat-website") && doc.getElementById("cat-website").classList.contains("hp-field"), "catalog form carries the website honeypot");
    type(win, doc.getElementById("cat-name"), "Bot");
    type(win, doc.getElementById("cat-email"), "bot@spam.test");
    doc.getElementById("cat-website").value = "http://spam.example";
    click(win, doc.getElementById("catSubmit"));
    await flush();
    t.ok(sent.length === 0 && !doc.getElementById("catalogSuccess").hidden, "catalog honeypot: success shown, nothing sent");
    const note = doc.querySelector("#catalogForm .qnote").textContent;
    t.ok(note.includes("A project lead may follow up") && note.includes("No newsletter") && !/confirmation sent|check your inbox|we've emailed/i.test(doc.getElementById("pageMount").textContent), "catalog form says a project lead may follow up and promises no email it does not send");
    // the two retired lookbook types still map to their form (functions/api/lead.js accepts them as well)
    await win.HLLeads.send("lookbook", { name: "Bot", email: "bot@spam.test", website: "http://spam.example" });
    await win.HLLeads.send("sample-kit", { name: "Bot", email: "bot@spam.test", website: "http://spam.example" });
    t.ok(sent.length === 0 && win.HLLeads.endpoint("lookbook") === "https://formspree.io/f/mvkaeeqe" && win.HLLeads.endpoint("sample-kit") === "https://formspree.io/f/mvkaeeqe", "retired lookbook types: honeypot sends nothing and both still map to Formspree");
  }
  {
    const win = catalogDom("#/contact").window, doc = win.document;
    win.eval(read("js/concierge-bell.js"));
    const sent = spyFormspree(win);
    type(win, doc.getElementById("cbellName"), "Bot");
    type(win, doc.getElementById("cbellEmail"), "bot@spam.test");
    type(win, doc.getElementById("cbellMessage"), "A note.");
    doc.getElementById("cbellWebsite").value = "http://spam.example";
    click(win, doc.querySelector(".cbell-submit"));
    await flush();
    t.ok(sent.length === 0 && doc.getElementById("cbellDrawer").classList.contains("is-sent"), "concierge honeypot: success shown, nothing sent");
  }
  {
    const win = catalogDom("#/contact").window;
    const sent = spyFormspree(win);
    await win.HLLeads.send("contact", { name: "Jane\r\nDoe", email: "jane@grandriviera.com", message: "Hello" });
    t.ok(sent[0].fields.subject === "HL Supply \u2014 Contact message from Jane Doe" && !/[\r\n]/.test(sent[0].fields.subject), "contact subject includes the sender name, with line breaks stripped");
    await win.HLLeads.send("concierge", { name: "Jane Doe", email: "jane@grandriviera.com", message: "Hello" });
    t.ok(sent[1].fields.subject === "HL Supply \u2014 Project lead request from Jane Doe", "project lead subject includes the sender name");
  }
  {
    const win = catalogDom("#/products/hats/fairway-golf-cap").window, doc = win.document;
    const sent = spyFormspree(win);
    click(win, doc.querySelector('[data-bespoke="fairway-golf-cap"]'));
    t.ok(doc.getElementById("bd-website"), "bespoke drawer has the website honeypot");
    type(win, doc.getElementById("bd-name"), "Claire");
    type(win, doc.getElementById("bd-email"), "p@g.com");
    type(win, doc.getElementById("bd-property"), "GR");
    doc.getElementById("bd-website").value = "http://spam.example";
    click(win, doc.getElementById("bdSubmit"));
    await flush();
    t.ok(sent.length === 0 && doc.getElementById("bdrBody").textContent.includes("has been sent"), "bespoke drawer honeypot: success shown, nothing sent");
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
  /* every lead type resolves to its Formspree form and never /api/lead */
  {
    const HL = catalogDom("#/contact").window.HLLeads;
    const expected = {
      quote: "https://formspree.io/f/xoedgglz",
      bespoke: "https://formspree.io/f/xoedgglz",
      mockup: "https://formspree.io/f/xoedgglz",
      contact: "https://formspree.io/f/mgakggzj",
      concierge: "https://formspree.io/f/mgakggzj",
      catalog: "https://formspree.io/f/mvkaeeqe",
      lookbook: "https://formspree.io/f/mvkaeeqe",
      "sample-kit": "https://formspree.io/f/mvkaeeqe"
    };
    Object.keys(expected).forEach((type) => {
      const url = HL.endpoint(type);
      t.ok(url === expected[type], type + " endpoint is " + expected[type] + " (got " + url + ")");
      t.ok(typeof url === "string" && !/\/api\/lead/.test(url), type + " endpoint is not /api/lead");
    });
    const code = read("js/leads.js").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    t.ok(!/\/api\/lead/.test(code), "leads.js executable code never references /api/lead");
    t.ok(HL.FORM_IDS.quote === "xoedgglz" && HL.FORM_IDS.bespoke === "xoedgglz" && HL.FORM_IDS.mockup === "xoedgglz" && HL.FORM_IDS.contact === "mgakggzj", "FORM_IDS maps quote, bespoke, mockup, and contact");
  }
})().then(() => t.done()).catch((e) => { console.error(e); process.exit(1); });
