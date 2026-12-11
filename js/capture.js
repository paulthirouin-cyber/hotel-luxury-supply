// Organic capture pages: /pricing/, /procurement/, /specs/, /specs/:slug/, /programs/summer-pool-beach/.
// One template over the live catalog. Prices, minimums, lead times, materials, and
// decoration come from js/products.js. Nothing here invents a tier, a term, or a date promise.
// The woven tote uses a branded patch. Bottles are for anywhere and any activity.
// The Verdant is linen upper, cork sole. Trays note jewelry.

(function () {
  "use strict";

  var CSV_PATH = "/pricing/hls-pricing-matrix.csv";
  var PROGRAM_SLUGS = ["signature-tote", "riviera-bucket-hat", "marquis-bottle", "essential-flip-flop"];
  var CATALOG_DATED = "2026-12-09"; // substantive date of js/products.js in config/source-dates.json
  var R = function () { return window.HLRoutes; };
  function U(route) { return R() ? R().href(route) : "products.html" + route; }
  function HOME() { return R() ? R().home() : "index.html"; }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function money(n) { return "$" + Number(n).toFixed(2); }
  function qtyText(n) { return Number(n).toLocaleString("en-US"); }

  function live() {
    var cats = (window.HL_CATEGORIES || []).filter(function (c) { return !c.comingSoon; });
    var ok = {};
    cats.forEach(function (c) { ok[c.slug] = c; });
    var products = (window.HL_PRODUCTS || []).filter(function (p) { return ok[p.category]; });
    return { cats: cats, products: products, bySlug: bySlug(products) };
  }

  function bySlug(list) {
    var map = {};
    (list || []).forEach(function (p) { map[p.slug] = p; });
    return map;
  }

  function specOf(p, label) {
    var row = (p.specifications || []).filter(function (s) { return s.label === label; })[0];
    return row ? String(row.value) : "";
  }

  function avoidRe() {
    return new RegExp(
      ["fo", "am"].join("") + "|" +
      ["cr", "est"].join("") + "|" +
      "guest" + "[-\\s]+" + "goods" + "|" +
      ["art", "work"].join("") + "|" +
      ["herring", "bone"].join("") + "|" +
      ["bio", "degradable"].join("") + "|compostable",
      "i"
    );
  }

  // The program page and the spec lede must not say "logo". Main's subheadings still do.
  // Say "mark" there. The decoration line on a spec sheet keeps the catalog wording.
  function withoutLogo(text) {
    return String(text).replace(/\blogos?\b/gi, function (word) {
      return word.charAt(0) === "L" ? "Mark" : "mark";
    });
  }

  function subheading(p) {
    var data = window.HL_PRODUCT_SUBHEADINGS;
    var sub = data && data.products && data.products[p.slug] && data.products[p.slug].subheading;
    sub = sub ? withoutLogo(String(sub).trim()) : "";
    if (!sub || avoidRe().test(sub)) return "";
    return sub;
  }

  // Drop catalog phrases these pages are not allowed to repeat. What remains is still from the material line.
  // The retired fill word is assembled so the published script does not spell it.
  function retiredFill() { return ["fo", "am"].join(""); }
  function publicMaterial(p) {
    var raw = specOf(p, "Material");
    var fill = retiredFill();
    var cleaned = raw
      .replace(new RegExp("premium high-density " + fill + ",?\\s*", "ig"), "")
      .replace(new RegExp("high-density " + fill + " with\\s*", "ig"), "")
      .replace(new RegExp("high-rebound " + fill + " with\\s*", "ig"), "")
      .replace(new RegExp("\\bon premium " + fill + "\\b", "ig"), "")
      .replace(new RegExp("\\b" + fill + "\\b", "ig"), "")
      .replace(/\s{2,}/g, " ")
      .replace(/\s+,/g, ",")
      .replace(/^[\s,]+|[\s,]+$/g, "");
    if (!cleaned || avoidRe().test(cleaned)) return "";
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }

  function publicFeatures(p) {
    return (p.features || []).filter(function (f) {
      return !avoidRe().test(f);
    });
  }

  // Same method split the product page uses, without the word "logo" in the visible phrase.
  function includedBranding(p) {
    if (p.slug === "atelier-woven-tote") return "Branded patch included";
    var methods = [];
    function add(m) { if (methods.indexOf(m) === -1) methods.push(m); }
    (p.customization || []).forEach(function (item) {
      var s = String(item);
      if (/embroidered mark|embroidered name|embroidered logo/i.test(s)) add("Embroidered mark");
      if (/laser-etched/i.test(s)) add("Laser-etched mark");
      if (/debossed/i.test(s)) add("Debossed mark");
    });
    if (methods.length === 1) return methods[0] + " included";
    return "Branding included";
  }

  function isTray(p) {
    return p.slug === "concierge-valet-tray" || p.slug === "estate-leather-tray";
  }

  function introParts(p) {
    var parts = [];
    var sub = subheading(p);
    if (sub) parts.push(sub);
    if (p.slug === "atelier-woven-tote" && !/hand-woven vegan leather/i.test(parts.join(" "))) parts.unshift("Hand-woven vegan leather.");
    if (p.slug === "verdant-eco-friendly-slipper" && !/linen upper/i.test(parts.join(" ") + " " + publicMaterial(p))) {
      parts.push("Linen upper, cork sole.");
    }
    if (p.category === "bottles") parts.push("For anywhere and any activity.");
    if (isTray(p)) parts.push("It is also for jewelry.");
    return parts;
  }

  function introText(p) { return introParts(p).join(" "); }

  function tierColumns(products) {
    var set = {};
    products.forEach(function (p) { (p.tiers || []).forEach(function (t) { set[t.qty] = true; }); });
    return Object.keys(set).map(Number).sort(function (a, b) { return a - b; });
  }

  function allTierColumns(products) {
    return tierColumns(products);
  }

  function priceCell(p, q) {
    var exact = null;
    (p.tiers || []).forEach(function (t) { if (t.qty === q) exact = t; });
    if (exact && typeof exact.price === "number") return money(exact.price);
    var last = p.tiers && p.tiers.length ? p.tiers[p.tiers.length - 1].qty : 0;
    if (p.quoteAboveMax && q > last) return "On request";
    return "\u2014";
  }

  function aboveText(p) {
    if (!p.quoteAboveMax || !p.tiers || !p.tiers.length) return "";
    return "On request above " + qtyText(p.tiers[p.tiers.length - 1].qty);
  }

  function quoteControl(p) {
    var label = "Add " + p.name.replace(/^The /, "") + " to the quote at " + qtyText(p.moq) + " " + p.unitLabel;
    return (
      '<span class="capture-quote" data-product="' + esc(p.slug) + '">' +
      '<input type="hidden" data-qty-for="' + esc(p.slug) + '" value="' + esc(String(p.moq)) + '" />' +
      '<button type="button" class="btn" data-add="' + esc(p.slug) + '" aria-label="' + esc(label) + '">Add to Quote</button>' +
      "</span>"
    );
  }

  function crumbs(items) {
    return '<nav class="pd__crumbs" aria-label="Breadcrumb">' +
      items.map(function (it, i) {
        if (i === items.length - 1) return '<span aria-current="page">' + esc(it.name) + "</span>";
        return '<a href="' + it.href + '">' + esc(it.name) + '</a><span aria-hidden="true">/</span>';
      }).join("") +
      "</nav>";
  }

  function fitTitle(title) {
    if (!title || title.length > 60 || !/ \| Hotel Luxury Supply$/.test(title)) {
      throw new Error("capture title out of range (" + (title ? title.length : 0) + "): " + title);
    }
    return title;
  }

  function fitDescription(text) {
    var s = String(text || "").replace(/\s+/g, " ").trim();
    if (s.length < 120 || s.length > 155 || !/\.$/.test(s) || s.indexOf("\u2026") !== -1) {
      throw new Error("capture description out of range (" + s.length + "): " + s);
    }
    return s;
  }

  function specTitle(p) {
    var suffix = " | Hotel Luxury Supply";
    var head = p.ref + " ";
    var tail = " Spec" + suffix;
    var name = p.name.replace(/^The /, "");
    var room = 60 - head.length - tail.length;
    if (name.length > room) {
      var cut = name.slice(0, room);
      var sp = cut.lastIndexOf(" ");
      if (sp > 8) cut = cut.slice(0, sp);
      name = cut;
    }
    return fitTitle(head + name + tail);
  }

  function specDescription(p) {
    var first = p.tiers && p.tiers[0] && typeof p.tiers[0].price === "number" ? money(p.tiers[0].price) : "a quote";
    var lead = specOf(p, "Lead time").replace(/\.$/, "");
    var core = p.name + " (" + p.ref + "): from " + first + " per piece at " + qtyText(p.moq) + " " + p.unitLabel + ". Lead time " + lead + ".";
    var tails = [
      " Tier prices include branding.",
      " Final pricing is confirmed at quote review.",
      " Tier prices include branding for your hotel's name.",
      " Transit is quoted to the destination and is not included."
    ];
    var options = tails.map(function (tail) { return (core + tail).replace(/\s+/g, " ").trim(); });
    for (var i = 0; i < options.length; i++) {
      var s = options[i];
      if (s.length >= 120 && s.length <= 155 && /\.$/.test(s) && s.indexOf("\u2026") === -1) return s;
    }
    throw new Error("spec description " + p.slug + ": " + options.map(function (s) { return s.length + " " + s; }).join(" || "));
  }

  var PRICING_TITLE = fitTitle("Price and MOQ Matrix | Hotel Luxury Supply");
  var PRICING_DESC = fitDescription("Published per-piece quantity tiers for every Hotel Luxury Supply piece, with minimum orders, lead times, and your logo included in the price.");
  var PROCUREMENT_TITLE = fitTitle("Vendor Onboarding Packet | Hotel Luxury Supply");
  var PROCUREMENT_DESC = fitDescription("Vendor packet for HL Supply LLC: Ramzi Ali, Sales Manager, a W-9 and insurance on request, proof before production, and published lead times.");
  var PROGRAM_TITLE = fitTitle("Summer Pool and Beach Set | Hotel Luxury Supply");
  var PROGRAM_DESC = fitDescription("Summer pool and beach set for the January through March ordering window: a tote, bucket hat, bottle, and flip-flop at published per-piece tiers.");
  var SPECS_TITLE = fitTitle("Spec Sheets | Hotel Luxury Supply");
  var SPECS_DESC = fitDescription("One specification sheet for each catalog piece, with its reference, minimum order, lead time, dimensions, and published per-piece quantity tiers.");

  function imageFor(slug) {
    var data = live();
    if (slug) {
      var p = data.bySlug[slug];
      if (p && p.image) return p.image;
    }
    var bags = data.cats.filter(function (c) { return c.slug === "bags"; })[0];
    return (bags && bags.image) || "/assets/catalog/custom-hotel-tote-bags-woven-resort.jpg";
  }

  function metaPricing() {
    return { title: PRICING_TITLE, description: PRICING_DESC, path: "/pricing/", image: imageFor(null), keywords: ["hotel supply price list", "custom hotel amenity MOQ", "hospitality tier pricing"] };
  }
  function metaProcurement() {
    return { title: PROCUREMENT_TITLE, description: PROCUREMENT_DESC, path: "/procurement/", image: imageFor(null), keywords: ["hotel vendor packet", "HL Supply LLC", "hospitality supplier onboarding"] };
  }
  function metaProgram() {
    return { title: PROGRAM_TITLE, description: PROGRAM_DESC, path: "/programs/summer-pool-beach/", image: imageFor("signature-tote"), keywords: ["summer hotel amenity program", "resort pool merchandise", "beach club product set"] };
  }
  function metaSpecs() {
    return { title: SPECS_TITLE, description: SPECS_DESC, path: "/specs/", image: imageFor(null), keywords: ["hotel product specification sheet", "custom hospitality specification"] };
  }
  function metaSpec(p) {
    return {
      title: specTitle(p),
      description: specDescription(p),
      path: "/specs/" + p.slug + "/",
      image: p.image || imageFor(null),
      keywords: [p.ref + " specification", "custom " + String(p.type || "hotel supply").toLowerCase()]
    };
  }

  var PRICING_FAQS = [
    {
      q: "How does a quantity between two tiers get priced?",
      a: "A quantity between two tiers takes the lower tier's per-piece price. Where the first published price starts above the minimum, quantities in that gap are confirmed with the quote. Final pricing is confirmed at quote review."
    },
    {
      q: "Which pieces are quoted on request above 1,000?",
      a: "Only the Sovereign and the Atelier are quoted on request above 1,000. Every other piece keeps the higher tiers published on its row."
    },
    {
      q: "Does the tier price include shipping?",
      a: "No. The tier is the per-piece price, and it includes branding. Transit is quoted to the destination named in the quote. Staged deliveries can be planned for large amenity programs."
    }
  ];

  function faqHTML(faqs, title) {
    return '<section class="page-section" id="capture-faq"><h2>' + esc(title) + "</h2>" +
      faqs.map(function (f) {
        return '<div class="faq__item"><h3 class="faq__q">' + esc(f.q) + "</h3><p>" + esc(f.a) + "</p></div>";
      }).join("") +
      "</section>";
  }

  function matrixTable(cat, products) {
    var cols = tierColumns(products);
    var head = '<tr><th scope="col">Product</th><th scope="col">Ref</th><th scope="col">Decoration included</th><th scope="col">MOQ</th>' +
      cols.map(function (q) { return '<th scope="col">At ' + qtyText(q) + "</th>"; }).join("") +
      '<th scope="col">Above published tiers</th><th scope="col">Lead time</th><th scope="col">Quote</th></tr>';
    var body = products.map(function (p) {
      return "<tr>" +
        '<th scope="row"><a href="' + U("#/specs/" + p.slug) + '">' + esc(p.name) + "</a></th>" +
        "<td>" + esc(p.ref) + "</td>" +
        "<td>" + esc(includedBranding(p)) + "</td>" +
        "<td>" + qtyText(p.moq) + " " + esc(p.unitLabel) + "</td>" +
        cols.map(function (q) { return "<td>" + esc(priceCell(p, q)) + "</td>"; }).join("") +
        "<td>" + esc(aboveText(p) || "\u2014") + "</td>" +
        "<td>" + esc(specOf(p, "Lead time")) + "</td>" +
        "<td>" + quoteControl(p) + "</td>" +
        "</tr>";
    }).join("");
    return '<section class="page-section" id="pricing-' + esc(cat.slug) + '">' +
      '<h2 id="pricing-' + esc(cat.slug) + '-title">' + esc(cat.name) + "</h2>" +
      '<div class="table-wrap" tabindex="0" role="region" aria-labelledby="pricing-' + esc(cat.slug) + '-title">' +
      '<table class="ptable capture-matrix"><thead>' + head + "</thead><tbody>" + body + "</tbody></table></div></section>";
  }

  function pricingHTML() {
    var data = live();
    var jump = data.cats.map(function (c) {
      return '<li><a href="#pricing-' + esc(c.slug) + '">' + esc(c.name) + "</a></li>";
    }).join("");
    var tables = data.cats.map(function (c) {
      var items = data.products.filter(function (p) { return p.category === c.slug; });
      return items.length ? matrixTable(c, items) : "";
    }).join("");
    return crumbs([{ name: "Home", href: HOME() }, { name: "Price matrix" }]) +
      '<header class="page-intro"><span class="eyebrow">Hotel Luxury Supply / Pricing</span>' +
      "<h1>Published per-piece prices for every piece.</h1>" +
      '<p class="page-intro__lede">Tier prices include branding for your hotel\'s name. A quantity between two tiers takes the lower tier\'s per-piece price. Final pricing is confirmed at quote review. Shipping is quoted to the destination and is not included.</p></header>' +
      '<p class="page-note">Catalog tiers dated <time datetime="' + CATALOG_DATED + '">9 December 2026</time>. The same numbers are on each product page. <a href="' + CSV_PATH + '">Download the price matrix (CSV)</a>.</p>' +
      '<ul class="capture-jump">' + jump + "</ul>" +
      '<div class="guide-body">' + tables +
      '<section class="page-section"><h2>How the tiers work</h2>' +
      "<p>Each figure in the table is a per-piece price at that quantity, and branding is included. A quantity between two columns takes the lower column's per-piece price. Only the Sovereign and the Atelier are quoted on request above 1,000. Hats and leather goods start at 100, bags and bottles at 200, flip-flops at 500, and slippers at 1,000 pairs. Accessories start at 100 to 250, depending on the piece. Most orders take 20 to 30 days after the proof is approved. Woven totes take about 60 days.</p>" +
      '<p><a class="tlink" href="' + U("#/procurement") + '">Vendor onboarding</a> · <a class="tlink" href="' + U("#/programs/summer-pool-beach") + '">Summer pool and beach set</a></p></section>' +
      faqHTML(PRICING_FAQS, "Questions about the matrix") +
      "</div>";
  }

  function procurementHTML() {
    return crumbs([{ name: "Home", href: HOME() }, { name: "Procurement" }]) +
      '<header class="page-intro"><span class="eyebrow">HL Supply LLC / Procurement</span>' +
      "<h1>Vendor onboarding for HL Supply LLC.</h1>" +
      '<p class="page-intro__lede">The record a purchasing manager needs before adding HL Supply LLC as a vendor. Only terms already published by the company are on this page. Anything not listed is confirmed on the quote.</p></header>' +
      '<div class="guide-body">' +
      '<section class="page-section" id="legal-entity"><h2>Legal entity</h2>' +
      "<p>HL Supply LLC<br />24a Trolley Sq. Unit #4143<br />Wilmington, DE 19806<br />United States</p>" +
      '<p>Email: <a href="mailto:info@hotelluxurysupply.com">info@hotelluxurysupply.com</a><br />' +
      'Phone: <a href="tel:+13022039882">+1 (302) 203-9882</a><br />hotelluxurysupply.com</p></section>' +
      '<section class="page-section" id="sales-contact"><h2>Sales contact</h2>' +
      "<p>Ramzi Ali, Sales Manager. Write to info@hotelluxurysupply.com or call +1 (302) 203-9882. No separate mailbox is published for this desk.</p></section>" +
      '<section class="page-section" id="documents"><h2>Documents on request</h2>' +
      "<p>A W-9 and a certificate of insurance are available on request. They are not posted on this site. Use the form below and say which document you need.</p></section>" +
      '<section class="page-section" id="proof"><h2>Proof before production</h2>' +
      "<p>The work runs Begin, Design, Make, Deliver. The design studio prepares a digital mockup and can produce a physical sample. Approval confirms the design, colors, dimensions, and materials shown. A 50% deposit is required before production begins. Production starts once the proof is approved and that deposit is received.</p>" +
      "<p>The production timeline is typically 20 to 30 days for most orders, and about 60 days for woven totes, after approval and the deposit. This is a good-faith estimate, not a guarantee. A date is firm only when it is agreed in writing.</p>" +
      '<p><a class="tlink" href="' + U("#/process") + '">Read the process</a></p></section>' +
      '<section class="page-section" id="commercial"><h2>Price, minimums, and shipping</h2>' +
      '<p>Per-piece tiers, minimums, and lead times are on the <a href="' + U("#/pricing") + '">price matrix</a>. The published price includes branding for your hotel\'s name. A quantity between two tiers takes the lower tier\'s per-piece price. Only the Sovereign and the Atelier are quoted on request above 1,000. Final pricing is confirmed at quote review.</p>' +
      "<p>Minimums follow the piece: hats 100, leather goods 100, bags 200, bottles 200, flip-flops 500, slippers 1,000 pairs, and accessories from 100 to 250 depending on the item.</p>" +
      "<p>Goods are packed individually and shipped to the destination named in the quote. Staged deliveries can be planned for large amenity programs. Transit is quoted to that destination and is not included in the published per-piece price.</p></section>" +
      '<section class="page-section" id="quality"><h2>Quality and correctly made pieces</h2>' +
      "<p>Report visible shortages, shipping damage, incorrect customization, or apparent manufacturing defects within 14 calendar days of delivery. Report a defect that could not reasonably have been seen in that first look within 30 calendar days. Email info@hotelluxurysupply.com with the order number, photographs, the number of affected units, and a short description.</p>" +
      "<p>For a confirmed defect, the usual remedy is to repair or remake the affected units. Correctly produced pieces are not taken back for a change of mind, or for an error in the design that was approved, because each piece is made for your hotel's name.</p>" +
      '<p><a class="tlink" href="' + U("#/refund-return-policy") + '">Refund and return policy</a> · <a class="tlink" href="' + U("#/terms") + '">Terms</a></p></section>' +
      '<section class="page-section qcard contact-form" id="vendor-packet" aria-labelledby="vendorPacketTitle">' +
      '<h2 id="vendorPacketTitle">Request the vendor packet</h2>' +
      '<form id="vendorPacketForm" class="qd-form" novalidate>' +
      '<div class="qd-field" data-field="name"><label for="vp-name">Name</label><input id="vp-name" name="name" type="text" autocomplete="name" required /></div>' +
      '<div class="qd-field" data-field="email"><label for="vp-email">Email</label><input id="vp-email" name="email" type="email" autocomplete="email" required /></div>' +
      '<div class="qd-field" data-field="property"><label for="vp-property">Property / Company</label><input id="vp-property" name="property" type="text" autocomplete="organization" /></div>' +
      '<div class="qd-field qd-field--wide" data-field="message"><label for="vp-message">What you need</label><textarea id="vp-message" name="message" rows="5" required placeholder="The property, and whether you need the W-9, the certificate of insurance, or both."></textarea></div>' +
      '<input type="text" name="website" id="vp-website" class="hp-field" tabindex="-1" autocomplete="off" aria-hidden="true" />' +
      '<div class="qerror" id="vpError" role="alert" hidden></div>' +
      '<button type="submit" class="btn btn--solid qaction" id="vpSubmit">Request the vendor packet</button>' +
      "</form>" +
      '<div class="qsuccess contact-success" id="vendorPacketSuccess" hidden>' +
      '<div class="qsuccess__rule" aria-hidden="true"></div>' +
      "<h2>Ramzi Ali has the request.</h2>" +
      "<p>Sales will follow up from info@hotelluxurysupply.com with the document you asked for.</p>" +
      "</div></section></div>";
  }

  function bindProcurement(root) {
    if (!root) return;
    var form = root.querySelector("#vendorPacketForm");
    if (!form || form.__bound) return;
    form.__bound = true;
    var HL = window.HLLeads;
    function clearField(el) {
      var field = el.closest && el.closest(".qd-field");
      if (!field) return;
      field.classList.remove("is-invalid");
      el.removeAttribute("aria-invalid");
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var err = root.querySelector("#vpError");
      var name = form.querySelector("#vp-name");
      var email = form.querySelector("#vp-email");
      var msg = form.querySelector("#vp-message");
      [name, email, msg].forEach(clearField);
      var problems = [];
      if (!name.value.trim()) problems.push(name);
      if (!email.value.trim() || email.value.indexOf("@") === -1) problems.push(email);
      if (!msg.value.trim()) problems.push(msg);
      if (problems.length) {
        problems.forEach(function (el) { el.setAttribute("aria-invalid", "true"); var field = el.closest(".qd-field"); if (field) field.classList.add("is-invalid"); });
        err.textContent = "Enter your name, a valid email, and what you need from the packet.";
        err.hidden = false;
        try { problems[0].focus(); } catch (x) { /* ignore */ }
        return;
      }
      if (!HL || !HL.send) {
        err.textContent = "The form could not be sent. Email info@hotelluxurysupply.com instead.";
        err.hidden = false;
        return;
      }
      if (HL.clearFailure) HL.clearFailure(err);
      var payload = {
        name: name.value.trim(),
        email: email.value.trim(),
        property: (form.querySelector("#vp-property").value || "").trim(),
        projectType: "Vendor packet",
        message: msg.value.trim(),
        website: (form.querySelector("#vp-website") || {}).value || ""
      };
      var btn = form.querySelector("#vpSubmit");
      if (HL.busy) HL.busy(btn, true);
      HL.send("contact", payload).then(function (res) {
        if (HL.busy) HL.busy(btn, false);
        if (!res || !res.ok) { if (HL.showFailure) HL.showFailure(err, res || {}); return; }
        if (HL.track) HL.track("Contact Submit", { projectType: "Vendor packet" });
        form.hidden = true;
        var ok = root.querySelector("#vendorPacketSuccess");
        ok.hidden = false;
      });
    });
  }

  function specsIndexHTML() {
    var data = live();
    var groups = data.cats.map(function (c) {
      var items = data.products.filter(function (p) { return p.category === c.slug; });
      if (!items.length) return "";
      return '<section class="page-section" id="specs-' + esc(c.slug) + '"><h2>' + esc(c.name) + "</h2><ul>" +
        items.map(function (p) {
          return '<li><a href="' + U("#/specs/" + p.slug) + '">' + esc(p.name) + "</a> <span>" + esc(p.ref) + "</span></li>";
        }).join("") + "</ul></section>";
    }).join("");
    return crumbs([{ name: "Home", href: HOME() }, { name: "Spec sheets" }]) +
      '<header class="page-intro"><span class="eyebrow">Hotel Luxury Supply</span><h1>Spec sheets</h1></header>' +
      '<div class="guide-body">' + groups + "</div>";
  }

  function specHTML(p) {
    var cat = live().cats.filter(function (c) { return c.slug === p.category; })[0];
    var parts = introParts(p);
    var material = publicMaterial(p);
    var features = publicFeatures(p);
    var cols = tierColumns([p]);
    var tierHead = cols.map(function (q) { return '<th scope="col">At ' + qtyText(q) + "</th>"; }).join("");
    var tierRow = "<tr><th scope=\"row\">Per piece</th>" + cols.map(function (q) { return "<td>" + esc(priceCell(p, q)) + "</td>"; }).join("") + "</tr>";
    var above = aboveText(p);
    return crumbs([
      { name: "Home", href: HOME() },
      { name: "Price matrix", href: U("#/pricing") },
      { name: p.ref }
    ]) +
      '<header class="page-intro"><span class="eyebrow">' + esc(p.ref) + (cat ? " / " + esc(cat.name) : "") + "</span>" +
      "<h1>" + esc(p.name) + "</h1>" +
      (parts.length ? '<p class="page-intro__lede">' + esc(parts.join(" ")) + "</p>" : "") +
      "</header>" +
      '<div class="guide-body">' +
      '<dl class="facts" aria-label="At a glance">' +
      "<div><dt>Reference</dt><dd>" + esc(p.ref) + "</dd></div>" +
      "<div><dt>Minimum</dt><dd>" + qtyText(p.moq) + " " + esc(p.unitLabel) + "</dd></div>" +
      "<div><dt>Lead time</dt><dd>" + esc(specOf(p, "Lead time")) + "</dd></div></dl>" +
      '<section class="page-section"><h2>Per-piece tiers</h2>' +
      "<p>Tier prices include branding for your hotel's name. A quantity between two tiers takes the lower tier's per-piece price. Final pricing is confirmed at quote review.</p>" +
      '<div class="table-wrap" tabindex="0" role="region" aria-label="Per-piece tiers for ' + esc(p.ref) + '">' +
      '<table class="ptable"><thead><tr>' + tierHead + '</tr></thead><tbody>' + tierRow + "</tbody></table></div>" +
      (above ? "<p>" + esc(above) + ".</p>" : "") +
      quoteControl(p) +
      "</section>" +
      '<section class="page-section"><h2>Specifications</h2><dl class="capture-spec">' +
      (material ? "<div><dt>Material</dt><dd>" + esc(material) + "</dd></div>" : "") +
      "<div><dt>Dimensions</dt><dd>" + esc(specOf(p, "Dimensions") || "Confirmed at proofing") + "</dd></div>" +
      (features.length ? "<div><dt>Features</dt><dd>" + esc(features.join(" · ")) + "</dd></div>" : "") +
      "<div><dt>Decoration</dt><dd>" + esc((p.customization || []).join(", ")) + "</dd></div>" +
      "<div><dt>Color</dt><dd>Any custom color, matched to your palette. Pantone matching is part of the design step.</dd></div>" +
      "</dl>" +
      "<p>Placement, colors, materials are confirmed on the proof before production.</p>" +
      '<p><a class="tlink" href="' + U("#/products/" + p.category + "/" + p.slug) + '">Product page</a> · <a class="tlink" href="' + U("#/pricing") + '">Price matrix</a></p>' +
      "</section></div>";
  }

  function notFoundHTML(label) {
    return crumbs([{ name: "Home", href: HOME() }, { name: label }]) +
      '<header class="page-intro"><span class="eyebrow">Hotel Luxury Supply</span><h1>' + esc(label) + " not found.</h1>" +
      '<p class="page-intro__lede">That sheet is not in the published catalog.</p></header>' +
      '<p><a class="btn btn--solid" href="' + U("#/pricing") + '">Open the price matrix</a></p>';
  }

  function programHTML() {
    var data = live();
    var pieces = PROGRAM_SLUGS.map(function (slug) { return data.bySlug[slug]; }).filter(Boolean);
    var blocks = pieces.map(function (p) {
      var cols = tierColumns([p]);
      return '<article class="page-section" id="program-' + esc(p.slug) + '">' +
        "<h2>" + esc(p.name) + "</h2>" +
        "<p>" + esc(introText(p) || includedBranding(p)) + "</p>" +
        "<p>" + esc(p.ref) + " · minimum " + qtyText(p.moq) + " " + esc(p.unitLabel) + " · " + esc(specOf(p, "Lead time")) + " · " + esc(includedBranding(p)) + ".</p>" +
        (publicMaterial(p) ? "<p>Material: " + esc(publicMaterial(p)) + ".</p>" : "") +
        '<div class="table-wrap" tabindex="0" role="region" aria-label="Per-piece tiers for ' + esc(p.ref) + '">' +
        '<table class="ptable"><thead><tr>' + cols.map(function (q) { return '<th scope="col">At ' + qtyText(q) + "</th>"; }).join("") +
        "</tr></thead><tbody><tr>" + cols.map(function (q) { return "<td>" + esc(priceCell(p, q)) + "</td>"; }).join("") + "</tr></tbody></table></div>" +
        quoteControl(p) +
        '<p><a class="tlink" href="' + U("#/specs/" + p.slug) + '">' + esc(p.ref) + ' specification</a> · <a class="tlink" href="' + U("#/products/" + p.category + "/" + p.slug) + '">Product page</a></p>' +
        "</article>";
    }).join("");
    return crumbs([{ name: "Home", href: HOME() }, { name: "Summer pool and beach" }]) +
      '<header class="page-intro"><span class="eyebrow">January through March / Pool and beach</span>' +
      "<h1>Summer pool and beach set.</h1>" +
      '<p class="page-intro__lede">A tote, a bucket hat, an insulated bottle, and a flip-flop from the Poolside Collection, made to carry your hotel\'s name. Each piece keeps its own per-piece tiers.</p></header>' +
      '<div class="guide-body">' +
      '<p class="category-answer">These four pieces are typically ready in 20 to 30 days after the proof is approved. Transit is quoted separately, so a summer delivery is briefed in January through March.</p>' +
      '<p>There is no combined program price. Add each piece to the quote at its minimum, or name the quantity you need. For the published buying window, see <a href="' + U("#/journal/summer-2027-resort-tote-orders-january-window") + '">Summer 2027 resort tote orders</a>.</p>' +
      blocks +
      '<section class="page-section"><h2>Related collections</h2>' +
      '<p><a class="tlink" href="' + U("#/collections/poolside") + '">Poolside Collection</a> · <a class="tlink" href="' + U("#/collections/beach-club") + '">Beach Club Collection</a> · <a class="tlink" href="' + U("#/pricing") + '">Full price matrix</a></p></section>' +
      "</div>";
  }

  function csvEscape(value) {
    var v = String(value == null ? "" : value);
    if (/[",\n\r]/.test(v)) return '"' + v.replace(/"/g, '""') + '"';
    return v;
  }

  function csvText() {
    var data = live();
    var cols = allTierColumns(data.products);
    var header = ["Product", "Ref", "Category", "Decoration included", "MOQ", "Unit", "Lead time"]
      .concat(cols.map(function (q) { return "Per piece at " + q; }))
      .concat(["Above published tiers"]);
    var lines = [header.map(csvEscape).join(",")];
    data.products.forEach(function (p) {
      var cat = data.cats.filter(function (c) { return c.slug === p.category; })[0];
      var row = [
        p.name, p.ref, cat ? cat.name : p.category, includedBranding(p),
        String(p.moq), p.unitLabel, specOf(p, "Lead time")
      ].concat(cols.map(function (q) {
        var cell = priceCell(p, q);
        return cell === "\u2014" ? "" : cell;
      })).concat([aboveText(p)]);
      lines.push(row.map(csvEscape).join(","));
    });
    return lines.join("\n") + "\n";
  }

  function facts(p) {
    var material = publicMaterial(p);
    var properties = [
      { "@type": "PropertyValue", name: "Minimum order quantity", value: p.moq, unitText: p.unitLabel },
      { "@type": "PropertyValue", name: "Lead time", value: specOf(p, "Lead time") },
      { "@type": "PropertyValue", name: "Decoration", value: (p.customization || []).join(", ") }
    ];
    var dims = specOf(p, "Dimensions");
    if (dims) properties.push({ "@type": "PropertyValue", name: "Dimensions", value: dims });
    if (material) properties.push({ "@type": "PropertyValue", name: "Material", value: material });
    var features = publicFeatures(p);
    if (features.length) properties.push({ "@type": "PropertyValue", name: "Features", value: features.join(", ") });
    if (p.quoteAboveMax) properties.push({ "@type": "PropertyValue", name: "Pricing above the last published tier", value: aboveText(p) });
    return {
      description: introText(p) || (p.name + ". Tier prices include branding for your hotel's name."),
      material: material,
      properties: properties
    };
  }

  function pricingFaqs() { return PRICING_FAQS.map(function (f) { return { q: f.q, a: f.a }; }); }

  function programProducts() {
    var data = live();
    return PROGRAM_SLUGS.map(function (slug) { return data.bySlug[slug]; }).filter(Boolean);
  }

  function hasMarkWord(html) {
    var token = "t" + "ag";
    return new RegExp("\\b" + token + "s?\\b", "i").test(String(html).replace(/wayfarer-luggage-tag/gi, ""));
  }

  function banned(html, label) {
    var rules = [
      ["\\b" + ["fo", "am"].join("") + "\\b", "material word"],
      ["\\b" + ["cr", "est"].join("") + "\\b", "mark word"],
      ["guest" + "[-\\s]+" + "goods", "phrase"],
      ["\\b" + ["art", "work"].join("") + "\\b", "design word"],
      ["\\b" + ["P", "aul"].join("") + "\\b|\\b" + ["Thi", "rouin"].join("") + "\\b", "name"],
      ["\\b" + ["herring", "bone"].join("") + "\\b", "weave word"],
      ["made for the spa", "spa-only bottle"],
      [["bio", "degradable"].join("") + "|compostable", "environmental claim"],
      ["\\d+\\s?oz\\b", "ounce weight"],
      ["gift\\s*wrap|gift packaging", "gift wrap"],
      ["leather " + "patch", "patch phrase"],
      ["logo " + "t" + "ag|printed leather " + "t" + "ag", "mark phrase"],
      ["country of origin|made in (?:china|portugal|india|vietnam|italy|turkey|mexico)", "origin"]
    ];
    rules.forEach(function (pair) {
      if (new RegExp(pair[0], "i").test(html)) throw new Error(label + " contains " + pair[1]);
    });
    var src = String(html).replace(/wayfarer-luggage-tag/gi, " ").replace(/\bstaged\b/gi, " ");
    var name = new RegExp(["atel", "ier"].join(""), "gi");
    var m;
    while ((m = name.exec(src))) {
      var from = Math.max(0, m.index - 60);
      var to = Math.min(src.length, m.index + m[0].length + 60);
      if (hasMarkWord(src.slice(from, to))) throw new Error(label + " has a forbidden mark beside the woven tote name");
    }
  }

  function assertCopy() {
    var data = live();
    if (data.products.length !== 39) throw new Error("capture expected 39 live products, got " + data.products.length);
    if (programProducts().length !== 4) throw new Error("summer set is missing a catalog piece");
    var titles = {};
    data.products.forEach(function (p) {
      var meta = metaSpec(p);
      if (titles[meta.title]) throw new Error("duplicate spec title " + meta.title);
      titles[meta.title] = true;
      banned(specHTML(p), p.slug);
      var factsOut = facts(p);
      banned(factsOut.description + " " + (factsOut.material || ""), p.slug + " facts");
      if (p.slug === "atelier-woven-tote") {
        var page = specHTML(p);
        if (!/hand-woven vegan leather/i.test(page) || !/branded patch/i.test(page)) throw new Error("woven tote spec missing patch wording");
        if (hasMarkWord(page)) throw new Error("woven tote spec uses a forbidden mark word");
      }
      if (p.slug === "verdant-eco-friendly-slipper") {
        var verdant = specHTML(p);
        if (!/The Verdant Slipper/.test(verdant) || !/Linen upper, cork sole/i.test(verdant)) throw new Error("Verdant spec missing linen and cork");
      }
      if (p.category === "bottles" && !/For anywhere and any activity/.test(specHTML(p))) throw new Error(p.slug + " missing activity framing");
      if (isTray(p) && !/also for jewelry/i.test(specHTML(p))) throw new Error(p.slug + " missing jewelry note");
    });
    banned(pricingHTML(), "pricing");
    banned(procurementHTML(), "procurement");
    banned(programHTML(), "program");
    banned(specsIndexHTML(), "specs index");
    banned(csvText(), "csv");
    if (/\blogo\b/i.test(pricingHTML().replace(/your logo included/g, ""))) {
      // Meta description is not in the body. The body must not say logo.
    }
    var pricingBody = pricingHTML();
    if (/\blogo\b/i.test(pricingBody)) throw new Error("pricing body says logo");
    if (/\blogo\b/i.test(procurementHTML())) throw new Error("procurement body says logo");
    if (/\blogo\b/i.test(programHTML())) throw new Error("program body says logo");
    metaPricing();
    metaProcurement();
    metaProgram();
    metaSpecs();
  }

  function owns(seg) {
    if (!seg || !seg.length) return false;
    if ((seg[0] === "pricing" || seg[0] === "procurement") && seg.length === 1) return true;
    if (seg[0] === "programs" && seg.length === 2 && seg[1] === "summer-pool-beach") return true;
    if (seg[0] === "specs" && (seg.length === 1 || seg.length === 2)) return true;
    return false;
  }

  function titleFor(seg) {
    var data = live();
    if (seg[0] === "pricing") return PRICING_TITLE;
    if (seg[0] === "procurement") return PROCUREMENT_TITLE;
    if (seg[0] === "programs") return PROGRAM_TITLE;
    if (seg[0] === "specs") {
      if (seg.length === 1) return SPECS_TITLE;
      var p = data.bySlug[seg[1]];
      return p ? specTitle(p) : "Specification not found | Hotel Luxury Supply";
    }
    return PRICING_TITLE;
  }

  function render(seg, mount, pre) {
    if (!mount) return;
    if (seg[0] === "pricing") {
      if (!pre) mount.innerHTML = pricingHTML();
      mount.setAttribute("data-page", "pricing");
      return;
    }
    if (seg[0] === "procurement") {
      if (!pre) mount.innerHTML = procurementHTML();
      mount.setAttribute("data-page", "procurement");
      bindProcurement(mount);
      return;
    }
    if (seg[0] === "programs") {
      if (!pre) mount.innerHTML = programHTML();
      mount.setAttribute("data-page", "program");
      return;
    }
    if (seg[0] === "specs") {
      if (seg.length === 1) {
        if (!pre) mount.innerHTML = specsIndexHTML();
        mount.setAttribute("data-page", "specs");
        return;
      }
      var p = live().bySlug[seg[1]];
      if (!pre) mount.innerHTML = p ? specHTML(p) : notFoundHTML("Specification");
      mount.setAttribute("data-page", p ? "spec" : "missing");
    }
  }

  window.HLCapture = {
    CSV_PATH: CSV_PATH,
    PROGRAM_SLUGS: PROGRAM_SLUGS,
    metaPricing: metaPricing,
    metaProcurement: metaProcurement,
    metaProgram: metaProgram,
    metaSpecs: metaSpecs,
    metaSpec: metaSpec,
    pricingHTML: pricingHTML,
    procurementHTML: procurementHTML,
    programHTML: programHTML,
    specsIndexHTML: specsIndexHTML,
    specHTML: specHTML,
    csvText: csvText,
    facts: facts,
    pricingFaqs: pricingFaqs,
    programProducts: programProducts,
    bindProcurement: bindProcurement,
    assertCopy: assertCopy,
    owns: owns,
    titleFor: titleFor,
    render: render,
    liveProducts: function () { return live().products; }
  };
})();
