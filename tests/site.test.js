// Suite 1: data integrity, catalog imagery, every view renders,
// full link audit, pricing interactions, routing, not-found, overlay guard.
const fs = require("fs");
const path = require("path");
const { read, exists, catalogDom, homeDom, data, harness, click, type, spyFormspree, flush, ROOT } = require("./helpers");

const t = harness("SITE SUITE");
(async () => {
const { CATS, PRODS, COLS, ALL_CATS, ALL_PRODS } = data();
const COPY = JSON.parse(read("data/catalog-copy.json"));
const SUBS = JSON.parse(read("data/product-subheadings.json"));
const catSlugs = new Set(CATS.map((c) => c.slug));
const colSlugs = new Set(COLS.map((c) => c.slug));
const prodBy = Object.fromEntries(ALL_PRODS.map((p) => [p.slug, p]));
const PAGE_SLUGS = ["about", "process", "contact", "catalog", "privacy", "terms", "cookie-policy", "disclaimers", "accessibility", "refund-return-policy"];

/* ---------- 1. data integrity (catalog as source of truth) ---------- */
t.ok(ALL_PRODS.length === 45, "45 products in the data");
t.ok(ALL_CATS.length === 8, "8 categories in the data");
t.ok(CATS.length === 7 && PRODS.length === 39 && ALL_CATS.find((c) => c.slug === "pets").comingSoon, "pets is coming soon: 7 live categories, 39 live products");
{
  const banned = ["Four Seasons", "Relais", "Chateaux", "Châteaux", "Conrad", "Montage", "Loews", "The Ned", "Coupa", "Chanler", "Half Moon", "KFAS", "Wailea", "Maui", "Oahu", "O\u2019ahu", "Lanai", "Palm Beach", "Fraser", "Fairmont", "Anguilla", "China"];
  const blob = JSON.stringify(COPY).toLowerCase();
  banned.forEach((name) => t.ok(!blob.includes(name.toLowerCase()), "catalog copy has no " + name));
  t.ok(!/\[NEEDS OWNER\]/i.test(blob) && !/4[\u2013-]6/.test(blob), "catalog copy has no [NEEDS OWNER] marker or blanket 4–6 week lead time");
  t.ok(!/kids-amenities|woven pouch|hand-woven vegan leather pouch/i.test(blob), "catalog copy has no kids-amenities or pouch product");
  t.ok(Object.keys(COPY.categories).length === 7 && Object.keys(COPY.products).length === 39, "catalog copy is the 7 categories and 39 products");
  const faqTotal = Object.keys(COPY.faqs).reduce((n, key) => n + COPY.faqs[key].length, 0);
  t.ok(faqTotal === 49, "catalog copy ships 49 FAQs (" + faqTotal + ")");
  const seo = require("../js/seo-copy");
  t.ok(seo.pages["/products/bags/"].description === "Custom hotel tote bags and resort beach bags in cotton canvas, hand-woven vegan leather and stripes, with your logo. Starts at 200 units.", "bags meta names your logo, without a blanket lead time");
  const flopMeta = seo.pages["/products/flip-flops/"].description;
  t.ok(flopMeta.length <= 155 && /500 pairs/.test(flopMeta) && !/units/.test(flopMeta), "flip-flops meta says pairs and stays within 155 (" + flopMeta.length + ")");
  t.ok(/500 pairs/.test(COPY.categories["flip-flops"].intro) && !/units/.test(COPY.categories["flip-flops"].intro), "flip-flops intro says pairs");
  t.ok(COPY.faqs["flip-flops"].every((f) => !/units/.test(f.a + f.q)) && /500 pairs/.test(COPY.faqs["flip-flops"].map((f) => f.a).join(" ")), "flip-flops FAQs say pairs, not units");
  t.ok(PRODS.filter((p) => p.category === "flip-flops").every((p) => p.unitLabel === "units" && p.moq === 500), "flip-flop label stays units and the minimum stays 500");
  t.ok(PRODS.filter((p) => p.category === "slippers").every((p) => p.unitLabel === "pairs"), "slippers use the pairs label");
  function isWovenTote(p) {
    const tote = p.category === "bags" || /tote/i.test(p.name || "") || /tote/i.test(p.type || "") || /tote/i.test(p.slug || "");
    const woven = /woven/i.test([p.name, p.type, p.material, p.slug].join(" "));
    return tote && woven;
  }
  const wovenTotes = ALL_PRODS.filter(isWovenTote);
  t.ok(wovenTotes.length === 1 && wovenTotes[0].slug === "atelier-woven-tote", "the Atelier is the only woven tote");
  t.ok(ALL_PRODS.every((p) => (p.specifications.find((s) => s.label === "Lead time") || {}).value === (isWovenTote(p) ? "About 60 days" : "20 to 30 days")), "every product spec lead time is 20 to 30 days, or About 60 days for a woven tote");
  PRODS.forEach((p) => {
    const page = seo.pages["/products/" + p.category + "/" + p.slug + "/"];
    if (!page || !page.title) return;
    t.ok(page.title.length <= 60 && / \| Hotel Luxury Supply$/.test(page.title), p.slug + " SEO title is within 60 (" + page.title.length + ")");
  });
}
const COUNTS = { bags: 8, hats: 6, bottles: 4, "flip-flops": 4, "leather-goods": 6, slippers: 4, accessories: 7, pets: 6 };
// draft pieces (no catalog photography yet) render the designed tint placeholder instead of a photo
const DRAFT_CATS = new Set(["pets"]);
for (const [slug, n] of Object.entries(COUNTS)) {
  t.ok(ALL_PRODS.filter((p) => p.category === slug).length === n, `${slug} has ${n} products`);
}
for (const p of ALL_PRODS) {
  t.ok(typeof p.moq === "number" && p.tiers.length >= 1, `${p.slug}: moq and at least one tier`);
  t.ok(p.tiers.every((tier) => tier.qty >= p.moq), `${p.slug}: no tier below MOQ`);
  t.ok(p.tiers.every((tier, i) => i === 0 || tier.qty > p.tiers[i - 1].qty), `${p.slug}: tiers ascend`);
  t.ok(p.ref && p.type && p.description && p.customization.length && p.features && p.features.length, `${p.slug}: catalog copy complete`);
  t.ok(p.image ? exists(p.image) : DRAFT_CATS.has(p.category), `${p.slug}: image file exists or draft placeholder (${p.image})`);
  t.ok(p.imageLabel && p.imageLabel.length > 10, `${p.slug}: alt text present`);
  const grip = /anti[-\s]?slip|non[-\s]?slip/i;
  if (grip.test(p.imageLabel)) {
    const specBlob = (p.specifications || []).map((s) => s.value).join(" ");
    t.ok(grip.test(specBlob), `${p.slug}: alt text says anti-slip or non-slip only when its specifications do`);
  }
  t.ok(p.specifications.some((s) => s.label === "Reference" && s.value === p.ref), `${p.slug}: ref spec`);
}
for (const c of ALL_CATS) {
  t.ok(c.image ? exists(c.image) : DRAFT_CATS.has(c.slug), `${c.slug}: category hero image exists or draft placeholder`);
  t.ok(c.tagline, `${c.slug}: catalog tagline`);
}
// spot-check official catalog names + real dimensions survived
t.ok(prodBy["signature-tote"].name === "The Signature Solid Tote", "catalog name: Signature Solid Tote");
t.ok(prodBy["atelier-woven-tote"].name === "The Atelier Hand-Woven Vegan Leather Tote", "catalog name: Atelier Hand-Woven Vegan Leather Tote");
{
  const block = read("js/products.js").split('slug: "atelier-woven-tote"')[1].split('slug: "nautical-striped-tote"')[0];
  t.ok(block.includes('name: "The Atelier Hand-Woven Vegan Leather Tote"') && block.includes('type: "Woven Vegan Leather Tote"') && block.includes('material: "Hand-woven vegan leather"'), "atelier name, type and material fields");
}
{
  const missing = PRODS.filter((p) => !(SUBS.products[p.slug] && String(SUBS.products[p.slug].subheading || "").trim()));
  t.ok(missing.length === 0, "every live product has a subheading (" + missing.map((p) => p.slug).join(", ") + ")");
  t.ok(Object.keys(SUBS.products).length === PRODS.length && Object.keys(SUBS.products).every((slug) => PRODS.some((p) => p.slug === slug)), "subheadings cover the live products and no others");
  t.ok(SUBS.products["atelier-woven-tote"].subheading === "Hand-woven vegan leather tote for hotel boutique retail", "atelier subheading is the confirmed material line");
  PRODS.forEach((p) => {
    const material = ((p.specifications || []).find((s) => s.label === "Material") || {}).value || "";
    if (!/vegan/i.test(material)) return;
    const sub = SUBS.products[p.slug] && SUBS.products[p.slug].subheading;
    const bare = String(sub || "").replace(/vegan leather/gi, "");
    t.ok(sub && !/leather/i.test(bare), p.slug + " subheading does not say bare leather");
  });
  t.ok(/hand-woven vegan leather/i.test(SUBS.products["atelier-woven-tote"].subheading), "atelier subheading says hand-woven vegan leather");
}
t.ok(prodBy["link-cable-snap"].name === "The Link Leather Cable Snap", "catalog name: Link Leather Cable Snap");
t.ok(/16.+14/.test(prodBy["signature-tote"].specifications.find((s) => s.label === "Dimensions").value), "B-001 real dimensions");

/* ---------- 2. homepage: images, links, pricing-free ---------- */
{
  const dom = homeDom(); const doc = dom.window.document;
  const cards = [...doc.querySelectorAll("#atelierGrid .at-card")];
  t.ok(cards.length === 8, "homepage renders 8 category cards");
  cards.forEach((card) => {
    const img = card.querySelector("img.ph__img");
    const href = card.getAttribute("href");
    const soon = card.classList.contains("at-card--soon");
    const named = card.querySelector("h2, h3");
    t.ok(img && named && (soon ? (img.getAttribute("alt") && !href && card.tagName === "DIV" && /coming soon/i.test(card.textContent)) : (href && img.getAttribute("alt") === "")), "homepage card image is named by its heading, or keeps alt when it is not a link: " + named.textContent);
  });
  const hero = doc.querySelector(".hero__img");
  t.ok(hero && exists(hero.getAttribute("src")) && hero.getAttribute("alt"), "hero uses real catalog photo with alt");
  t.ok(!/\$--|MOQ|Quantity Pricing|Add to Quote/.test(doc.body.textContent), "homepage is pricing-free");
  t.ok(doc.querySelectorAll("h1").length === 1 && doc.querySelector("h1").textContent === "Custom products worthy of carrying your name.", "homepage h1");
  t.ok(doc.querySelector("h1 em") && doc.querySelector("h1 em").textContent === "your" && !doc.querySelector(".hero__tagline"), "homepage h1 italicizes your and has no separate tagline");
  t.ok(doc.querySelector("title").textContent === "Custom Hotel Supplies & Amenities | Hotel Luxury Supply", "homepage title unchanged");
  t.ok(!doc.querySelector(".hero__facts") && !doc.querySelector(".hero__content .btn-row + *"), "hero ends at the two buttons (no facts strip)");
  t.ok(doc.querySelector("#concierge h2").textContent === "Ready to create the custom hotel supplies your property is remembered for?" && doc.querySelector("#concierge p").textContent === "Bring a brief, a sketch, or only a sense of the place. A project lead replies with a direction and the questions that shape the piece.", "closing CTA is the original wording");
  t.ok(!/guest goods/i.test(doc.body.textContent), "homepage has no guest goods");
  const logos = [...doc.querySelectorAll("#clients .logo-box img")].map((img) => img.getAttribute("src"));
  t.ok(logos.join(",") === "assets/clients/four-seasons.webp,assets/clients/relais-chateaux.webp,assets/clients/conrad-hotels.webp,assets/clients/montage.webp,assets/clients/loews-hotels.webp,assets/clients/the-ned-london.webp,assets/clients/coupa.webp", "homepage client-logo strip unchanged");
  t.ok(/hotelluxurysupply\.com/.test(doc.body.textContent) && /\+1 \(302\) 203-9882/.test(doc.body.textContent) && /Wilmington, DE 19806/.test(doc.body.textContent), "real contact in footer (email, phone, address)");
  t.ok(/\[hidden\]\s*\{\s*display:\s*none\s*!important/.test(read("css/styles.css")), "[hidden] overlay guard present");
}

/* ---------- 3. link audit + render check across all 48 views ---------- */
const homeIds = new Set([...homeDom().window.document.querySelectorAll("[id]")].map((e) => e.id));
let linkCount = 0;
function auditDoc(doc, ctx) {
  const ids = new Set([...doc.querySelectorAll("[id]")].map((e) => e.id));
  doc.querySelectorAll("a[href]").forEach((a) => {
    const href = a.getAttribute("href"); linkCount++;
    const hi = href.indexOf("#/");
    if (hi > -1) {
      let route = href.slice(hi + 2);
      const qp = route.indexOf("?");
      const q = qp > -1 ? route.slice(qp + 1) : "";
      if (qp > -1) route = route.slice(0, qp);
      const seg = route.split("/").filter(Boolean);
      if (seg[0] === "quote") return;
      if (PAGE_SLUGS.includes(seg[0]) && seg.length === 1) return;
      if ((seg[0] === "pricing" || seg[0] === "procurement") && seg.length === 1) return;
      if (seg[0] === "programs" && seg[1] === "summer-pool-beach" && seg.length === 2) return;
      if (seg[0] === "specs" && seg.length === 1) return;
      if (seg[0] === "specs" && seg.length === 2 && prodBy[seg[1]]) return;
      if (seg[0] === "catalog" && seg[1] === "accessible" && seg.length === 2) return;
      if (seg[0] === "glossary" && seg.length === 1) return;
      if (seg[0] === "collections") { if (seg[1] && !colSlugs.has(seg[1])) t.ok(false, ctx + " unknown collection: " + href); return; }
      if (seg[0] === "journal") return;
      if (seg[0] === "guides" || seg[0] === "for" || seg[0] === "work") {
        if (seg[1] && !exists("content/" + seg[0] + "/" + seg[1] + ".md")) t.ok(false, ctx + " missing content file: " + href);
        return;
      }
      if (seg[0] === "bespoke") {
        for (const kv of q.split("&")) {
          const [k, v] = kv.split("=");
          if (k === "category" && v && !catSlugs.has(v)) t.ok(false, ctx + " bad bespoke category: " + href);
          if (k === "product" && v && !prodBy[v]) t.ok(false, ctx + " bad bespoke product: " + href);
          if (k === "collection" && v && !colSlugs.has(v)) t.ok(false, ctx + " bad bespoke collection: " + href);
        }
        return;
      }
      if (seg[0] !== "products") return t.ok(false, ctx + " unknown route: " + href);
      if (seg[1] && !catSlugs.has(seg[1])) return t.ok(false, ctx + " unknown category: " + href);
      if (seg[2] && (!prodBy[seg[2]] || prodBy[seg[2]].category !== seg[1])) return t.ok(false, ctx + " bad product route: " + href);
      return;
    }
    if (href === "/pricing/hls-pricing-matrix.csv") return;
    if (href.startsWith("products.html") || href.startsWith("http") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
    if (href === "downloads/hotel-luxury-supply-catalog.pdf") return; // on the page only after the catalog form is sent; the file itself is checked by the dist and catalog suites
    if (href.startsWith("index.html")) {
      const j = href.indexOf("#");
      if (j > -1 && !homeIds.has(href.slice(j + 1))) t.ok(false, ctx + " missing home anchor: " + href);
      return;
    }
    if (href.startsWith("#")) {
      if (href.length > 1 && !href.startsWith("#/") && !ids.has(href.slice(1))) t.ok(false, ctx + " missing anchor: " + href);
      return;
    }
    t.ok(false, ctx + " unrecognized href: " + href);
  });
  // every rendered catalog image must exist and carry alt
  doc.querySelectorAll("img.ph__img").forEach((img) => {
    t.ok(exists(img.getAttribute("src")), ctx + " image exists: " + img.getAttribute("src"));
    const alt = (img.getAttribute("alt") || "").trim();
    const link = img.closest("a");
    const heading = link && link.querySelector("h1, h2, h3, h4");
    const name = link ? (link.getAttribute("aria-label") || link.textContent || "") : "";
    const namedByLink = !!(heading && name.replace(/\s+/g, " ").indexOf(heading.textContent.replace(/\s+/g, " ").trim()) !== -1);
    t.ok(alt.length > 0 || namedByLink, ctx + " image has alt, or sits in a link whose name contains its heading");
  });
}
auditDoc(homeDom().window.document, "[home]");
// Guest Journey: every scene carries real photography (client-rendered; lives outside the pre-render)
{
  const dom = homeDom();
  ["js/homepage-scenes.js", "js/guest-journey.js"].forEach((f) => dom.window.eval(read(f)));
  const doc = dom.window.document;
  const scenes = dom.window.HL_SCENES;
  t.ok(scenes.length === 5, "guest journey has five scenes");
  scenes.forEach((s) => {
    t.ok(s.image && exists(s.image.replace(/^\//, "")) && s.imageSmall && exists(s.imageSmall.replace(/^\//, "")), s.name + ": scene photo and 960px variant exist");
    t.ok((s.imageLabel || "").length > 20, s.name + ": descriptive image label");
  });
  const stickyImgs = [...doc.querySelectorAll("#guestJourney .journey__scroll img.ph__img")];
  const stackImgs = [...doc.querySelectorAll("#guestJourney .journey__stack img.ph__img")];
  t.ok(stickyImgs.length === 5 && stackImgs.length === 5, "five scene photos in the sticky layout and five in the stack");
  const imgs = stickyImgs.concat(stackImgs);
  imgs.forEach((img) => {
    t.ok(img.closest(".journey__slide").classList.contains("ph--cover"), "scene photo is a cover image");
    t.ok(img.getAttribute("srcset") && img.getAttribute("sizes") && (img.getAttribute("alt") || "").length > 20, "scene photo has srcset, sizes and alt");
    t.ok(!img.closest(".journey__slide").querySelector(".ph__cap"), "no placeholder caption next to a real photo");
  });
}
{
  const doc = catalogDom("#/products").window.document;
  t.ok(doc.querySelectorAll("#catalogCategories .ccard").length === CATS.length, "landing: one card per live category (" + CATS.length + ")");
  t.ok(doc.getElementById("catTitle").textContent === require("../js/seo-copy").categoryCountHeading(doc.querySelectorAll("#catalogCategories .ccard").length), "landing: category count matches the cards rendered");
  t.ok(doc.querySelectorAll("#catalogCategories .ccard img.ph__img").length === CATS.filter((c) => c.image).length, "landing: real category images for every photographed category");
  auditDoc(doc, "[landing]");
}
for (const c of CATS) {
  const doc = catalogDom("#/products/" + c.slug).window.document;
  t.ok(!doc.getElementById("viewCategory").hidden, "category view visible: " + c.slug);
  t.ok(c.guide && exists("content/guides/" + c.guide + ".md") && doc.querySelector('#categoryGuide a[href="products.html#/guides/' + c.guide + '"]'), c.slug + ": links its buying guide");
  t.ok(doc.querySelector("#categoryHero h1") && doc.querySelector("#categoryHero h1").textContent === (c.h1 || c.name), c.slug + " hero title");
  t.ok(c.image ? doc.querySelector("#categoryHero img.ph__img") : doc.querySelector("#categoryHero .ph__cap"), c.slug + " hero uses real lifestyle image (or draft placeholder)");
  t.ok(doc.getElementById("categoryHero").textContent.includes(c.tagline), c.slug + " shows catalog tagline");
  const intro = doc.querySelector("#categoryHero .page-hero__intro");
  t.ok(intro && intro.textContent === c.catalogSubtitle && intro.textContent === COPY.categories[c.slug].intro, c.slug + " intro under the H1");
  const answer = doc.getElementById("categoryAnswer");
  t.ok(answer && (answer.textContent.match(/\./g) || []).length === 1 && !/4[\u2013-]6/.test(answer.textContent), c.slug + " direct answer is one sentence without a blanket lead time");
  t.ok(!/^They\b/.test(answer.textContent), c.slug + " direct answer names its subject");
  t.ok(doc.querySelectorAll("#categoryFaq .faq__item").length === COPY.faqs[c.slug].length, c.slug + " FAQ count matches catalog copy");
  const sheets = [...doc.querySelectorAll("#categoryGuide a")].filter((a) => a.textContent === "Spec sheets");
  t.ok(sheets.length === 1 && sheets[0].getAttribute("href") === "products.html#/specs", c.slug + ": hub links the spec sheet index");
  const cards = doc.querySelectorAll("#categoryGrid .pcard");
  t.ok(cards.length === COUNTS[c.slug], c.slug + " product count");
  cards.forEach((card) => {
    t.ok(prodBy[card.getAttribute("data-product")].image ? card.querySelector("img.ph__img") : card.querySelector(".ph__cap"), c.slug + " card has product photo (or draft placeholder)");
    t.ok(!card.querySelector(".pt-tier") && !card.querySelector("[data-qty-for]") && !card.querySelector("[data-add]"),
      c.slug + " card has no pricing UI / Add to Quote");
    t.ok(/MOQ/.test(card.textContent), c.slug + " card shows MOQ");
  });
  if (c.slug === "bags") {
    const bagOrder = [...cards].map((card) => card.getAttribute("data-product"));
    t.ok(bagOrder[0] === "atelier-woven-tote" && bagOrder[1] === "signature-tote", "bags: Atelier first, Signature second");
    t.ok(prodBy["atelier-woven-tote"].ref === "B-002" && prodBy["atelier-woven-tote"].name === "The Atelier Hand-Woven Vegan Leather Tote" && prodBy["atelier-woven-tote"].type === "Woven Vegan Leather Tote" && (prodBy["atelier-woven-tote"].specifications.find((s) => s.label === "Material") || {}).value === "Hand-woven vegan leather", "Atelier name, type and material");
    t.ok(prodBy["signature-tote"].ref === "B-001", "Signature keeps B-001");
    const use = doc.getElementById("categoryUseCases");
    t.ok(use && use.querySelectorAll("h2").length === 1 && use.querySelector("h2").tagName === "H2" && use.querySelector("h2").textContent === "How hotels use these bags", "bags use-cases heading is one H2");
    t.ok(!use.querySelector("h1") && doc.querySelectorAll("#viewCategory h1").length === 1, "bags page keeps one H1");
    t.ok([...use.querySelectorAll("strong")].map((s) => s.textContent).join("|") === "Guest amenity totes.|Boutique and resort retail.|VIP gifts and welcome bags.", "bags use-cases three labels");
    t.ok(/Hotel beach bags/.test(use.textContent) && /resort tote bags/.test(use.textContent), "bags use-cases carries hotel beach bags and resort tote bags");
    t.ok((doc.getElementById("categoryIntro").compareDocumentPosition(use) & 4) === 4 && (use.compareDocumentPosition(doc.getElementById("categoryGrid")) & 4) === 4, "use-cases sit under the intro and above the cards");
    t.ok(/guest amenities, boutique retail and VIP gifts\.$/.test(answer.textContent), "bags direct answer names the three uses");
    const amenity = COPY.faqs.bags.find((f) => f.q === "Are the totes for guest amenities or boutique retail?");
    t.ok(amenity && amenity.a === "Both, and for VIP gifts. Canvas styles are the usual amenity and hotel beach bag. The Atelier, a 20-inch hand-woven vegan leather tote, is the boutique and VIP piece, with the Sovereign leather-strap tote as a mid-tier companion. A property can run more than one style in the same colors. Every style starts at 200 units.", "bags FAQ answer covers amenities, retail and VIP gifts");
    t.ok(read("js/categories.js").includes(amenity.q) && read("js/categories.js").includes(amenity.a), "bags FAQ in categories.js matches catalog copy");
    t.ok(/about 60 days for woven totes\./.test(COPY.categories.bags.intro) && !/including the Atelier/.test(COPY.categories.bags.intro), "bags intro lead time is unchanged");
    t.ok(!/guest goods/i.test(doc.body.textContent), "bags page has no guest goods");
    const bagSeo = require("../js/seo-copy").pages["/products/bags/"];
    t.ok(bagSeo.title === "Custom Hotel Tote Bags & Beach Bags | Hotel Luxury Supply" && bagSeo.h1 === "Custom Hotel Tote Bags and Resort Beach Bags", "bags title uses the full brand suffix and the h1 is unchanged");
    t.ok(/They are used as hotel beach bags, resort tote bags, boutique retail pieces and VIP gifts\.$/.test(bagSeo.inCopy), "bags inCopy names the uses");
  } else {
    t.ok(!doc.getElementById("categoryUseCases").textContent.trim(), c.slug + " has no use-cases block");
  }
  auditDoc(doc, "[cat:" + c.slug + "]");
}
for (const p of PRODS) {
  const doc = catalogDom("#/products/" + p.category + "/" + p.slug).window.document;
  const pd = doc.getElementById("productDetail");
  t.ok(pd.querySelector("h1") && pd.querySelector("h1").textContent === (p.h1 || p.name), p.slug + " name renders");
  const sub = pd.querySelector(".pd__subhead");
  t.ok(sub && sub.tagName === "P" && sub.textContent === SUBS.products[p.slug].subheading && sub.previousElementSibling === pd.querySelector("h1"), p.slug + " subheading paragraph directly under the h1");
  t.ok(pd.querySelectorAll("h1").length === 1, p.slug + " product view has exactly one h1");
  t.ok([...doc.querySelectorAll("h1")].filter((h) => !h.closest("[hidden]")).length === 1, p.slug + " exactly one visible h1");
  t.ok(p.image ? pd.querySelector(".pd__ph img.ph__img") : pd.querySelector(".pd__ph .ph__cap"), p.slug + " main catalog photo (or draft placeholder)");
  t.ok(pd.textContent.includes(p.description.slice(0, 40)), p.slug + " catalog description");
  const leadTime = (p.specifications.find((s) => s.label === "Lead time") || {}).value;
  const approvedLead = p.slug === "atelier-woven-tote" ? "About 60 days" : "20 to 30 days";
  t.ok((leadTime === "20 to 30 days" || leadTime === "About 60 days") && leadTime === approvedLead && pd.querySelector(".pd__specs").textContent.includes(leadTime), p.slug + " page shows the approved lead time");
  t.ok(pd.querySelectorAll(".pt-tier").length === p.tiers.length, p.slug + " tier count");
  const priceUnit = String(p.unitLabel || "units").toLowerCase().replace(/s$/, "");
  const tierPrices = [...pd.querySelectorAll(".pt-tier__price")].map((el) => el.textContent);
  t.ok(tierPrices.length === p.tiers.length && tierPrices.every((text) => text === "Request a quote" || text.endsWith(" / " + priceUnit)), p.slug + ": tier price is / " + priceUnit);
  const heroImg = pd.querySelector(".pd__ph img");
  if (heroImg) {
    const claim = /anti[-\s]?slip|non[-\s]?slip/i;
    const specs = (p.specifications || []).map((s) => s.value).join(" ");
    if (claim.test(heroImg.getAttribute("alt"))) t.ok(claim.test(specs), p.slug + ": rendered alt says anti-slip or non-slip only when the specifications do");
  }
  const qtyInput = pd.querySelector('[data-qty-for="' + p.slug + '"]');
  const dec = pd.querySelector('.qty-stepper [data-qty-step="-1"]');
  t.ok(qtyInput && qtyInput.getAttribute("min") === String(p.moq) && qtyInput.getAttribute("max") === "1000000" && qtyInput.getAttribute("step") === "1" && qtyInput.value === String(p.moq), p.slug + " quantity input min is MOQ");
  t.ok(dec && dec.disabled, p.slug + " decrement disabled at the minimum");
  const unpriced = p.tiers.every((tier) => typeof tier.price !== "number");
  if (unpriced) t.ok(pd.textContent.includes("Request a quote") && !/\$--/.test(pd.textContent), p.slug + " unpriced shows Request a quote");
  else t.ok(/\$\d+\.\d{2}/.test(pd.textContent) && !pd.textContent.includes("Request a quote"), p.slug + " shows its unit price");
  t.ok(pd.querySelector('[data-add="' + p.slug + '"]') && pd.querySelector('[data-mockup="' + p.slug + '"]') && pd.querySelector('[data-bespoke="' + p.slug + '"]'), p.slug + " CTAs");
  t.ok(pd.textContent.includes("Product Specifications") && pd.textContent.includes(p.ref), p.slug + " specifications + ref");
  const specLinks = [...pd.querySelectorAll("a")].filter((a) => a.textContent === "Spec sheet");
  t.ok(specLinks.length === 1 && specLinks[0].getAttribute("href") === "products.html#/specs/" + p.slug, p.slug + ": Spec sheet link");
  const story = pd.querySelector(".pd__story");
  const grid = pd.querySelector(".pd__grid");
  t.ok(story && story.textContent.length > 500 && (grid.compareDocumentPosition(story) & 4) === 4, p.slug + " long-form section follows the grid");
  t.ok(pd.querySelectorAll(".pd__faq .faq__item").length === (COPY.faqs[p.slug] || []).length, p.slug + " product FAQ count");
  t.ok(!/\[NEEDS OWNER\]/i.test(story.textContent), p.slug + " long-form has no [NEEDS OWNER]");
  t.ok(pd.querySelectorAll(".rel-card").length === 3, p.slug + " 3 related");
  auditDoc(doc, "[prod:" + p.slug + "]");
}
console.log("links audited:", linkCount);

/* ---------- 4. pricing interactions + nav + not-found ---------- */
{
  const dom = catalogDom("#/products/hats/fairway-golf-cap");
  const win = dom.window, doc = win.document;
  const input = doc.querySelector('[data-qty-for="fairway-golf-cap"]');
  const active = () => { const e = doc.querySelector('.pt-tier.is-active .pt-tier__qty'); return e && e.textContent; };
  type(win, input, "249"); t.ok(active() === "100", "qty 249 uses the 100 tier");
  type(win, input, "250"); t.ok(active() === "250", "qty 250 -> 250 tier");
  type(win, input, "999"); t.ok(active() === "500", "qty 999 -> 500 tier");
  type(win, input, "40");
  t.ok(input.value === "40", "typing 40 does not rewrite the quantity");
  t.ok(doc.querySelector('[data-qty-note="fairway-golf-cap"]').textContent === "Minimum order is 100 units.", "clamp note");
  t.ok(doc.querySelector('#productDetail [data-qty-step="-1"]').disabled, "decrement stays disabled at the minimum");
  input.dispatchEvent(new win.Event("focusout", { bubbles: true }));
  t.ok(input.value === "100", "blur clamps 40 to the 100 minimum");
  doc.querySelectorAll('[data-tier-for="fairway-golf-cap"]')[1].dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
  t.ok(input.value === "250", "tier click sets quantity");
  click(win, doc.querySelector('[data-add="fairway-golf-cap"]'));
  t.ok(doc.getElementById("hlToast").textContent.indexOf("Added to quote selections.") === 0, "add toast");
  t.ok(doc.getElementById("quoteCount").textContent === "1", "quote chip increments");
  // hashchange navigation
  win.location.hash = "#/products/hats"; win.dispatchEvent(new win.Event("hashchange"));
  t.ok(!doc.getElementById("viewCategory").hidden && doc.getElementById("categoryGrid").textContent.includes("The Summit Trucker Hat"), "hashchange -> category");
  win.location.hash = "#/products"; win.dispatchEvent(new win.Event("hashchange"));
  t.ok(!doc.getElementById("viewLanding").hidden, "hashchange -> landing");
}
t.ok(catalogDom("#/products/nope").window.document.getElementById("categoryHero").textContent.includes("Category not found"), "category not-found");

/* ---------- 4a. minimum clamp, steppers, unpriced label ---------- */
{
  const dom = catalogDom("#/products/flip-flops/essential-flip-flop");
  const win = dom.window, doc = win.document;
  const input = doc.querySelector('[data-qty-for="essential-flip-flop"]');
  const note = () => doc.querySelector('[data-qty-note="essential-flip-flop"]');
  const dec = () => doc.querySelector('#productDetail [data-qty-step="-1"]');
  const inc = doc.querySelector('#productDetail [data-qty-step="1"]');
  t.ok(input.getAttribute("min") === "500" && input.getAttribute("step") === "1" && dec().disabled, "flip-flop field min 500, decrement disabled");
  input.value = "499";
  input.dispatchEvent(new win.Event("input", { bubbles: true }));
  t.ok(input.value === "499" && note().textContent === "Minimum order is 500 units.", "typing 499 leaves the digits and shows the minimum");
  input.value = "150";
  input.dispatchEvent(new win.FocusEvent("focusout", { bubbles: true }));
  t.ok(input.value === "500" && !note().hidden, "blur clamps a below-minimum quantity");
  input.value = "1";
  input.dispatchEvent(new win.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  t.ok(input.value === "500", "Enter clamps a below-minimum quantity");
  const paste = new win.Event("paste", { bubbles: true, cancelable: true });
  Object.defineProperty(paste, "clipboardData", { value: { getData: () => "499" } });
  input.dispatchEvent(paste);
  t.ok(paste.defaultPrevented && input.value === "500", "paste clamps a below-minimum quantity");
  click(win, dec());
  t.ok(input.value === "500", "decrement cannot go below the minimum");
  click(win, inc);
  t.ok(input.value === "501" && !dec().disabled, "increment enables decrement above the minimum");
  input.dispatchEvent(new win.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
  t.ok(input.value === "500" && dec().disabled, "ArrowDown stops at the minimum and disables decrement");
}
{
  function pasteQty(win, el, text) {
    const paste = new win.Event("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(paste, "clipboardData", { value: { getData: () => text } });
    el.dispatchEvent(paste);
  }
  const bottle = catalogDom("#/products/bottles/marquis-bottle");
  const bIn = bottle.window.document.querySelector('[data-qty-for="marquis-bottle"]');
  pasteQty(bottle.window, bIn, "150");
  t.ok(bIn.value === "200" && bottle.window.document.querySelector('[data-qty-note="marquis-bottle"]').textContent === "Minimum order is 200 units.", "paste 150 clamps to 200");
  const cap = catalogDom("#/products/hats/fairway-golf-cap");
  const cIn = cap.window.document.querySelector('[data-qty-for="fairway-golf-cap"]');
  pasteQty(cap.window, cIn, "1");
  t.ok(cIn.value === "100" && cap.window.document.querySelector('[data-qty-note="fairway-golf-cap"]').textContent === "Minimum order is 100 units.", "paste 1 clamps to 100");
}
{
  // Digit by digit: the field must not snap to the minimum and then append.
  function digits(win, el, text) {
    el.value = "";
    el.dispatchEvent(new win.Event("input", { bubbles: true }));
    let acc = "";
    String(text).split("").forEach((ch) => {
      acc += ch;
      el.value = acc;
      el.dispatchEvent(new win.Event("input", { bubbles: true }));
      if (el.value !== acc) acc = el.value;
    });
    return el.value;
  }
  const capDom = catalogDom("#/products/hats/fairway-golf-cap");
  const capIn = capDom.window.document.querySelector('[data-qty-for="fairway-golf-cap"]');
  t.ok(digits(capDom.window, capIn, "250") === "250", "typing 250 on a cap stays 250");
  capIn.value = "40";
  capIn.dispatchEvent(new capDom.window.Event("input", { bubbles: true }));
  t.ok(capIn.value === "40", "a below-minimum cap quantity is kept while typing");
  capIn.dispatchEvent(new capDom.window.Event("focusout", { bubbles: true }));
  t.ok(capIn.value === "100", "blurring a below-minimum cap quantity clamps to 100");

  const flopDom = catalogDom("#/products/flip-flops/essential-flip-flop");
  const flopIn = flopDom.window.document.querySelector('[data-qty-for="essential-flip-flop"]');
  t.ok(digits(flopDom.window, flopIn, "1500") === "1500", "typing 1500 on a flip-flop stays 1500");

  const bottleDom = catalogDom("#/products/bottles/marquis-bottle");
  const bottleIn = bottleDom.window.document.querySelector('[data-qty-for="marquis-bottle"]');
  t.ok(digits(bottleDom.window, bottleIn, "600") === "600", "typing 600 on a bottle stays 600");
  bottleIn.value = "99999999999999999999";
  bottleIn.dispatchEvent(new bottleDom.window.Event("input", { bubbles: true }));
  t.ok(bottleIn.value === "99999999999999999999", "a huge quantity is not rewritten while typing");
  bottleIn.dispatchEvent(new bottleDom.window.Event("change", { bubbles: true }));
  t.ok(bottleIn.value === "1000000", "change clamps a huge quantity to 1,000,000");
  t.ok(bottleDom.window.HLPricing.clampQty(bottleDom.window.HL_PRODUCTS.find((p) => p.slug === "marquis-bottle"), "99999999999999999999") === 1000000, "stored quantities clamp to 1,000,000");

  const quoteDom = catalogDom("#/quote");
  const qWin = quoteDom.window, qDoc = quoteDom.window.document;
  qWin.HLQuote.add("fairway-golf-cap", 100);
  qWin.HLQuotePage.render();
  const qIn = qDoc.getElementById("qline-qty-fairway-golf-cap");
  t.ok(digits(qWin, qIn, "750") === "750", "typing 750 on a quote line stays 750");
  t.ok(qWin.HLQuote.items()[0].quantity === 100, "an in-progress quote quantity is not saved");
  qIn.dispatchEvent(new qWin.Event("focusout", { bubbles: true }));
  t.ok(qIn.value === "750" && qWin.HLQuote.items()[0].quantity === 750 && Number.isInteger(qWin.HLQuote.items()[0].quantity), "blurring the quote line saves 750");
  qWin.HLQuote.updateQty("fairway-golf-cap", "99999999999999999999");
  t.ok(qWin.HLQuote.items()[0].quantity === 1000000 && Number.isInteger(qWin.HLQuote.items()[0].quantity), "quote store saves the maximum as an integer");
  qWin.HLQuote.add("pilot-aviator-sunglasses", 500);
  qWin.HLQuotePage.render();
  t.ok(qDoc.getElementById("qsumSubtotal").textContent === qDoc.getElementById("qsumTotal").textContent && /^\$[\d,]+\.\d{2}$/.test(qDoc.getElementById("qsumTotal").textContent), "sidebar total is the priced sum");
  t.ok(!qDoc.getElementById("quoteMount").textContent.includes("Request a quote") && !/\$--/.test(qDoc.getElementById("quoteMount").textContent), "a priced quote does not fall back to Request a quote");
}
{
  const P = catalogDom().window.HLPricing;
  t.ok(P.formatUnit(null) === "Request a quote" && P.formatUnit(5.39) === "$5.39", "placeholder is Request a quote; numbers stay priced");
  t.ok(P.readQty({ moq: 0, unitLabel: "units" }, "3").value === 3 && P.readQty({ moq: 0 }, "3").clamped === false, "a product with no minimum is not clamped");
  t.ok(P.clampQty({ moq: 0 }, 3) === 3 && P.minimumNote({ moq: 0 }) === "", "store clamp leaves a zero minimum alone");
  const acc = catalogDom("#/products/accessories").window.document;
  const sunCard = acc.querySelector('[data-product="pilot-aviator-sunglasses"]');
  const clothCard = acc.querySelector('[data-product="clarity-lens-cloth"]');
  t.ok(sunCard.querySelector(".pcard__from").textContent === "From $29.99 at 250 units" && sunCard.querySelector(".pcard__low").textContent === "As low as $19.49 at 2,500+" && !/\$--/.test(sunCard.textContent) && !sunCard.textContent.includes("Request a quote") && !sunCard.textContent.includes("Quantity pricing shown on the product page"), "pilot card shows its first and last tier");
  t.ok(clothCard.querySelector(".pcard__from").textContent === "From $1.15 at 250 units" && clothCard.querySelector(".pcard__low").textContent === "As low as $0.69 at 2,500+", "lens cloth card shows its tier prices");
  const matCard = acc.querySelector('[data-product="zenith-yoga-mat"]');
  t.ok(matCard.querySelector(".pcard__from").textContent === "From $18.99 at 100 units" && !matCard.querySelector(".pcard__low") && (matCard.textContent.match(/MOQ/g) || []).length === 1, "yoga mat card shows only the From line and one MOQ");
  const sun = catalogDom("#/products/accessories/pilot-aviator-sunglasses");
  const sdoc = sun.window.document;
  const sunPrices = [...sdoc.querySelectorAll(".pt-tier__price")].map((el) => el.textContent);
  t.ok(sunPrices.join("|") === "$29.99 / unit|$23.99 / unit|$21.49 / unit|$19.49 / unit", "pilot tiers are the published ladder");
  t.ok(!sdoc.getElementById("productDetail").textContent.includes("Request a quote") && !/\$--/.test(sdoc.getElementById("productDetail").textContent), "pilot page has no quote placeholder");
  click(sun.window, sdoc.querySelector('[data-add="pilot-aviator-sunglasses"]'));
  t.ok(sdoc.getElementById("quoteCount").textContent === "1", "priced sunglasses still add to the quote");
  sun.window.location.hash = "#/quote";
  sun.window.dispatchEvent(new sun.window.Event("hashchange"));
  const q = sdoc.getElementById("quoteMount");
  t.ok(q.textContent.includes("$29.99") && !/\/ pair/.test(q.textContent) && q.querySelector("#qsumTotal").textContent === "$7,497.50", "pilot quote line and sidebar use the 250 tier");
  const slipWin = catalogDom("#/quote").window;
  slipWin.HLQuote.add("cloud-fleece-slipper", 1000);
  slipWin.HLQuote.add("essential-flip-flop", 500);
  slipWin.HLQuotePage.render();
  const slipDoc = slipWin.document;
  const linePrice = (slug) => {
    const row = [...slipDoc.querySelectorAll('[data-qline="' + slug + '"] .qline__meta div')].find((el) => el.querySelector("dt") && el.querySelector("dt").textContent === "Unit price");
    return row ? row.querySelector("dd").textContent : "";
  };
  t.ok(linePrice("cloud-fleece-slipper").endsWith(" / pair") && slipDoc.querySelector('[data-qline="cloud-fleece-slipper"] .qline__unit').textContent === "pairs", "slipper quote line is priced / pair");
  t.ok(linePrice("essential-flip-flop") === "$5.39" && slipDoc.querySelector('[data-qline="essential-flip-flop"] .qline__unit').textContent === "units", "flip-flop quote line stays a bare unit price");
  t.ok(!q.textContent.includes("Request a quote") && !/\$--/.test(q.textContent), "pilot quote has no placeholder");
  t.ok(!q.querySelector("#btnPdf").disabled && !q.querySelector("#btnSubmit").disabled, "a line at its minimum leaves PDF and submit enabled");
}
{
  const { JSDOM } = require("jsdom");
  const fs = require("fs");
  const path = require("path");
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://test.local/quote", runScripts: "outside-only" });
  const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
  dom.window.eval(read("js/products.js"));
  dom.window.eval(read("js/pricing.js"));
  dom.window.localStorage.setItem("hl_quote_v2", JSON.stringify({
    items: [
      { slug: "essential-flip-flop", quantity: 499, notes: "", addedAt: 1 },
      { slug: "marquis-bottle", quantity: 150, notes: "", addedAt: 1 },
      { slug: "fairway-golf-cap", quantity: 1, notes: "", addedAt: 1 },
      { slug: "pilot-aviator-sunglasses", quantity: 250, notes: "Temple logo", addedAt: 1 }
    ],
    details: { name: "Ada" }
  }));
  dom.window.eval(read("js/quote-store.js"));
  const Q = dom.window.HLQuote;
  const by = (slug) => Q.items().filter((item) => item.slug === slug)[0];
  t.ok(by("essential-flip-flop").quantity === 500, "stored flip-flop 499 clamps to 500");
  t.ok(by("marquis-bottle").quantity === 200, "stored bottle 150 clamps to 200");
  t.ok(by("fairway-golf-cap").quantity === 100, "stored cap 1 clamps to 100");
  t.ok(by("pilot-aviator-sunglasses").quantity === 250 && by("pilot-aviator-sunglasses").notes === "Temple logo", "a stored quantity already at the minimum is kept");
  const saved = JSON.parse(dom.window.localStorage.getItem("hl_quote_v2"));
  t.ok(saved.items[0].quantity === 500 && saved.items[1].quantity === 200 && saved.items[2].quantity === 100 && saved.details.name === "Ada", "localStorage is rewritten with clamped quantities");
  Q.updateQty("marquis-bottle", 10);
  t.ok(by("marquis-bottle").quantity === 200, "updateQty clamps below the minimum");
  Q.add("essential-flip-flop", 12);
  t.ok(by("essential-flip-flop").quantity === 500, "add clamps below the minimum");
  Q.updateQty("fairway-golf-cap", 250);
  t.ok(by("fairway-golf-cap").quantity === 250, "updateQty keeps a quantity above the minimum");
}

/* ---------- 4b. published ladders ---------- */
{
  const P = catalogDom().window.HLPricing;
  const sig = P.resolve(prodBy["signature-tote"], 500);
  t.ok(sig.unitPrice === 11.99 && sig.total === 5995, "signature tote 500 uses $11.99");
  const atMoq = P.resolve(prodBy["atelier-woven-tote"], 200);
  t.ok(atMoq.unitPrice === 69.99 && atMoq.total === 13998, "atelier minimum tier is $69.99");
  const at = P.resolve(prodBy["atelier-woven-tote"], 250);
  t.ok(at.unitPrice === 69.99 && at.tier.qty === 200, "atelier 250 still uses the 200 tier");
  t.ok(prodBy["essential-flip-flop"].moq === 500 && prodBy["essential-flip-flop"].tiers[0].price === 5.39, "essential flip-flop opens at $5.39");
  t.ok(P.resolve(prodBy["essential-flip-flop"], 499).belowMOQ === true, "flip-flop quantity 499 is below MOQ");
  const flopPrices = ["essential-flip-flop", "signature-flip-flop", "canvas-flip-flop", "impression-sand-print-flip-flop"].map((slug) => prodBy[slug].tiers[0].price);
  t.ok(flopPrices[0] < flopPrices[1] && flopPrices[1] < flopPrices[2] && flopPrices[2] < flopPrices[3], "flip-flop prices rise in catalog order");
  t.ok(prodBy["zenith-yoga-mat"].tiers.length === 1 && prodBy["zenith-yoga-mat"].tiers[0].price === 18.99, "yoga mat is a single published tier");
  t.ok(prodBy["fairway-golf-cap"].tiers[0].price === 25 && prodBy["aero-sports-cap"].tiers[0].price === 23.5 && prodBy["regent-classic-cap"].tiers[0].price === 22 && prodBy["heritage-dad-hat"].tiers[0].price === 20.5 && prodBy["summit-trucker-hat"].tiers[0].price === 19 && prodBy["fairway-golf-cap"].moq === 100, "caps ranked Fairway, Aero, Regent, Heritage, Summit from a 100 minimum");
  t.ok(prodBy["marquis-bottle"].tiers.map((tier) => tier.qty).join() === "200,500,1000,2500" && prodBy["marquis-bottle"].tiers[0].price === 17.99 && prodBy["lumiere-bottle"].tiers[1].price === 15.49, "bottles go 200 then 500 at $17.99 / $15.49");
  t.ok(prodBy["concierge-valet-tray"].moq === 100 && prodBy["concierge-valet-tray"].tiers.map((tier) => tier.qty + ":" + tier.price).join() === "100:14.5,250:13.25,500:12.25,1000:11.25", "valet tray stops at 1,000");
  t.ok(prodBy["cloud-fleece-slipper"].tiers[0].qty === 1000 && prodBy["verdant-eco-friendly-slipper"].tiers[0].price === 3.1 && prodBy["lattice-waffle-slipper"].tiers.length === 3, "slippers start at 1,000 and follow the four-style rate card");
  t.ok(prodBy["hideaway-tissue-box-cover"].tiers.map((tier) => tier.price).join() === "59,52,45,39" && prodBy["vanity-bathroom-box"].tiers.map((tier) => tier.price).join() === "65,57,49,43", "tissue cover and vanity box ladders");
  t.ok(prodBy["canopy-premium-umbrella"].moq === 200 && prodBy["canopy-premium-umbrella"].tiers[0].qty === 200 && prodBy["canopy-premium-umbrella"].tiers[0].price === 23.75, "umbrella minimum and first price are both 200 at $23.75");
  t.ok(catalogDom().window.HLPricing.tierGapSentence(prodBy["canopy-premium-umbrella"]) === "Published prices start at the 200-unit minimum ($23.75).", "umbrella pricing sentence is derived from that ladder");
  const umbrellaCopy = read("dist/guides/custom-hotel-accessories/index.html") + read("dist/products/accessories/index.html");
  t.ok(umbrellaCopy.includes("Published prices start at the 200-unit minimum ($23.75)."), "accessories guide and category FAQ use the derived umbrella sentence");
  t.ok(!/prices start at 250|prices start above its minimum|above its 200-unit minimum|\{\{tier-gap:/.test(umbrellaCopy), "umbrella copy does not say prices start above the minimum");
  const cloud = P.resolve(prodBy["cloud-fleece-slipper"], 1000);
  t.ok(cloud.unitPrice === 2.65 && cloud.total === 2650, "fleece slipper 1,000 uses $2.65");
  const ladders = {
    "link-cable-snap": { moq: 100, tiers: [[100, 6.25], [250, 4.99], [500, 4.49], [1000, 4.15]] },
    "wayfarer-luggage-tag": { moq: 100, tiers: [[100, 19.99], [250, 15.99], [500, 14.49], [1000, 13.25]] },
    "estate-leather-tray": { moq: 100, tiers: [[100, 57], [250, 45.99], [500, 41.99], [1000, 37.99]] },
    "icon-classic-sunglasses": { moq: 250, tiers: [[250, 27.99], [500, 21.99], [1000, 19.99], [2500, 17.99]] },
    "avant-modern-sunglasses": { moq: 250, tiers: [[250, 28.99], [500, 22.99], [1000, 20.75], [2500, 18.75]] },
    "pilot-aviator-sunglasses": { moq: 250, tiers: [[250, 29.99], [500, 23.99], [1000, 21.49], [2500, 19.49]] }
  };
  Object.keys(ladders).forEach((slug) => {
    const want = ladders[slug];
    const got = prodBy[slug].tiers.map((tier) => tier.qty + ":" + tier.price).join();
    t.ok(prodBy[slug].moq === want.moq && got === want.tiers.map((tier) => tier[0] + ":" + tier[1]).join(), slug + " ladder is exact");
  });
  t.ok(P.resolve(prodBy["pilot-aviator-sunglasses"], 500).unitPrice === 23.99, "pilot at 500 is $23.99");
  t.ok(P.resolve(prodBy["estate-leather-tray"], 250).unitPrice === 45.99, "estate tray at 250 is $45.99");
  t.ok(PRODS.every((p) => p.tiers.every((tier) => typeof tier.price === "number")), "every live product has a published price");
}

/* ---------- 4c. guide/for ladder claims match the published tiers ---------- */
{
  // A sentence that names a product and states its ladder (or published
  // prices) must open on that product's first tier in js/products.js.
  // "starts at 250" with no following breaks is checked against the first
  // tier; a full list must match every tier. Hat caps, leather 100/250,
  // and the 250-minimum accessories are not ladder-open claims.
  // Product-rules copy says "tiered at 200, 500, and 1,000" for the
  // Sovereign and the Atelier. The umbrella fix stays the derived
  // {{tier-gap}} sentence, which must start at the minimum rather than
  // above it.
  const NUM = "\\d{1,3}(?:,\\d{3})*";
  const claimRe = new RegExp(
    "(?:own ladder|published ladder|published prices|tiered)\\s+(?:beginning at|starts at|start at|starting at|is|at)\\s+\\**(" + NUM + "(?:\\s*,\\s*(?:and\\s+)?\\**" + NUM + ")*)",
    "gi"
  );
  const subjects = PRODS.map((p) => ({
    slug: p.slug,
    tiers: p.tiers.map((tier) => tier.qty),
    re: new RegExp("\\b" + p.name.replace(/^The\s+/, "").split(/\s+/)[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i")
  }));
  const umbrella = subjects.find((s) => s.slug === "canopy-premium-umbrella");
  umbrella.re = /\b(?:canopy|umbrella)\b/i;
  const mismatches = [];
  const checked = [];
  for (const dir of ["content/guides", "content/for"]) {
    for (const name of fs.readdirSync(path.join(ROOT, dir))) {
      if (!name.endsWith(".md")) continue;
      const file = dir + "/" + name;
      const body = fs.readFileSync(path.join(ROOT, dir, name), "utf8").replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "");
      if (/prices start at 250|above its 200-unit minimum/.test(body)) {
        mismatches.push(file + " still says prices start above the umbrella minimum");
      }
      const gapRe = /\{\{tier-gap:([a-z0-9-]+)\}\}/g;
      let gap;
      while ((gap = gapRe.exec(body))) {
        const product = PRODS.find((p) => p.slug === gap[1]);
        checked.push(gap[1]);
        const first = product && product.tiers[0];
        if (!product || !first || first.qty !== product.moq) {
          mismatches.push(file + " " + gap[1] + " tier-gap would start prices above the minimum");
        }
      }
      for (const sentence of body.split(/(?<=[.!?])\s+/)) {
        claimRe.lastIndex = 0;
        let m;
        while ((m = claimRe.exec(sentence))) {
          const window = sentence.slice(Math.max(0, m.index - 90), m.index);
          let best = null;
          let bestAt = -1;
          for (const s of subjects) {
            const re = new RegExp(s.re.source, "gi");
            let hit;
            while ((hit = re.exec(window))) {
              if (hit.index >= bestAt) { bestAt = hit.index; best = s; }
            }
          }
          if (!best) continue;
          const claimed = [...m[1].matchAll(new RegExp(NUM, "g"))].map((n) => Number(n[0].replace(/,/g, "")));
          checked.push(best.slug);
          const ok = claimed.length === 1
            ? claimed[0] === best.tiers[0]
            : claimed.join() === best.tiers.join();
          if (!ok) mismatches.push(file + " " + best.slug + " claims " + claimed.join("/") + " but data is " + best.tiers.join("/"));
        }
      }
    }
  }
  t.ok(checked.filter((slug) => slug === "atelier-woven-tote").length >= 2, "both Atelier ladder sentences were checked");
  t.ok(checked.includes("canopy-premium-umbrella"), "the umbrella ladder sentence was checked");
  t.ok(mismatches.length === 0, "guide/for ladder claims match product data: " + mismatches.join("; "));
}

/* ---------- 5. info pages (about / process / contact / legal) ---------- */
for (const slug of PAGE_SLUGS) {
  const dom = catalogDom("#/" + slug); const doc = dom.window.document;
  t.ok(!doc.getElementById("viewPage").hidden && doc.getElementById("viewLanding").hidden, slug + ": page view shown");
  const h1s = doc.querySelectorAll("#pageMount h1");
  t.ok(h1s.length === 1 && h1s[0].textContent.length > 10, slug + ": one h1");
  t.ok(doc.title === dom.window.HL_PAGES[slug].title, slug + ": title set");
  auditDoc(doc, "[page:" + slug + "]");
}
{
  const doc = catalogDom("#/about").window.document;
  t.ok(doc.getElementById("pageMount").textContent.includes("products worthy of carrying their names"), "about: essence line present");
}
{
  const doc = catalogDom("#/process").window.document;
  t.ok(doc.querySelectorAll(".pstep").length === 4 && doc.querySelector(".ptable") && /Turnaround/.test(doc.querySelector(".facts").textContent) && /typically 20 to 30 days; woven totes about 60 days/.test(doc.querySelector(".facts").textContent), "process: 4 steps, timeline table, turnaround fact");
  t.ok(/Production begins once you approve the proof/.test(doc.getElementById("pageMount").textContent) && /Typically 20 to 30 days; woven totes about 60 days\./.test(doc.getElementById("pageMount").textContent), "process: make step and production timeline");
  t.ok(doc.querySelectorAll("#pageMount .page-faq .faq__item").length === COPY.faqs["process-bespoke"].length, "process: FAQ count matches catalog copy");
  t.ok(/Turnaround is typically 20 to 30 days for most orders, and about 60 days for woven totes/.test(doc.querySelector("#pageMount .page-faq").textContent), "process FAQ states 20 to 30 days, and about 60 days for woven totes");
}
{
  const dom = catalogDom("#/contact"); const win = dom.window, doc = win.document;
  const sent = spyFormspree(win);
  t.ok(/info@hotelluxurysupply\.com/.test(doc.getElementById("pageMount").textContent) && /\+1 \(302\) 203-9882/.test(doc.getElementById("pageMount").textContent), "contact: NAP present");
  click(win, doc.getElementById("cfSubmit"));
  t.ok(!doc.getElementById("cfError").hidden, "contact: validates");
  type(win, doc.getElementById("cf-name"), "Claire");
  type(win, doc.getElementById("cf-email"), "claire@grandriviera.com");
  type(win, doc.getElementById("cf-message"), "Arrival totes for a spring opening.");
  click(win, doc.getElementById("cfSubmit"));
  t.ok(doc.getElementById("cfSubmit").disabled && doc.getElementById("cfSubmit").textContent === "Sending\u2026", "contact: button shows Sending\u2026 and is disabled while in flight");
  await flush();
  t.ok(!doc.getElementById("contactSuccess").hidden && doc.getElementById("contactForm").hidden, "contact: success state");
  t.ok(sent.length === 1 && sent[0].url === "https://formspree.io/f/mgakggzj" && sent[0].type === "contact" && sent[0].fields.email === "claire@grandriviera.com" && sent[0].accept === "application/json" && sent[0].isFormData, "contact: lead POSTed to the Contact & Concierge form as FormData with Accept: application/json");
  t.ok(win.HLLeads.outbox().length === 1 && win.HLLeads.outbox()[0].type === "contact", "contact: lead mirrored to local outbox");
  t.ok(doc.querySelector('.contact-actions a[href="tel:+13022039882"]') && doc.querySelector('.contact-actions a[href^="mailto:info@hotelluxurysupply.com?subject="]'), "contact: call CTA + call-back fallback (no scheduling URL configured)");
}
{
  const doc = catalogDom("#/privacy").window.document;
  const html = doc.getElementById("pageMount").innerHTML;
  t.ok(/Privacy Policy/.test(doc.getElementById("pageMount").textContent) && /Formspree/.test(html) && /formspree\.io\/legal\/privacy-policy/.test(html) && /project lead/.test(doc.getElementById("pageMount").textContent), "privacy policy is the ported legal page and names Formspree");
  t.ok(/Google Ads tags \(Google LLC/.test(html) && /https:\/\/policies\.google\.com\/privacy/.test(html) && /does not receive the contents of any form/.test(html) && /Sharing With Third Parties/.test(doc.getElementById("pageMount").textContent), "privacy policy discloses Google Ads measurement in the same third-party list as Formspree");
  const cookieHtml = catalogDom("#/cookie-policy").window.document.getElementById("pageMount").innerHTML;
  t.ok(html.includes("advertising cookies are off by default") && cookieHtml.includes("advertising cookies are off by default"), "privacy and cookie pages say advertising cookies are off by default");
}
{
  // Phase 9.5: scheduling link is config-driven
  const dom = catalogDom("#/products"); const win = dom.window;
  win.HL_SITE_CONFIG = { contact: { schedulingUrl: "https://cal.example.com/hl-supply/20min" } };
  win.eval(read("js/pages.js"));
  const html = win.HL_PAGES.contact.render();
  t.ok(/href="https:\/\/cal\.example\.com\/hl-supply\/20min"[^>]*>Book a Call</.test(html) && !/Request a Call Back/.test(html), "contact: configured scheduling URL renders Book a Call");
}
{
  // Catalog PDF: the download is handed over only after a name and an email have been sent (SPA mode)
  const dom = catalogDom("#/catalog"); const win = dom.window, doc = win.document;
  const events = []; win.plausible = (n, o) => events.push([n, o]);
  const downloads = []; win.HL_DOWNLOAD = (url, name) => downloads.push([url, name]);
  const sent = spyFormspree(win);
  const m = doc.getElementById("pageMount"), dl = doc.getElementById("catDownload");
  t.ok(/39 pieces across 7 categories/.test(m.textContent) && m.querySelector(".catalog-cover img[alt]") && doc.title === win.HL_PAGES.catalog.title, "catalog: page states what is inside, from the live data");
  t.ok(!dl.hasAttribute("href") && !/hotel-luxury-supply-catalog\.pdf/.test(m.innerHTML), "catalog: no link to the PDF before the details are sent");
  click(win, doc.getElementById("catSubmit"));
  t.ok(!doc.getElementById("catError").hidden && /Name, Work email/.test(doc.getElementById("catError").textContent) && doc.getElementById("catalogSuccess").hidden && sent.length === 0, "catalog: name and email are required");
  type(win, doc.getElementById("cat-name"), "Claire Laurent");
  type(win, doc.getElementById("cat-email"), "claire@grandriviera");
  click(win, doc.getElementById("catSubmit"));
  t.ok(!doc.getElementById("catError").hidden && doc.getElementById("catalogSuccess").hidden && sent.length === 0 && !dl.hasAttribute("href"), "catalog: an address without a domain is refused");
  type(win, doc.getElementById("cat-email"), "claire@grandriviera.com");
  type(win, doc.getElementById("cat-property"), "Grand Riviera");
  click(win, doc.getElementById("catSubmit"));
  t.ok(doc.getElementById("catSubmit").disabled && doc.getElementById("catSubmit").textContent === "Sending\u2026", "catalog: button shows Sending\u2026 while the details travel");
  await flush();
  t.ok(!doc.getElementById("catalogSuccess").hidden && doc.getElementById("catalogForm").hidden && doc.getElementById("catError").hidden, "catalog: success state replaces the form");
  t.ok(sent.length === 1 && sent[0].type === "catalog" && sent[0].url === "https://formspree.io/f/mvkaeeqe" && sent[0].fields.email === "claire@grandriviera.com" && sent[0].fields.Name === "Claire Laurent" && sent[0].fields.Property === "Grand Riviera" && sent[0].fields.subject === "HL Supply \u2014 Catalog download from Claire Laurent", "catalog: lead POSTed with name, email, property and a subject that names the sender");
  t.ok(dl.getAttribute("href") === "downloads/hotel-luxury-supply-catalog.pdf" && dl.getAttribute("download") === "Hotel-Luxury-Supply-Catalog.pdf" && downloads.length === 1 && downloads[0][0] === "downloads/hotel-luxury-supply-catalog.pdf", "catalog: the download starts and the button carries the file");
  dl.addEventListener("click", (e) => e.preventDefault()); // jsdom does not download
  click(win, dl);
  t.ok(events.map((e) => e[0]).join(",") === "Catalog Request,Catalog Download", "catalog: analytics events in order (" + events.map((e) => e[0]).join(",") + ")");
  auditDoc(doc, "[catalog:sent]");
}
{
  // a failed send keeps the form, the entries and the gate
  const dom = catalogDom("#/catalog"); const win = dom.window, doc = win.document;
  const downloads = []; win.HL_DOWNLOAD = (url) => downloads.push(url);
  const sent = spyFormspree(win); sent.mode = "500";
  type(win, doc.getElementById("cat-name"), "Claire");
  type(win, doc.getElementById("cat-email"), "claire@grandriviera.com");
  click(win, doc.getElementById("catSubmit"));
  await flush();
  t.ok(sent.length === 1 && doc.getElementById("catalogSuccess").hidden && !doc.getElementById("catalogForm").hidden && !doc.getElementById("catError").hidden && /didn't reach us/.test(doc.getElementById("catError").textContent) && doc.getElementById("cat-name").value === "Claire" && !doc.getElementById("catDownload").hasAttribute("href") && downloads.length === 0, "catalog: a failed send shows the failure copy, keeps the entries, and hands over nothing");
  sent.mode = "ok";
  click(win, doc.getElementById("catSubmit"));
  await flush();
  t.ok(sent.length === 2 && !doc.getElementById("catalogSuccess").hidden && downloads.length === 1, "catalog: the retry succeeds and the download starts");
}
{
  // both footers offer the catalog
  t.ok(homeDom().window.document.querySelector('.footer a[href="products.html#/catalog"]') && catalogDom("#/products").window.document.querySelector('.footer a[href="products.html#/catalog"]'), "footer links the catalog download on the homepage and the catalog template");
  t.ok(/Download the Catalog \(PDF\)/.test(homeDom().window.document.querySelector('.footer a[href="products.html#/catalog"]').textContent), "footer link says what it is");
}
{
  // SPA-mode navigation to an info page from a nav link
  const dom = catalogDom("#/products"); const win = dom.window, doc = win.document;
  click(win, doc.querySelector('.nav a[href="products.html#/about"]'));
  t.ok(!doc.getElementById("viewPage").hidden && doc.querySelector("#pageMount h1"), "nav link -> about renders in SPA mode");
}
t.ok(catalogDom("#/products/hats/nope").window.document.getElementById("productDetail").textContent.includes("Product not found"), "product not-found");

/* Product CTAs must fit the ~38% info column. jsdom does not layout, so lock the rule that stacks them. */
{
  const css = read("css/catalog.css");
  t.ok(/grid-template-columns:\s*minmax\(0,\s*1\.65fr\)\s*minmax\(0,\s*1fr\)/.test(css), "product page keeps the wide (~62%) image column");
  t.ok(/\.pd__media,\s*\.pd__info\s*\{\s*min-width:\s*0/.test(css), "product grid children can shrink (min-width: 0)");
  t.ok(/@media\s*\(min-width:\s*901px\)\s*\{[^}]*\.pd__ctas\s*\{[^}]*grid-auto-flow:\s*row/.test(css), "product CTAs stack full width inside the narrow info column");
}

/* ---------- 6. collections (Phase 8.4) ---------- */
t.ok(COLS.length === 5 && COLS.every((c) => c.products.length >= 5 && c.intro && c.framing && c.directAnswer && c.hook && c.hook.cta), "5 collections with >= 5 pieces, intro, framing, answer, hook");
COLS.forEach((c) => c.products.forEach((s) => t.ok(prodBy[s] && prodBy[s].collections.includes(c.slug), c.slug + ": member exists + annotated: " + s)));
{
  const doc = catalogDom("#/collections").window.document;
  t.ok(!doc.getElementById("viewPage").hidden && doc.querySelectorAll("#pageMount .gcard--collection").length === 5 && doc.querySelector("#pageMount h1"), "collections index renders 5 cards");
  auditDoc(doc, "[collections]");
}
for (const c of COLS) {
  const doc = catalogDom("#/collections/" + c.slug).window.document;
  const m = doc.getElementById("pageMount");
  t.ok(m.querySelector("h1") && m.querySelector("h1").textContent === (c.h1 || c.title), c.slug + ": collection h1");
  t.ok(m.querySelectorAll(".pcard").length === c.products.length && !m.querySelector(".pt-tier") && !m.querySelector("[data-add]"), c.slug + ": product cards without pricing UI");
  t.ok(m.querySelector(".category-answer") && /\d/.test(m.querySelector(".category-answer").textContent), c.slug + ": direct answer with a number");
  t.ok(m.querySelector('.collection-hook a[href="products.html#/bespoke?collection=' + c.slug + '"]'), c.slug + ": bespoke hook link");
  auditDoc(doc, "[collection:" + c.slug + "]");
}
{
  const p = PRODS.find((x) => x.collections.length);
  const doc = catalogDom("#/products/" + p.category + "/" + p.slug).window.document;
  t.ok(p.collections.every((s) => doc.querySelector('.pd__collections a[href="products.html#/collections/' + s + '"]')), "product page lists its collections");
  const cat = catalogDom("#/products/" + p.category).window.document;
  t.ok(cat.querySelector('#categoryGuide a[href="products.html#/collections/' + p.collections[0] + '"]'), "category page links the collections curating it");
  const b = catalogDom("#/bespoke?collection=sports-wellness").window.document;
  t.ok(b.getElementById("bf-category").value === "Multiple Categories" && /Sports & Wellness/.test(b.getElementById("bf-notes").value), "bespoke ?collection= prefills category + notes");
}
t.ok(catalogDom("#/collections/nope").window.document.getElementById("pageMount").textContent.includes("Collection not found"), "collection not-found");

/* The owner's product rules (2026-12-05): customer-facing copy never offers gift wrap,
   states a canvas weight in ounces, or names an embroidery-thread brand. */
{
  const fs = require("fs");
  const path = require("path");
  const root = path.join(__dirname, "..");
  const files = [];
  function walk(dir) {
    if (!fs.existsSync(dir)) return;
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(p);
      else if (/\.(html|md|json|txt)$/.test(ent.name)) files.push(p);
    }
  }
  walk(path.join(root, "content"));
  walk(path.join(root, "dist"));
  const rules = [
    [/gift wrap/i, "gift wrap"],
    [/gift packaging/i, "gift packaging"],
    [/\d+\s?oz\b/i, "a weight in ounces"],
    [/Gunold|Madeira|Isacord|Gütermann|Gutermann|Robison-Anton|\bCoats\b/i, "a thread brand"],
    [/\$\d[\d,.]*\s*=\s*\$\d/, "an order total (price equals price)"],
    [/comes to\s+\$\d/i, "an order total (comes to $)"],
    [/\border of \d[\d,]*[^.\n]{0,80}\$\d/i, "an order total (order of N … $)"]
  ];
  const hits = [];
  for (const file of files) {
    const text = fs.readFileSync(file, "utf8");
    for (const [re, label] of rules) {
      re.lastIndex = 0;
      if (re.test(text)) hits.push(path.relative(root, file) + " contains " + label);
    }
  }
  t.ok(fs.existsSync(path.join(root, "dist", "index.html")), "built HTML is present for the product-rules scan");
  t.ok(hits.length === 0, "content and built HTML keep the product rules" + (hits.length ? ": " + hits.slice(0, 6).join("; ") : ""));
}

/* Quoted above 1,000 applies only to the Sovereign and the Atelier.
   Every other product keeps, and still shows, its higher tiers. */
{
  const capped = { "atelier-woven-tote": "200,500,1000", "sovereign-leather-strap-tote": "200,500,1000" };
  const higher = ALL_PRODS.filter((p) => !capped[p.slug] && p.tiers.some((tier) => tier.qty > 1000 && typeof tier.price === "number"));
  t.ok(higher.some((p) => p.slug === "cloud-fleece-slipper") && higher.some((p) => p.slug === "linear-ribbed-slipper") && higher.some((p) => p.slug === "lattice-waffle-slipper") && higher.some((p) => p.slug === "verdant-eco-friendly-slipper"), "all four slippers keep tiers above 1,000");
  t.ok(higher.some((p) => p.slug === "solace-sleeping-mask"), "the sleep mask keeps its tier above 1,000");
  const slipperLadder = "1000,2500,5000";
  ["cloud-fleece-slipper", "linear-ribbed-slipper", "lattice-waffle-slipper", "verdant-eco-friendly-slipper"].forEach((slug) => {
    t.ok(prodBy[slug].tiers.map((tier) => tier.qty).join() === slipperLadder, slug + " ladder is still 1,000 / 2,500 / 5,000");
  });
  t.ok(prodBy["solace-sleeping-mask"].tiers.map((tier) => tier.qty).join() === "250,500,1000,2000", "sleep mask ladder still ends at 2,000");
  t.ok(prodBy["atelier-woven-tote"].quoteAboveMax === true && prodBy["sovereign-leather-strap-tote"].quoteAboveMax === true, "only the two totes are flagged from their data");
  t.ok(higher.every((p) => p.quoteAboveMax !== true) && prodBy["cloud-fleece-slipper"].quoteAboveMax !== true && prodBy["solace-sleeping-mask"].quoteAboveMax !== true, "slippers, the sleep mask and every other higher ladder stay open");
  ["scout-bandana", "voyager-travel-bowl", "harbor-rope-toy"].forEach((slug) => {
    t.ok(prodBy[slug].tiers.map((tier) => tier.qty).join() === "200,500,1000,2500", slug + " draft ladder still includes 2,500");
  });
  higher.forEach((p) => {
    const doc = catalogDom("#/products/" + p.category + "/" + p.slug).window.document;
    const shown = [...doc.querySelectorAll('[data-tier-for="' + p.slug + '"] .pt-tier__qty')].map((el) => el.textContent);
    const lastQty = p.tiers[p.tiers.length - 1].qty;
    p.tiers.filter((tier) => tier.qty > 1000).forEach((tier) => {
      const label = tier.qty.toLocaleString("en-US") + (tier.qty === lastQty ? "+" : "");
      t.ok(shown.includes(label), p.slug + " still shows the " + label + " tier");
    });
  });
  Object.keys(capped).forEach((slug) => {
    const p = prodBy[slug];
    t.ok(p.tiers.map((tier) => tier.qty).join() === capped[slug], slug + " ladder still ends at 1,000");
    const doc = catalogDom("#/products/bags/" + slug).window.document;
    const shown = [...doc.querySelectorAll('[data-tier-for="' + slug + '"] .pt-tier__qty')].map((el) => el.textContent);
    t.ok(shown.join() === "200,500,1,000", slug + " page shows 200, 500 and 1,000 with no plus on the ceiling");
    t.ok(doc.querySelector(".pt__above") && doc.querySelector(".pt__above").textContent === "Above 1,000: quoted on request", slug + ": product page notes the ceiling");
    const card = catalogDom("#/products/bags").window.document.querySelector('.pcard[data-product="' + slug + '"]');
    t.ok(card.querySelector(".pcard__low").textContent === "As low as " + (slug === "atelier-woven-tote" ? "$58.99" : "$17.99") + " at 1,000", slug + ": card last tier has no plus");
    t.ok(card.querySelector(".pcard__above").textContent === "Above 1,000: quoted on request", slug + ": card notes the ceiling");
  });
  const slipDoc = catalogDom("#/products/slippers/cloud-fleece-slipper").window.document;
  const slipQty = [...slipDoc.querySelectorAll('[data-tier-for="cloud-fleece-slipper"] .pt-tier__qty')].map((el) => el.textContent);
  t.ok(slipQty.join() === "1,000,2,500,5,000+", "slipper ladder still ends 5,000+");
  t.ok(!slipDoc.querySelector(".pt__above"), "slipper page has no ceiling note");
  const maskDoc = catalogDom("#/products/accessories/solace-sleeping-mask").window.document;
  const maskQty = [...maskDoc.querySelectorAll('[data-tier-for="solace-sleeping-mask"] .pt-tier__qty')].map((el) => el.textContent);
  t.ok(maskQty[maskQty.length - 1] === "2,000+", "sleep mask last tier stays 2,000+");
  const qdom = catalogDom("#/products/bags/atelier-woven-tote");
  const qwin = qdom.window;
  qwin.HLQuote.add("atelier-woven-tote", 1500);
  qwin.HLQuote.add("cloud-fleece-slipper", 5000);
  qwin.location.hash = "#/quote";
  qwin.dispatchEvent(new qwin.Event("hashchange"));
  const quote = qdom.window.document.getElementById("quoteMount");
  const atLine = quote.querySelector('[data-qline="atelier-woven-tote"]');
  const slipLine = quote.querySelector('[data-qline="cloud-fleece-slipper"]');
  t.ok(atLine.textContent.includes("1,000 units") && !atLine.textContent.includes("1,000+") && atLine.textContent.includes("Above 1,000: quoted on request"), "quote hint closes the Atelier at 1,000 and shows the note");
  t.ok(atLine.querySelector("[data-qline-total] strong").textContent === "$88,485.00", "quote line total maths for 1,500 Atelier units is unchanged");
  t.ok(slipLine.textContent.includes("5,000+ pairs") && !slipLine.textContent.includes("quoted on request"), "quote hint keeps the slipper tier open");
}
{
  const pricing = catalogDom("#/pricing").window.document;
  t.ok(pricing.querySelector("#pageMount h1") && pricing.querySelectorAll("#pageMount tbody tr").length === PRODS.length, "pricing matrix renders one row per live product");
  t.ok(!/\blogo\b/i.test(pricing.getElementById("pageMount").textContent), "pricing body does not say logo");
  const specIndex = catalogDom("#/specs").window.document;
  t.ok(specIndex.querySelector("#pageMount h1") && specIndex.querySelector("#pageMount h1").textContent === "Spec sheets", "spec index renders");
  t.ok(PRODS.every((p) => specIndex.querySelector('#pageMount a[href="products.html#/specs/' + p.slug + '"]')), "spec index links every live sheet");
  const spec = catalogDom("#/specs/atelier-woven-tote").window.document;
  t.ok(/hand-woven vegan leather/i.test(spec.body.textContent) && /branded patch/i.test(spec.body.textContent) && !/\btag\b/i.test(spec.getElementById("pageMount").textContent), "SPA Atelier spec");
  const packet = catalogDom("#/procurement").window.document;
  t.ok(/Ramzi Ali, Sales Manager/.test(packet.body.textContent) && packet.getElementById("vendorPacketForm"), "SPA procurement packet");
  const summer = catalogDom("#/programs/summer-pool-beach").window.document;
  t.ok(summer.querySelector("#program-marquis-bottle") && /For anywhere and any activity/.test(summer.body.textContent), "SPA summer set frames the bottle");
}

/* Mobile contents chips (guides, programs, about). The desktop numeral column is 30px.
   Leaving that grid on while the numeral is hidden pins each label in 30px and the chips stack. */
{
  const css = read("css/system.css");
  const blocks = css.split("@media (max-width: 900px)").slice(1);
  const chip = blocks.find((block) => /\.guide-toc li a \{[^}]*white-space:\s*nowrap/.test(block));
  const li = chip && chip.match(/\.guide-toc li \{([^}]*)\}/);
  const link = chip && chip.match(/\.guide-toc li a \{([^}]*)\}/);
  const ol = chip && chip.match(/\.guide-toc ol \{([^}]*)\}/);
  t.ok(!!chip && li && /display:\s*flex/.test(li[1]) && /grid-template-columns:\s*none/.test(li[1]) && !/grid-template-columns:\s*30px/.test(li[1]), "mobile guide-toc items drop the 30px numeral grid");
  t.ok(link && /white-space:\s*nowrap/.test(link[1]) && /min-height:\s*44px/.test(link[1]), "mobile guide-toc links stay on one line with a 44px tap height");
  t.ok(ol && /overflow-x:\s*auto/.test(ol[1]) && !/100vw/.test(ol[1]), "mobile guide-toc row scrolls inside the column");
  const gutter = blocks.find((block) => block.includes(".guide-layout") && block.includes("overflow-x: clip"));
  t.ok(gutter && /max-width:\s*calc\(100% \+ 2 \* var\(--pad\)\)/.test(gutter) && !/100vw/.test(gutter), "mobile contents strip is clipped to the column, not the viewport unit");
}

})().then(() => t.done()).catch((e) => { console.error(e); process.exit(1); });
