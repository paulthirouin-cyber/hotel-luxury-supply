// Suite 2: end-to-end flows — Quote Cart (gated PDF, logo-gated submit),
// Bespoke page + drawers, and the built single-file preview under a
// frozen-location sandbox (artifact-viewer conditions) when it exists.
const fs = require("fs");
const path = require("path");
const { catalogDom, previewDom, harness, click, type, spyFormspree, flush } = require("./helpers");

const t = harness("FLOWS SUITE");
(async () => {

// capture every lead POST made during the flows
function leadSpy(win) { return spyFormspree(win); }

/* ================= Quote Cart E2E ================= */
{
  const dom = catalogDom("#/products/hats/fairway-golf-cap");
  const win = dom.window, doc = win.document;
  const leads = leadSpy(win);
  const events = []; win.plausible = (n, o) => events.push([n, o]);
  type(win, doc.querySelector('[data-qty-for="fairway-golf-cap"]'), "300");
  type(win, doc.getElementById("notes-fairway-golf-cap"), "Club logo left panel");
  click(win, doc.querySelector('[data-add="fairway-golf-cap"]'));
  const toast = doc.getElementById("hlToast");
  t.ok([...toast.querySelectorAll("button")].some((b) => b.textContent === "View Quote"), "toast View Quote action");
  click(win, [...toast.querySelectorAll("button")].find((b) => b.textContent === "View Quote"));
  const q = doc.getElementById("quoteMount");
  t.ok(!doc.getElementById("viewQuote").hidden && q.textContent.includes("Quote Cart"), "quote cart opens");
  t.ok(q.querySelector(".qline img.ph__img"), "line item shows catalog photo");
  const qm = q.querySelector(".qline__media");
  t.ok(qm.classList.contains("ph--flat") && !qm.querySelector(".ph__art"), "flat cutout keeps its grey box in the quote line (no tinted frame)");
  t.ok(q.textContent.includes("Club logo left panel"), "notes carried");
  t.ok(q.textContent.includes("250+ units"), "active tier for qty 300");
  // edit + MOQ
  const qQty = doc.getElementById("qline-qty-fairway-golf-cap");
  type(win, qQty, "40");
  t.ok(qQty.value === "40", "typing 40 does not rewrite the quote quantity");
  t.ok(q.querySelector('[data-qty-note="fairway-golf-cap"]').textContent === "Minimum order is 100 units.", "clamp note in cart");
  t.ok(q.querySelector('[data-qty-step="-1"]').disabled, "quote decrement disabled at the minimum");
  qQty.dispatchEvent(new win.Event("focusout", { bubbles: true }));
  t.ok(qQty.value === "100", "blur clamps the quote quantity to the minimum");
  type(win, qQty, "600");
  t.ok(q.querySelector('[data-qty-note="fairway-golf-cap"]').hidden, "clamp note clears above the minimum");
  qQty.dispatchEvent(new win.Event("focusout", { bubbles: true }));
  // PDF gated
  click(win, doc.getElementById("btnPdf"));
  t.ok(!doc.getElementById("pdError").hidden, "PDF blocked without details");
  type(win, doc.getElementById("pd-name"), "Claire Laurent");
  type(win, doc.getElementById("pd-email"), "claire@grandriviera.com");
  type(win, doc.getElementById("pd-phone"), "+1 212 555 0100");
  type(win, doc.getElementById("pd-property"), "Grand Riviera Hotel");
  const sel = doc.getElementById("pd-propertyType"); sel.value = "Hotel / Resort";
  sel.dispatchEvent(new win.Event("input", { bubbles: true }));
  type(win, doc.getElementById("pd-destination"), "New York, USA");
  type(win, doc.getElementById("pd-deliveryDate"), "2027-03-01");
  click(win, doc.getElementById("btnPdf"));
  const qdoc = doc.getElementById("hlQuoteDoc");
  t.ok(qdoc && /HLQ-\d{4}-\d{4}/.test(qdoc.textContent), "quote doc + HLQ ref");
  t.ok(qdoc.textContent.includes("The Fairway Golf Cap") && qdoc.textContent.includes("hotelluxurysupply.com"), "doc content + real contact");
  click(win, doc.getElementById("qdocClose"));
  t.ok(q.textContent.includes("Add your logo now or send it later"), "logo upload is optional");
  click(win, doc.getElementById("btnSubmit"));
  await flush();
  t.ok(q.textContent.includes("Your selections have been sent to your project lead."), "quote success without a logo");
  t.ok(/HLQ-\d{4}-\d{4}/.test(q.textContent) && q.textContent.includes("To be sent later"), "success ref, logo can follow");
  t.ok(!/Checkout|Payment|Buy Now/i.test(q.textContent), "no checkout language");
  t.ok(leads.length === 1 && leads[0].type === "quote" && leads[0].url === "https://formspree.io/f/xoedgglz" && /^HLQ-/.test(leads[0].fields.reference) && /H-005/.test(leads[0].fields.Items) && /quantity: 600/i.test(leads[0].fields.Items) && /^HL Supply \u2014 Quote HLQ-/.test(leads[0].fields.subject), "quote submit -> Formspree POST with ref, subject + readable cart lines");
  const names = events.map((e) => e[0]);
  t.ok(names[0] === "Add to Quote" && events[0][1].props.product === "fairway-golf-cap" && names.includes("Instant Quote PDF") && names.includes("Quote Submit"), "analytics: Add to Quote → Instant Quote PDF → Quote Submit events (" + names.join(",") + ")");
}
{
  // analytics is a no-op without a provider: the same flow must not throw
  const dom = catalogDom("#/products/hats/fairway-golf-cap"); const win = dom.window, doc = win.document;
  delete win.plausible;
  click(win, doc.querySelector('[data-add="fairway-golf-cap"]'));
  t.ok(doc.getElementById("quoteCount").textContent === "1", "analytics: tracking without a provider is a silent no-op");
}
{
  // PDF and submit stay blocked while a line is under its minimum,
  // even if the buttons are re-enabled by hand.
  const dom = catalogDom("#/quote");
  const win = dom.window, doc = win.document;
  win.HLQuote.add("marquis-bottle", 200);
  win.HLQuote.items()[0].quantity = 150;
  win.HLQuotePage.render();
  const q = doc.getElementById("quoteMount");
  const pdf = doc.getElementById("btnPdf");
  const submit = doc.getElementById("btnSubmit");
  t.ok(pdf.disabled && submit.disabled && !doc.getElementById("qtyGate").hidden, "pdf and submit disabled while a line is below its minimum");
  t.ok(q.textContent.includes("Minimum order for this item is 200 units."), "below-minimum line still explains the minimum");
  pdf.disabled = false;
  submit.disabled = false;
  click(win, pdf);
  t.ok(!doc.getElementById("hlQuoteDoc") && doc.getElementById("pdError").textContent.includes("minimum order"), "pdf handler refuses a below-minimum line");
  click(win, submit);
  t.ok(!q.textContent.includes("Your selections have been sent") && doc.getElementById("upError").textContent.includes("minimum order"), "submit handler refuses a below-minimum line");
  win.HLQuote.updateQty("marquis-bottle", 200);
  win.HLQuotePage.render();
  t.ok(!doc.getElementById("btnPdf").disabled && !doc.getElementById("btnSubmit").disabled, "pdf and submit enable once every line meets its minimum");
}

/* ================= Bespoke E2E ================= */
{
  const dom = catalogDom("#/bespoke");
  const win = dom.window, doc = win.document;
  const leads = leadSpy(win);
  const events = []; win.plausible = (n, o) => events.push([n, o]);
  const bm = doc.getElementById("bespokeMount");
  t.ok(bm.querySelector("h1").textContent === "Bespoke Hotel Products and Custom Hotel Supplies" && bm.querySelectorAll(".bcap").length === 8, "bespoke page renders");
  click(win, doc.getElementById("bfSubmit"));
  t.ok(!doc.getElementById("bfError").hidden, "bespoke form validates");
  type(win, doc.getElementById("bf-name"), "Claire");
  type(win, doc.getElementById("bf-email"), "claire@grandriviera.com");
  type(win, doc.getElementById("bf-property"), "Grand Riviera");
  const pt = doc.getElementById("bf-projectType"); pt.value = "Develop a new custom product"; pt.dispatchEvent(new win.Event("input", { bubbles: true }));
  const pc = doc.getElementById("bf-category"); pc.value = "Bags"; pc.dispatchEvent(new win.Event("input", { bubbles: true }));
  type(win, doc.getElementById("bf-quantity"), "500");
  type(win, doc.getElementById("bf-notes"), "Private-label arrival tote.");
  click(win, doc.getElementById("bfSubmit"));
  await flush();
  t.ok(/HLB-\d{4}-\d{4}/.test(bm.textContent), "bespoke success + HLB ref");
  t.ok(leads.length === 1 && leads[0].type === "bespoke" && leads[0].url === "https://formspree.io/f/xoedgglz" && /^HLB-/.test(leads[0].fields.reference), "bespoke submit -> Formspree POST");
  t.ok(events.length === 1 && events[0][0] === "Bespoke Submit", "analytics: Bespoke Submit event");
}
{
  // product drawers
  const dom = catalogDom("#/products/hats/fairway-golf-cap");
  const win = dom.window, doc = win.document;
  const leads = leadSpy(win);
  click(win, doc.querySelector('[data-bespoke="fairway-golf-cap"]'));
  const drawer = doc.getElementById("bdrDrawer");
  t.ok(drawer && !drawer.hidden && doc.getElementById("bdrSub").textContent.includes("The Fairway Golf Cap"), "bespoke drawer opens with product context");
  t.ok(drawer.textContent.includes("H-005"), "drawer shows ref");
  type(win, doc.getElementById("bd-name"), "Claire");
  type(win, doc.getElementById("bd-email"), "p@g.com");
  type(win, doc.getElementById("bd-property"), "GR");
  click(win, doc.getElementById("bdSubmit"));
  await flush();
  t.ok(drawer.textContent.includes("Your bespoke inquiry for The Fairway Golf Cap"), "bespoke drawer success");
  click(win, doc.getElementById("bdrDone"));
  click(win, doc.querySelector('[data-mockup="fairway-golf-cap"]'));
  type(win, doc.getElementById("bd-name"), "Claire");
  type(win, doc.getElementById("bd-email"), "p@g.com");
  type(win, doc.getElementById("bd-property"), "GR");
  type(win, doc.getElementById("bd-quantity"), "250");
  type(win, doc.getElementById("bd-notes"), "Left panel.");
  t.ok(drawer.textContent.includes("Add your logo now or send it later"), "mockup logo is optional");
  click(win, doc.getElementById("bdSubmit"));
  await flush();
  t.ok(drawer.textContent.includes("Your mockup request for The Fairway Golf Cap has been sent."), "mockup success without a logo");
  t.ok(leads.length === 2 && leads[0].type === "bespoke" && leads[1].type === "mockup" && leads.every((l) => l.url === "https://formspree.io/f/xoedgglz"), "drawer submits -> bespoke + mockup Formspree POSTs");
}

/* ================= Preview click-through (frozen hash) ================= */
{
  const previewPath = process.env.HL_PREVIEW || path.join(__dirname, "..", "dist-preview", "hl-supply-preview.html");
  if (!fs.existsSync(previewPath)) {
    console.log("(preview file not built — skipping sandbox click-through)");
  } else {
    const dom = previewDom(previewPath);
    const win = dom.window, doc = win.document;
    const homeView = doc.querySelector('[data-pv="home"]');
    t.ok(!homeView.hidden, "preview starts on homepage");
    t.ok(doc.querySelector(".hero__img") && doc.querySelector(".hero__img").getAttribute("src").startsWith("data:image"), "preview hero image embedded");
    click(win, [...doc.querySelectorAll("#atelierGrid a")].find((a) => a.getAttribute("href").includes("/hats")));
    t.ok(homeView.hidden && !doc.getElementById("viewCategory").hidden, "homepage Hats card -> category (no hash needed)");
    const grid = doc.getElementById("categoryGrid");
    t.ok(grid.querySelectorAll(".pcard").length === 6, "6 hats listed");
    t.ok(grid.querySelector('.pcard img.ph__img') && grid.querySelector('.pcard img.ph__img').getAttribute("src").startsWith("data:image"), "preview product photos embedded");
    click(win, [...grid.querySelectorAll(".pcard")].find((c) => c.textContent.includes("Riviera Bucket Hat")).querySelector("a.tlink"));
    const pd = doc.getElementById("productDetail");
    t.ok(pd.querySelector("h1").textContent === "The Riviera Bucket Hat", "bucket hat page");
    const subs = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data/product-subheadings.json"), "utf8"));
    t.ok(pd.querySelector("p.pd__subhead").textContent === subs.products["riviera-bucket-hat"].subheading && pd.querySelectorAll("h1").length === 1, "bucket hat subheading under the one h1");
    t.ok(pd.querySelectorAll(".pt-tier").length === 5 && pd.textContent.includes("H-002"), "pricing + specs");
    type(win, pd.querySelector('[data-qty-for="riviera-bucket-hat"]'), "300");
    const act = pd.querySelector(".pt-tier.is-active .pt-tier__qty");
    t.ok(act && act.textContent === "250", "qty 300 -> 250 tier in preview");
    click(win, doc.querySelector(".header .wordmark"));
    t.ok(!homeView.hidden, "wordmark returns home");
  }
}

})().then(() => t.done()).catch((e) => { console.error(e); process.exit(1); });
