// Hotel Luxury Supply — Phase 3: trust & entity pages.
// /about/, /process/, /contact/, /lookbook/ and the legal pages (/privacy/, /terms/, /cookie-policy/, /disclaimers/, /accessibility/, /refund-return-policy/) — content lives here
// (brand voice from docs/BRAND-BRIEF.md), rendered by the catalog router in
// SPA mode and pre-rendered by build.js in static mode. Each page declares
// its own SEO meta so the build and sitemap stay generic.

window.HL_PAGES = (function () {
  "use strict";

  var R = window.HLRoutes;
  function U(route) { return R ? R.href(route) : "products.html" + route; }
  function HOME(anchor) { return R ? R.home(anchor) : "index.html" + (anchor ? "#" + anchor : ""); }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  var CFG = window.HL_SITE_CONFIG || {}; // injected at build; absent in SPA/preview mode
  function A(p) { return R ? R.asset(p) : p; }

  var CONTACT = {
    email: "info@hotelluxurysupply.com",
    phone: "+1 (302) 203-9882",
    phoneHref: "+13022039882",
    street: "24a Trolley Sq. Unit #4143",
    city: "Wilmington, DE 19806",
    domain: "hotelluxurysupply.com"
  };

  function crumbs(name) {
    return (
      '<nav class="pd__crumbs" aria-label="Breadcrumb">' +
      '<a href="' + HOME() + '">Home</a><span aria-hidden="true">/</span>' +
      '<span aria-current="page">' + esc(name) + "</span></nav>"
    );
  }

  function hero(eyebrow, title, lede) {
    return (
      '<header class="page-intro">' +
      '  <span class="eyebrow">' + esc(eyebrow) + "</span>" +
      "  <h1>" + esc(title) + "</h1>" +
      (lede ? '  <p class="page-intro__lede">' + esc(lede) + "</p>" : "") +
      "</header>"
    );
  }

  function conciergeCTA(title, copy) {
    return (
      '<section class="page-cta">' +
      "  <h2>" + esc(title) + "</h2>" +
      "  <p>" + esc(copy) + "</p>" +
      '  <div class="btn-row">' +
      '    <a class="btn btn--solid" href="' + U("#/contact") + '">Talk to a project lead</a>' +
      '    <a class="btn" href="' + U("#/products") + '">Explore Products</a>' +
      "  </div>" +
      "</section>"
    );
  }

  /* ================= ABOUT ================= */

  function aboutHTML() {
    return (
      crumbs("About") +
      hero("Hotel Luxury Supply / The Design Studio", "Bespoke product design and development for luxury hospitality.",
        "Hotel Luxury Supply partners with five-star resorts, luxury hotel groups, and independent boutique properties to create custom hotel supplies that feel inherently connected to the place they come from.") +
      '<div class="guide-layout"><aside class="guide-toc"><nav aria-label="On this page"><span class="eyebrow">On this page</span><ol>' +
      '<li><a href="#who-we-are">Who we are</a></li><li><a href="#philosophy">Our philosophy</a></li><li><a href="#starting-point">The catalog is a starting point</a></li><li><a href="#approach">Our approach to luxury</a></li><li><a href="#what-we-bring">What we bring</a></li><li><a href="#how-we-work">How we work</a></li>' +
      '</ol></nav></aside>' +
      '<div class="page-body">' +
      "<section class=\"page-section\" id=\"who-we-are\">" +
      "<h2>Who we are</h2>" +
      "<p>Hotel Luxury Supply is a bespoke product design studio for luxury hospitality. We work at the intersection of product design, luxury hospitality, and custom manufacturing, helping properties translate their identities into beautiful, functional, and distinctive physical products: resort totes, headwear, bottles, footwear, slippers, leather goods, in-room accessories, and the guest extras that complete a stay.</p>" +
      "<p>Our clientele is primarily five-star resorts, internationally recognized luxury hotel groups, independent luxury hotels, and boutique properties where presentation, individuality, and attention to detail are fundamental to the guest experience.</p>" +
      "</section>" +
      "<section class=\"page-section\" id=\"philosophy\">" +
      "<h2>Our philosophy</h2>" +
      "<p>Every exceptional hotel has its own identity, and the products associated with that property should reflect it. Luxury is defined not only by architecture, interiors, and service, but by the smaller details guests interact with throughout their stay. A beach tote, a cap worn on the course, the bottle waiting in the suite, the slippers remembered after checkout: these objects become part of the property’s experience.</p>" +
      '<blockquote class="page-quote"><p>We don’t simply put hotel names on products. We help hotels create products worthy of carrying their names.</p></blockquote>' +
      "<p>Sometimes that means a bold, recognizable signature piece. Other times it means understated colors, refined materials, subtle branding, and thoughtful construction. The objective is always the same: something that feels authentic to the property.</p>" +
      "</section>" +
      "<section class=\"page-section\" id=\"starting-point\">" +
      "<h2>The catalog is a starting point, not a limit</h2>" +
      "<p>Unlike merchandise suppliers that offer standardized products with added logos, Hotel Luxury Supply brings a team of designers together for each project, able to substantially modify existing products or develop entirely original creations. A property may find a bag it likes in the collection and envision something different: new dimensions, shape, materials, construction, handles, interior details, or colors. We explore those changes together and develop the product around the property’s vision.</p>" +
      "<p>If a property has an original concept, a sketch, a reference image, or simply an idea, our team can collaborate to bring it to life from the ground up. Every concept is evaluated with materials, production feasibility, quantities, and commercial requirements in mind.</p>" +
      '<p><a class="tlink" href="' + U("#/bespoke") + '">Visit the Bespoke Design Studio</a></p>' +
      "</section>" +
      "<section class=\"page-section\" id=\"approach\">" +
      "<h2>Our approach to luxury</h2>" +
      "<p>Luxury is not a single aesthetic. A historic European estate, a contemporary urban hotel, a secluded tropical resort, and an intimate mountain retreat each interpret it differently, so we do not impose one design style across every client. Our role is to understand the property’s existing identity and work within that creative direction, whether it calls for traditional craftsmanship and natural materials or contemporary silhouettes, minimal branding, and architectural simplicity.</p>" +
      "<p>True sophistication often comes from restraint. A product does not need an oversized logo to feel unmistakably associated with a property: materials, proportions, colors, function, and the smallest details can express its identity together.</p>" +
      "</section>" +
      "<section class=\"page-section\" id=\"what-we-bring\">" +
      "<h2>What we bring to a property</h2>" +
      '<div class="page-cols">' +
      "<article><h3>Express identity</h3><p>Products consistent with the property’s aesthetic, personality, and brand standards.</p></article>" +
      "<article><h3>Enhance the guest experience</h3><p>Thoughtful, useful, beautifully considered items in the moments and environments guests encounter.</p></article>" +
      "<article><h3>Develop distinctive merchandise</h3><p>Retail collections and signature accessories guests find appealing, functional, and meaningful as reminders of their stay.</p></article>" +
      "</div>" +
      "<p>These objectives must also work commercially and operationally. Beautiful design matters, but so do specifications, quality expectations, purchasing requirements, and practical usability. Our intention is to bring creative ambition and commercial practicality together.</p>" +
      "</section>" +
      "<section class=\"page-section\" id=\"how-we-work\">" +
      "<h2>How we work</h2>" +
      "<p>We want to understand not just which product a hotel is interested in, but why it matters, how it will be used, who will interact with it, and what it should communicate about the property. A boutique director seeking a collection guests genuinely want to own, a director of rooms matching accessories to a renovated suite, a spa director coordinating a wellness set, an owner with an idea that does not yet exist: each begins the same way. Understand the vision first, then explore the product that best brings it to life.</p>" +
      '<p><a class="tlink" href="' + U("#/process") + '">See the process, step by step</a></p>' +
      "</section>" +
      "</div></div>" +
      conciergeCTA("Ready to explore an idea?", "Tell us about the property, the guest moment, and the product you have in mind. We’ll help shape the right direction.")
    );
  }

  /* ================= PROCESS ================= */

  var STEPS = [
    ["I", "Begin", "Choose a direction",
      "Start from a catalog category, a specific product, or a guest moment you want to design for. Share the property, the audience, the setting (suite, spa, pool deck, course, boutique), and a target quantity.",
      "Your part: a brief, a logo or brand guide, and the quantity range. Ours: product recommendations and the questions that define the piece.",
      "Day one"],
    ["II", "Design", "Design the piece",
      "Colors are matched to your palette, the logo method is chosen (embroidery, deboss, or laser etching), and dimensions, materials, trims, hardware, and packaging are refined. The design studio prepares mockups and a proof for approval.",
      "Your part: artwork files and feedback on the proof. Ours: mockups, material and color guidance, and a quote built on the quantity tiers for each piece.",
      "Proof and quote"],
    ["III", "Make", "Make it, properly",
      "Production begins once you approve the proof. Turnaround depends on the item, its materials and the quantity, and we confirm it with your quote before you commit.",
      "Your part: proof approval. Ours: production, quality review, and updates from your project lead.",
      "timing varies by item and is confirmed with your quote"],
    ["IV", "Deliver", "Arrive at the property",
      "Goods are packed individually, with custom gift packaging where specified, and shipped to the destination named in your quote. Staged deliveries can be planned for large amenity programs.",
      "Your part: the delivery address and any receiving requirements. Ours: logistics coordination and confirmation.",
      "Transit quoted to your destination"]
  ];

  function processFaqHTML() {
    var api = window.HLCatalogCopy;
    var catalog = window.HLCatalog;
    if (!api || !api.ready || !catalog || !catalog.faqHTML) return "";
    var faqs = api.faqsFor("process-bespoke");
    if (!faqs.length) return "";
    return '<div class="page-faq">' + catalog.faqHTML(faqs, "Questions about the process") + "</div>";
  }

  function processHTML() {
    var steps = STEPS.map(function (s) {
      return (
        '<article class="pstep">' +
        '  <div class="pstep__num" aria-hidden="true">' + s[0] + "</div>" +
        '  <div class="pstep__body">' +
        '    <span class="eyebrow">' + esc(s[1]) + "</span>" +
        "    <h2>" + esc(s[2]) + "</h2>" +
        "    <p>" + esc(s[3]) + "</p>" +
        '    <p class="pstep__roles">' + esc(s[4]) + "</p>" +
        '    <p class="pstep__time"><span>Timeline</span> ' + esc(s[5]) + "</p>" +
        "  </div>" +
        "</article>"
      );
    }).join("");
    return (
      crumbs("Process") +
      hero("Hotel Luxury Supply / The Process", "From idea to property-ready goods.",
        "Four steps, one project lead. A piece is briefed, developed with the design studio, made, and delivered on a timeline you can plan an opening or a season around.") +
      '<dl class="facts" aria-label="At a glance"><div><dt>Steps</dt><dd>Begin · Design · Make · Deliver</dd></div><div><dt>Turnaround</dt><dd>varies by item, confirmed with your quote</dd></div><div><dt>Quantity tiers</dt><dd>On each product</dd></div><div><dt>Minimums</dt><dd>100 to 1,000 by category</dd></div><div><dt>Pricing</dt><dd>Confirmed at quote review</dd></div></dl>' +
      '<p class="category-answer">Hotel Luxury Supply’s process runs Begin, Design, Make, Deliver. Turnaround varies by item and is confirmed with your quote; before that, artwork, mockups, and a quote on each piece’s quantity tiers are prepared with a project lead. Minimums start at 100 units for hats and leather goods, 200 for bags and bottles, 500 for flip-flops, and 1,000 pairs for slippers.</p>' +
      '<div class="psteps">' + steps + "</div>" +
      '<section class="page-section page-section--tint">' +
      "<h2>Planning your timeline</h2>" +
      '<table class="ptable">' +
      "<thead><tr><th scope=\"col\">Milestone</th><th scope=\"col\">What happens</th><th scope=\"col\">Typical timing</th></tr></thead>" +
      "<tbody>" +
      "<tr><th scope=\"row\">Brief</th><td>Direction, quantity, and artwork shared with a project lead</td><td>Day one</td></tr>" +
      "<tr><th scope=\"row\">Mockup and proof</th><td>Logo placement, colors, materials, and packaging confirmed</td><td>Confirmed with your quote</td></tr>" +
      "<tr><th scope=\"row\">Production</th><td>Customization and quality review</td><td>Production: timing varies by item and is confirmed with your quote.</td></tr>" +
      "<tr><th scope=\"row\">Delivery</th><td>Shipping to the destination in your quote</td><td>Quoted per destination</td></tr>" +
      "</tbody></table>" +
      "<p class=\"page-note\">For an opening, a tournament, or a seasonal launch, share the date in your quote or bespoke request and your project lead will build the schedule backwards from it.</p>" +
      "</section>" +
      '<section class="page-section">' +
      "<h2>Minimums and quantity tiers</h2>" +
      "<p>Every product carries quantity pricing tiers, listed on its product page. Minimum order quantities by category: hats 100, leather goods 100, bags 200, bottles 200, flip-flops 500, slippers 1,000 pairs, and accessories from 100 to 250 depending on the item. Where the first published price starts above the minimum, quantities in between are confirmed with the quote. Pricing is confirmed by the design studio at quote review, after artwork and customization are settled.</p>" +
      '<p><a class="tlink" href="' + U("#/products") + '">Browse the catalog</a></p>' +
      "</section>" +
      processFaqHTML() +
      conciergeCTA("Start with a conversation.", "Send the brief, the date, and the quantity you have in mind. A project lead replies with product direction and next steps.")
    );
  }

  /* ================= CONTACT ================= */

  var PROJECT_TYPES = ["Hotel / Resort", "Private Club", "Golf Property", "Beach Club", "Spa / Wellness", "Destination Event", "Corporate Retreat", "Other"];

  function contactHTML() {
    var options = PROJECT_TYPES.map(function (t) { return '<option value="' + esc(t) + '">' + esc(t) + "</option>"; }).join("");
    return (
      crumbs("Contact") +
      hero("Hotel Luxury Supply / Project lead", "Talk to a project lead.",
        "Tell us about the property and the moment you have in mind. A project lead replies with a direction, the questions that shape it, and what it would take to make.") +
      '<div class="contact-grid">' +
      '  <aside class="contact-card">' +
      "    <h2>Hotel Luxury Supply</h2>" +
      '    <p class="contact-card__tag">Bespoke product design for luxury hospitality.</p>' +
      '    <dl class="contact-card__nap">' +
      '      <div><dt>Email</dt><dd><a href="mailto:' + CONTACT.email + '">' + CONTACT.email + "</a></dd></div>" +
      '      <div><dt>Telephone</dt><dd><a href="tel:' + CONTACT.phoneHref + '">' + CONTACT.phone + "</a></dd></div>" +
      "      <div><dt>Address</dt><dd>" + CONTACT.street + "<br />" + CONTACT.city + "</dd></div>" +
      "      <div><dt>Web</dt><dd>" + CONTACT.domain + "</dd></div>" +
      "    </dl>" +
      contactActionsHTML() +
      "    <h3>What to include</h3>" +
      "    <ul class=\"contact-card__list\"><li>The property, club, or event</li><li>The guest moment or program (arrival, suite, spa, pool, course, boutique)</li><li>Products or categories of interest</li><li>Target quantity and a delivery date, if known</li><li>Logo files or a brand guide, when you have them</li></ul>" +
      '    <p class="page-note">Prefer a structured request? <a href="' + U("#/quote") + '">Build a quote</a> from the catalog or <a href="' + U("#/bespoke") + '">start a bespoke project</a>.</p>' +
      "  </aside>" +
      '  <section class="qcard contact-form" aria-labelledby="contactFormTitle">' +
      '    <h2 id="contactFormTitle">Send a request</h2>' +
      '    <form id="contactForm" class="qd-form" novalidate>' +
      '      <div class="qd-field" data-field="name"><label for="cf-name">Name</label><input id="cf-name" name="name" type="text" autocomplete="name" required /></div>' +
      '      <div class="qd-field" data-field="email"><label for="cf-email">Email</label><input id="cf-email" name="email" type="email" autocomplete="email" required /></div>' +
      '      <div class="qd-field" data-field="phone"><label for="cf-phone">Phone <span class="qd-optional">(optional)</span></label><input id="cf-phone" name="phone" type="tel" autocomplete="tel" /></div>' +
      '      <div class="qd-field" data-field="property"><label for="cf-property">Property / Company</label><input id="cf-property" name="property" type="text" autocomplete="organization" /></div>' +
      '      <div class="qd-field" data-field="projectType"><label for="cf-type">Project Type</label><select id="cf-type" name="projectType">' + options + "</select></div>" +
      '      <div class="qd-field qd-field--wide" data-field="message"><label for="cf-message">Message</label><textarea id="cf-message" name="message" rows="5" required placeholder="The property, the guest moment, the products you have in mind, quantity, and timing."></textarea></div>' +
      '      <input type="text" name="website" id="cf-website" class="hp-field" tabindex="-1" autocomplete="off" aria-hidden="true" />' +
      '      <div class="qerror" id="cfError" role="alert" hidden></div>' +
      '      <button type="submit" class="btn btn--solid qaction" id="cfSubmit">Send to a project lead</button>' +
      '      <p class="qnote">Reviewed by a project lead. We reply the same business day, usually with a few questions to shape the direction.</p>' +
      "    </form>" +
      '    <div class="qsuccess contact-success" id="contactSuccess" hidden>' +
      '      <div class="qsuccess__rule" aria-hidden="true"></div>' +
      "      <h2>Your project lead has your request.</h2>" +
      "      <p>We'll reply the same business day. In the meantime, the catalog and the Bespoke Design Studio are open.</p>" +
      '      <div class="btn-row"><a class="btn btn--solid" href="' + U("#/products") + '">Explore Products</a><a class="btn" href="' + HOME() + '">Back to Home</a></div>' +
      "    </div>" +
      "  </section>" +
      "</div>"
    );
  }

  // Phase 9.5: phone-call CTA + scheduling link (config/site.json → contact.schedulingUrl;
  // until Paul pastes a Calendly-style URL the second button requests a call back by email)
  function contactActionsHTML() {
    var sched = CFG.contact && CFG.contact.schedulingUrl;
    return (
      '<div class="contact-actions">' +
      '  <a class="btn btn--solid" href="tel:' + CONTACT.phoneHref + '">Call a project lead</a>' +
      (sched
        ? '  <a class="btn" href="' + esc(sched) + '" target="_blank" rel="noopener">Book a Call</a>'
        : '  <a class="btn" href="mailto:' + CONTACT.email + '?subject=' + encodeURIComponent("Call request from hotelluxurysupply.com") + '">Request a Call Back</a>') +
      '  <small>Monday to Friday. We reply to every request the same business day.</small>' +
      "</div>"
    );
  }

  function bindContact(root) {
    var form = root.querySelector("#contactForm");
    if (!form || form.__bound) return;
    form.__bound = true;
    var HL = window.HLLeads;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var err = root.querySelector("#cfError");
      if (form.querySelector("#cfSubmit").disabled) return;
      var name = form.querySelector("#cf-name"), email = form.querySelector("#cf-email"), msg = form.querySelector("#cf-message");
      var missing = [];
      [name, email, msg].forEach(function (el) {
        var field = el.closest(".qd-field");
        var bad = !el.value.trim() || (el === email && el.value.indexOf("@") === -1);
        if (field) field.classList.toggle("is-invalid", bad);
        if (bad) missing.push(field ? field.querySelector("label").textContent.replace(/\(optional\)/, "").trim() : el.id);
      });
      if (missing.length) {
        err.textContent = "Please complete: " + missing.join(", ") + ".";
        err.hidden = false;
        return;
      }
      HL.clearFailure(err);
      var payload = {
        name: name.value.trim(), email: email.value.trim(),
        phone: (form.querySelector("#cf-phone").value || "").trim(),
        property: (form.querySelector("#cf-property").value || "").trim(),
        projectType: form.querySelector("#cf-type").value,
        message: msg.value.trim(),
        website: (form.querySelector("#cf-website") || {}).value || ""
      };
      var btn = form.querySelector("#cfSubmit");
      HL.busy(btn, true);
      HL.send("contact", payload).then(function (res) {
        HL.busy(btn, false);
        if (!res.ok) { HL.showFailure(err, res); return; }
        if (HL.track) HL.track("Contact Submit", { projectType: payload.projectType });
        form.hidden = true;
        var ok = root.querySelector("#contactSuccess");
        ok.hidden = false;
        var h = ok.querySelector("h2");
        if (h) { h.setAttribute("tabindex", "-1"); try { h.focus(); } catch (x) { /* ignore */ } }
      });
    });
    form.addEventListener("input", function (e) {
      var field = e.target.closest && e.target.closest(".qd-field");
      if (field) field.classList.remove("is-invalid");
    });
  }

  /* ================= LOOKBOOK (Phase 9.2: lead magnet) ================= */

  var LOOKBOOK_PDF = "downloads/hl-supply-lookbook.pdf";

  function lookbookHTML() {
    var live = (window.HL_CATEGORIES || []).filter(function (c) { return !c.comingSoon; });
    var cats = live.map(function (c) { return c.name; });
    var n = (window.HL_PRODUCTS || []).filter(function (p) { return live.some(function (c) { return c.slug === p.category; }); }).length;
    return (
      crumbs("Lookbook") +
      hero("Hotel Luxury Supply / Lookbook", "The Collection Lookbook",
        "The whole catalog as a PDF: every piece with materials, logo methods, minimums, and quantity tiers, plus the five collections and how a project runs. Enter your details and the download opens immediately.") +
      '<div class="contact-grid lookbook-grid">' +
      '  <aside class="contact-card">' +
      "    <h2>What\u2019s inside</h2>" +
      '    <ul class="contact-card__list">' +
      "      <li>" + n + " pieces across " + cats.length + " categories: " + esc(cats.join(", ")) + "</li>" +
      "      <li>Materials, customization methods, and minimum order quantities for every piece</li>" +
      "      <li>The five collections: poolside, beach club, spa suite, golf and club, sports and wellness</li>" +
      "      <li>How a project runs from brief to delivery, and how bespoke development works</li>" +
      "    </ul>" +
      '    <p class="page-note">No prices: pricing is confirmed by the design studio at quote review. Quantity tiers are shown on every <a href="' + U("#/products") + '">product page</a>.</p>' +
      "  </aside>" +
      '  <section class="qcard contact-form" aria-labelledby="lookbookFormTitle">' +
      '    <h2 id="lookbookFormTitle">Download the lookbook</h2>' +
      '    <form id="lookbookForm" class="qd-form" novalidate>' +
      '      <div class="qd-field" data-field="name"><label for="lb-name">Name</label><input id="lb-name" name="name" type="text" autocomplete="name" required /></div>' +
      '      <div class="qd-field" data-field="email"><label for="lb-email">Work email</label><input id="lb-email" name="email" type="email" autocomplete="email" required /></div>' +
      '      <div class="qd-field qd-field--wide" data-field="property"><label for="lb-property">Property / Company <span class="qd-optional">(optional)</span></label><input id="lb-property" name="property" type="text" autocomplete="organization" /></div>' +
      '      <input type="text" name="website" id="lb-website" class="hp-field" tabindex="-1" autocomplete="off" aria-hidden="true" />' +
      '      <div class="qerror" id="lbError" role="alert" hidden></div>' +
      '      <button type="submit" class="btn btn--solid qaction" id="lbSubmit">Send Me the Lookbook</button>' +
      '      <p class="qnote">Yours to download. No newsletter, and no follow-up unless you ask.</p>' +
      "    </form>" +
      '    <div class="qsuccess contact-success" id="lookbookSuccess" hidden>' +
      '      <div class="qsuccess__rule" aria-hidden="true"></div>' +
      "      <h2>Your lookbook is ready.</h2>" +
      '      <div class="btn-row"><a class="btn btn--solid" id="lbDownload" href="' + A(LOOKBOOK_PDF) + '" download="HL-Supply-Lookbook.pdf">Download the Lookbook (PDF)</a><a class="btn" href="' + U("#/products") + '">Explore the Catalog</a></div>' +
      '      <div class="lookbook-samples" id="lbSamples">' +
      "        <h3>Prefer to hold the materials?</h3>" +
      "        <p>The sample kit brings canvas, leather, slipper textures, and a bottle finish to your desk. Request it and your project lead will reply the same business day.</p>" +
      '        <button type="button" class="btn" id="lbSampleKit">Request the Sample Kit</button>' +
      "      </div>" +
      "    </div>" +
      "  </section>" +
      "</div>"
    );
  }

  function bindLookbook(root) {
    var form = root.querySelector("#lookbookForm");
    if (!form || form.__bound) return;
    form.__bound = true;
    var details = null;
    var HL = window.HLLeads;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var err = root.querySelector("#lbError");
      if (form.querySelector("#lbSubmit").disabled) return;
      var name = form.querySelector("#lb-name"), email = form.querySelector("#lb-email");
      var missing = [];
      [name, email].forEach(function (el) {
        var field = el.closest(".qd-field");
        var bad = !el.value.trim() || (el === email && el.value.indexOf("@") === -1);
        if (field) field.classList.toggle("is-invalid", bad);
        if (bad) missing.push(field ? field.querySelector("label").textContent.replace(/\(optional\)/, "").trim() : el.id);
      });
      if (missing.length) { err.textContent = "Please complete: " + missing.join(", ") + "."; err.hidden = false; return; }
      HL.clearFailure(err);
      details = {
        name: name.value.trim(), email: email.value.trim(),
        property: (form.querySelector("#lb-property").value || "").trim(),
        website: (form.querySelector("#lb-website") || {}).value || ""
      };
      var btn = form.querySelector("#lbSubmit");
      HL.busy(btn, true);
      HL.send("lookbook", details).then(function (res) {
        HL.busy(btn, false);
        if (!res.ok) { HL.showFailure(err, res); return; }
        if (HL.track) HL.track("Lookbook Request");
        form.hidden = true;
        var ok = root.querySelector("#lookbookSuccess");
        ok.hidden = false;
        var h = ok.querySelector("h2");
        if (h) { h.setAttribute("tabindex", "-1"); try { h.focus(); } catch (x) { /* ignore */ } }
      });
    });
    form.addEventListener("input", function (e) {
      var field = e.target.closest && e.target.closest(".qd-field");
      if (field) field.classList.remove("is-invalid");
    });
    var dl = root.querySelector("#lbDownload");
    if (dl) dl.addEventListener("click", function () {
      if (window.HLLeads && window.HLLeads.track) window.HLLeads.track("Lookbook Download");
    });
    var kit = root.querySelector("#lbSampleKit");
    if (kit) kit.addEventListener("click", function () {
      if (kit.disabled) return;
      var payload = details || {};
      payload = {
        name: payload.name || "", email: payload.email || "", property: payload.property || "",
        request: "sample kit", website: payload.website || ""
      };
      var box = root.querySelector("#lbSamples");
      var kerr = box && box.querySelector(".qerror");
      if (box && !kerr) {
        kerr = document.createElement("div");
        kerr.className = "qerror";
        kerr.setAttribute("role", "alert");
        kerr.hidden = true;
        box.appendChild(kerr);
      }
      HL.clearFailure(kerr);
      HL.busy(kit, true);
      HL.send("sample-kit", payload).then(function (res) {
        HL.busy(kit, false);
        if (!res.ok) { HL.showFailure(kerr, res); return; }
        if (HL.track) HL.track("Sample Kit Request");
        if (box) box.innerHTML = "<h3>Sample kit requested.</h3><p>Your project lead will be in touch the same business day to confirm the kit and the delivery address.</p>";
      });
    });
  }

  /* ================= LEGAL (placeholders until counsel supplies final text) ================= */

  /* ================= legal (ported 2026-12-03 from customhotelslippers.com, same company, same terms) ================= */

  // Every legal page is rendered from this table so the six documents share one layout. Effective date and the
  // company block are identical across the Hotel Luxury Supply sites; product wording covers the full hotel-supplies range.
  var LEGAL_EFFECTIVE = "Effective January 2026";
  var LEGAL = {
    "privacy": {
      "h1": "Privacy Policy",
      "lede": "How HL Supply LLC collects, uses, and protects the information you share with us.",
      "intro": "",
      "sections": [
        [
          "Introduction and Scope",
          "<p>This Privacy Policy describes how HL Supply LLC (\"we,\" \"us,\" or \"our\") collects, uses, and discloses your personal information. This policy applies to all visitors of hotelluxurysupply.com, customers who submit quote, mockup, or order requests, and individuals who communicate with us via email or phone.</p><p>As a Delaware-registered Limited Liability Company with operations in New York and New Jersey, we comply with the Delaware Personal Data Privacy Act (DPDPA) and the New Jersey Data Privacy Act (NJDPA). By using our services, you consent to the data practices described in this policy.</p>"
        ],
        [
          "Information We Collect",
          "<p>We collect several categories of information to facilitate your custom orders:</p><ul><li><strong>Identifiers:</strong> Name, shipping address, billing address, email address, and phone number.</li><li><strong>Commercial Information:</strong> Custom logos, brand assets, and design files provided via our request forms or email. We also track purchase history and transaction details.</li><li><strong>Logistics Data:</strong> Information required for shipping and, where applicable, international customs clearance.</li><li><strong>Technical Data:</strong> IP addresses, browser types, and interaction data collected via cookies or analytics tools to improve our website performance.</li><li><strong>Communication Records:</strong> An archive of email correspondence at <a href=\"mailto:info@hotelluxurysupply.com\">info@hotelluxurysupply.com</a>, including approvals for digital mockups and physical samples.</li></ul>"
        ],
        [
          "Purpose of Processing",
          "<p>We process your data exclusively for the following business purposes:</p><ul><li><strong>Order Fulfillment:</strong> Designing, proofing, and manufacturing custom branded hotel supplies.</li><li><strong>Logistics:</strong> Coordinating production and shipping to your destination.</li><li><strong>Quality Control:</strong> Verifying sample photos against your approved logo artwork.</li><li><strong>Legal Compliance:</strong> Satisfying tax, import, and trade regulations in the applicable jurisdictions.</li></ul>"
        ],
        [
          "International Data Transfers",
          "<p>To provide our custom manufacturing, your data may be transferred across international borders.</p><ul><li><strong>International Manufacturing:</strong> Your design files and shipping information are shared with our international manufacturing partners for production and packaging.</li><li><strong>Shipping:</strong> Shipping and any applicable duties are quoted separately and confirmed with your final quote. We share your contact and shipping data with logistics providers as needed to deliver your order.</li><li><strong>Data Protection:</strong> We ensure our international partners adhere to strict confidentiality standards regarding your intellectual property (logos) and personal data.</li></ul>"
        ],
        [
          "Sharing With Third Parties",
          "<p>We do not \"sell\" your personal data to third parties for marketing purposes. We only disclose data to:</p><ul><li><strong>Logistics Partners:</strong> International and domestic carriers (e.g., USPS, FedEx, UPS).</li><li><strong>Customs Brokers:</strong> Where required to facilitate the legal entry of goods.</li><li><strong>Payment Processors:</strong> To securely process transactions.</li><li><strong>Form Delivery:</strong> Form submissions, including any files you attach, are processed and stored by Formspree (Formspree, Inc., <a href=\"https://formspree.io/legal/privacy-policy\">https://formspree.io/legal/privacy-policy</a>) to deliver them to a project lead by email. The service that hosts this website processes that data only on our behalf.</li><li><strong>Legal Authorities:</strong> When required by law or to protect our rights in a dispute.</li></ul>"
        ],
        [
          "Data Retention and Security",
          "<p>We retain your design files and contact history to facilitate future re-orders and to maintain an audit trail of your email approvals.</p><ul><li><strong>Security:</strong> We implement administrative and technical safeguards to protect your data. However, as communications occur primarily via email, you acknowledge that no digital transmission is 100% secure.</li><li><strong>Intellectual Property:</strong> You retain ownership of your logos. We act as a temporary custodian of these assets for the duration of the manufacturing process and for archival purposes.</li></ul>"
        ],
        [
          "Your Rights (Delaware, New York, and New Jersey)",
          "<p>Under applicable state privacy laws, you have the following rights:</p><ul><li><strong>Right to Access and Portability:</strong> You may request a copy of the data we hold about you.</li><li><strong>Right to Correction:</strong> You may request that we fix inaccuracies in your contact info or order details.</li><li><strong>Right to Deletion:</strong> You may request that we delete your data, provided there are no active orders or outstanding legal/tax requirements to retain it.</li><li><strong>Right to Opt-Out:</strong> You may opt out of any non-essential data processing.</li></ul><p>To exercise these rights, email <a href=\"mailto:info@hotelluxurysupply.com\">info@hotelluxurysupply.com</a>.</p>"
        ],
        [
          "Adults-Only Policy (18+)",
          "<p>Our products are sold to businesses and adults. We do not knowingly collect information from individuals under the age of 18. If we discover we have inadvertently collected information from a minor, we will delete it immediately.</p>"
        ],
        [
          "Brand Origin and Transparency (EO 14392)",
          "<p>In accordance with Executive Order 14392 (March 2026) regarding truth in advertising: HL Supply LLC is an American-owned and operated business. While design, customer service, and management are based in the United States, our products are manufactured and fulfilled by our international partners.</p>"
        ],
        [
          "Contact Information",
          "<p>For all privacy inquiries, legal notices, or data requests, please contact:<br />HL Supply LLC · 24a Trolley Sq. Unit #4143, Wilmington, DE 19806<br />Phone: <a href=\"tel:+13022039882\">+1 (302) 203-9882</a> · Email: <a href=\"mailto:info@hotelluxurysupply.com\">info@hotelluxurysupply.com</a></p>"
        ]
      ]
    },
    "terms": {
      "h1": "Terms of Service",
      "lede": "The terms that govern quotes, approvals, deposits, production, and delivery of custom hotel supplies from HL Supply LLC.",
      "intro": "<p>Welcome to HL Supply LLC. By placing an order, submitting a logo, or approving a design, you agree to be bound by the following Terms of Service. These terms protect both the integrity of your custom products and the operations of our Delaware-registered business.</p>",
      "sections": [
        [
          "Binding Agreement and Email Approvals",
          "<p>We use a high-touch, manual approval process. You agree that:</p><ul><li><strong>Digital Signatures:</strong> Any affirmative response via email (e.g., \"Approved,\" \"Looks good,\" \"Proceed\") sent to <a href=\"mailto:info@hotelluxurysupply.com\">info@hotelluxurysupply.com</a> regarding a digital mockup or a physical sample constitutes a legally binding digital signature.</li><li><strong>Deposit and Production Commitment:</strong> Your order proceeds through mockup, physical sample, and your approval. Approval confirms acceptance of the design, colors, dimensions, materials, and other specifications shown. We then invoice you, and you pay a 50% deposit. <strong>Payment of the deposit commits the order to production.</strong> Once production has begun, changes may no longer be possible, and cancellation is handled under the deposit and cancellation terms below.</li></ul>"
        ],
        [
          "Custom Goods, Cancellations, and Quality Claims",
          "<p>All products sold by HL Supply LLC are custom-manufactured to your specific brand requirements.</p><ul><li><strong>No Returns of Correctly Produced Goods:</strong> Because these items cannot be resold, we do not offer returns or exchanges for change of mind, subjective dissatisfaction, or errors in the artwork you approved.</li><li><strong>Cancellation Before Commitment:</strong> Before materials are ordered or production is scheduled, your deposit may be cancelled and refunded in full.</li><li><strong>Cancellation After Commitment:</strong> Once materials have been ordered or production has begun, the deposit becomes non-refundable only to the extent necessary to cover completed work, committed materials, supplier charges, and other costs already incurred for the order. Any remaining unused portion will be refunded or, at your option, applied as a credit toward a future order.</li><li><strong>Reporting Quality Concerns:</strong> Visible shortages, shipping damage, incorrect customization, or apparent manufacturing defects should be reported within fourteen (14) calendar days of delivery. Defects that could not reasonably have been identified during the initial inspection may be reported within thirty (30) calendar days of delivery.</li><li><strong>Definition of a Defect:</strong> A material difference from the approved proof, sample, or written order specifications that affects the product's appearance, branding, construction, safety, or intended use. Minor variations that remain within the tolerances disclosed before approval are not defects.</li><li><strong>Defect Resolution:</strong> Email your order number, high-resolution photographs, and the number of affected units to <a href=\"mailto:info@hotelluxurysupply.com\">info@hotelluxurysupply.com</a>. For a confirmed defect, we will normally repair or remake the affected units at no additional product cost and cover reasonable shipping costs associated with correcting a confirmed manufacturing error. Where a repair or remake is not practical, cannot be completed within a reasonable timeframe, or would no longer meet your documented business need, we may provide a proportional refund, a credit toward the outstanding balance, a replacement with an agreed alternative, or a full refund for the affected portion of the order. No physical returns are required unless specified by us.</li><li><strong>Full Terms:</strong> Our <a href=\"" + U("#/refund-return-policy") + "\">Refund &amp; Return Policy</a> sets out these provisions in full and forms part of these Terms.</li></ul>"
        ],
        [
          "Color and Decoration Standards",
          "<ul><li><strong>Color Matching:</strong> We match your logo colors to embroidery thread, print inks, and finishes as closely as possible. If you do not specify colors, we select the closest match based on your digital file.</li><li><strong>Variance:</strong> You acknowledge that digital screens display color in RGB/HEX, while embroidery, printing, debossing, and etching use physical materials. A reasonable variance between the digital mockup and the finished piece is an accepted industry standard and not a defect. The physical sample is your opportunity to confirm the exact result before production.</li></ul>"
        ],
        [
          "Intellectual Property and Indemnity",
          "<ul><li><strong>Your Assets:</strong> You retain all rights to the logos and trademarks you provide.</li><li><strong>Ownership Warranty:</strong> By submitting an order, you warrant that you own the logo or have explicit permission to use it.</li><li><strong>Indemnity:</strong> You agree to indemnify and hold HL Supply LLC harmless from any claims, damages, or legal fees arising from a third-party claim that your provided logo infringes on their trademark or copyright.</li></ul>"
        ],
        [
          "Shipping",
          "<ul><li><strong>Origin Disclosure:</strong> Our products are designed in the USA and fulfilled through our international manufacturing partners.</li><li><strong>Shipping Quoted Separately:</strong> Shipping is not included in the per-unit price. Freight, and any applicable duties or customs charges, depend on your destination and order size and are quoted separately and confirmed with your final quote.</li><li><strong>Title and Risk:</strong> Risk of loss passes to you once the carrier provides a \"Delivered\" scan. We are not responsible for theft after a successful delivery scan.</li></ul>"
        ],
        [
          "Timelines and Force Majeure",
          "<ul><li><strong>Standard Lead Time:</strong> Our estimated production timeline is approximately 4 to 6 weeks after you approve your sample and pay your deposit. This is a good-faith estimate, not a guarantee.</li><li><strong>Rush Orders:</strong> If a guaranteed date is agreed upon in writing, it is subject to your timely email approvals. Every 24-hour delay in your response may add 24 hours to the guarantee.</li><li><strong>Uncontrollable Events:</strong> We are not liable for delays caused by customs inspections, international holidays, or global logistics disruptions.</li></ul>"
        ],
        [
          "Governing Law and Jurisdiction",
          "<p>HL Supply LLC is a Delaware entity with operations in New York and New Jersey. This agreement is governed by the laws of the State of Delaware. You agree that any legal dispute arising from your purchase will be resolved in the appropriate courts of Delaware.</p>"
        ],
        [
          "Contact Information",
          "<p>HL Supply LLC · 24a Trolley Sq. Unit #4143, Wilmington, DE 19806<br />Phone: <a href=\"tel:+13022039882\">+1 (302) 203-9882</a> · Email: <a href=\"mailto:info@hotelluxurysupply.com\">info@hotelluxurysupply.com</a></p>"
        ]
      ]
    },
    "cookie-policy": {
      "h1": "Cookie Policy",
      "lede": "What this site stores on your device, why, and the controls you have.",
      "intro": "",
      "sections": [
        [
          "What Are Cookies?",
          "<p>Cookies are small text files placed on your device to help our website function properly and to provide us with information about how you interact with the site.</p>"
        ],
        [
          "How We Use Cookies",
          "<ul><li><strong>Necessary Cookies:</strong> Vital for the site to function, navigating the site, using the quote and request forms, and keeping your quote selections in your session.</li><li><strong>Functional Cookies:</strong> Remember your preferences for a more personalized experience.</li><li><strong>Analytics Cookies:</strong> Help us understand how visitors find us (e.g., via search or social media), so we can improve the site and manage production capacity.</li><li><strong>Marketing/Targeting Cookies:</strong> May show you relevant advertisements after you leave our site. We do not sell your cookie data to third-party data brokers.</li></ul>"
        ],
        [
          "International Data Flow",
          "<p>Because HL Supply LLC uses international manufacturing and logistics partners, some technical data collected via cookies may be processed outside the United States to facilitate order tracking and fulfillment.</p>"
        ],
        [
          "Your Choices and Control",
          "<ul><li><strong>Browser Settings:</strong> You can set your browser to accept or refuse cookies. Refusing essential cookies may restrict some functionality (like the artwork uploader and the quote cart).</li><li><strong>Global Privacy Control (GPC):</strong> Our website recognizes GPC signals. If your browser sends a GPC signal, we will automatically opt you out of non-essential tracking.</li></ul>"
        ],
        [
          "State Disclosures (Delaware, New York, New Jersey)",
          "<p>Under applicable state privacy laws, we disclose that we do not \"sell\" your personal data for money. The use of third-party analytics or advertising cookies may be considered a \"share\" under certain broad legal definitions. You may opt out at any time by contacting us.</p>"
        ],
        [
          "Updates to This Policy",
          "<p>We may update this Cookie Policy periodically to reflect changes in technology or to comply with new privacy regulations.</p>"
        ],
        [
          "Contact Us",
          "<p>HL Supply LLC · 24a Trolley Sq. Unit #4143, Wilmington, DE 19806<br />Phone: <a href=\"tel:+13022039882\">+1 (302) 203-9882</a> · Email: <a href=\"mailto:info@hotelluxurysupply.com\">info@hotelluxurysupply.com</a></p>"
        ]
      ]
    },
    "disclaimers": {
      "h1": "Legal Disclaimers",
      "lede": "What you acknowledge when you use this website and work with HL Supply LLC.",
      "intro": "<p>By accessing this website and engaging in a business relationship with HL Supply LLC, you acknowledge and agree to the following disclaimers.</p>",
      "sections": [
        [
          "Manufacturing and Origin Disclosure (EO 14392)",
          "<p>In accordance with Executive Order 14392 (March 2026) regarding truth in advertising and origin transparency:</p><ul><li><strong>Brand Identity:</strong> HL Supply LLC is an American-owned entity registered in Delaware, with operations in New York and New Jersey.</li><li><strong>International Fulfillment:</strong> While design, customer service, and management are performed within the United States, physical products are manufactured and fulfilled by our international manufacturing partners.</li><li><strong>Country of Origin:</strong> We do not represent our products as \"Made in the USA.\" Customers should expect international origin markings on products and packaging in compliance with US Customs and Border Protection (CBP) regulations.</li></ul>"
        ],
        [
          "Pricing and Shipping",
          "<ul><li><strong>Per-Unit Pricing:</strong> Prices shown are per unit and depend on style and quantity.</li><li><strong>Shipping Quoted Separately:</strong> Shipping and any applicable duties or customs charges are not included in the per-unit price; they are quoted separately and confirmed with your final quote.</li><li><strong>Regulatory Changes:</strong> We reserve the right to adjust website pricing at any time to reflect changes in material costs or trade policy.</li></ul>"
        ],
        [
          "Product Variance and Color Accuracy",
          "<p>Custom decoration involves physical materials and manual processes that differ from digital displays.</p><ul><li><strong>Color Matching:</strong> Because digital screens use RGB/HEX light and embroidery, printing, debossing, and etching use physical materials, a reasonable variance in color is an industry-standard tolerance and does not constitute a defect. Your approved sample, together with your written order specifications, is the definitive reference.</li><li><strong>Placement Tolerances:</strong> Minor variances in logo placement (a few millimeters) are within acceptable manufacturing standards.</li></ul>"
        ],
        [
          "Timeline and Estimated Delivery",
          "<ul><li><strong>4 to 6 Week Window:</strong> Our stated production time of approximately 4 to 6 weeks is a good-faith estimate, not a contractual guarantee.</li><li><strong>Force Majeure:</strong> We are not liable for delays caused by customs inspections, international holidays, flight cancellations, or global logistics disruptions.</li></ul>"
        ],
        [
          "Product Classification",
          "<ul><li><strong>Intended Use:</strong> Our products are hospitality amenities and retail goods intended for use by hotels, resorts, clubs, spas, and similar businesses and their guests.</li><li><strong>Non-Medical Disclaimer:</strong> Our slippers, sleep masks, yoga mats, and similar pieces are comfort amenities, not medical devices, and are not intended to treat, prevent, or mitigate any medical condition.</li></ul>"
        ],
        [
          "Intellectual Property of Customers",
          "<ul><li><strong>Logo Rights:</strong> HL Supply LLC acts solely as a manufacturer of the designs provided by the customer. We do not vet logos for trademark or copyright compliance.</li><li><strong>Assumption of Risk:</strong> The customer assumes all legal and financial liability for any trademark or copyright infringement claims arising from the production of their provided designs.</li></ul>"
        ],
        [
          "Limitation of Liability",
          "<p>To the maximum extent permitted by the laws of the State of Delaware, HL Supply LLC shall not be liable for any indirect, punitive, or consequential damages (including lost profits) arising from the use of our products or delays in our estimated production window. Our total liability in any dispute is strictly limited to the purchase price paid for the specific order in question.</p>"
        ],
        [
          "Errors and Omissions",
          "<p>While we strive for accuracy, we are not responsible for typographical errors regarding pricing or lead times listed on this website. We reserve the right to correct errors and cancel or adjust orders if necessary.</p>"
        ]
      ]
    },
    "accessibility": {
      "h1": "Accessibility Statement",
      "lede": "Our commitment to a website every guest-experience team can use.",
      "intro": "",
      "sections": [
        [
          "Our Commitment to Accessibility",
          "<p>HL Supply LLC is committed to ensuring digital accessibility for all visitors, including people with disabilities. We continually improve the user experience and apply relevant accessibility standards to hotelluxurysupply.com.</p>"
        ],
        [
          "Conformance Status",
          "<p>The Web Content Accessibility Guidelines (WCAG) define requirements for improving accessibility. HL Supply LLC strives to conform to WCAG 2.1 Level AA standards and monitors updates to WCAG 2.2.</p>"
        ],
        [
          "Accessibility Measures",
          "<ul><li><strong>Alternative Text:</strong> We aim to provide alt text for all functional images.</li><li><strong>Keyboard Navigation:</strong> We work to ensure our site is navigable using a keyboard alone.</li><li><strong>Contrast and Readability:</strong> We prioritize legible typography and readable color schemes.</li><li><strong>Consistent Structure:</strong> We use standard HTML headings and landmarks to help screen-reader users navigate.</li></ul>"
        ],
        [
          "Known Limitations and Alternatives",
          "<p>Despite our efforts, some limitations may exist.</p><ul><li><strong>Artwork Upload Forms:</strong> Some users on older screen readers may encounter difficulty with the drag-and-drop artwork upload.</li><li><strong>Our Solution:</strong> If you encounter any issue uploading a logo or reviewing a proof, please call us at <a href=\"tel:+13022039882\">+1 (302) 203-9882</a> or email <a href=\"mailto:info@hotelluxurysupply.com\">info@hotelluxurysupply.com</a>, and our team will manually process your assets and describe all design proofs.</li></ul>"
        ],
        [
          "Feedback",
          "<p>We welcome your feedback on the accessibility of our website. If you encounter barriers, please contact us:<br />Phone: <a href=\"tel:+13022039882\">+1 (302) 203-9882</a> · Email: <a href=\"mailto:info@hotelluxurysupply.com\">info@hotelluxurysupply.com</a><br />We aim to respond to accessibility feedback within two (2) business days.</p>"
        ],
        [
          "Assessment Approach",
          "<p>We assess accessibility through self-evaluation using automated tools, manual testing of critical request-path pages, and review of user feedback.</p>"
        ]
      ]
    },
    "refund-return-policy": {
      "h1": "Refund &amp; Return Policy",
      "lede": "How deposits, cancellations, and quality claims are handled on custom orders.",
      "intro": "<p>We understand that custom orders require a significant commitment from both our customers and our production team. Our goal is to protect the work and materials invested in each order while treating customers fairly when circumstances change or a product does not meet the approved specifications. Because every piece is manufactured with your logo and cannot be resold, we do not accept returns or exchanges of correctly produced goods. The sections below set out how deposits, cancellations, and quality claims are handled.</p>",
      "sections": [
        [
          "The Approval-Then-Deposit Standard",
          "<p>Our process is designed so you approve exactly what you're getting before you commit:</p><ul><li>We create a <strong>digital mockup</strong> of your logo on your chosen piece.</li><li>We produce a <strong>physical sample</strong> for your approval.</li><li>Once you approve the sample, we <strong>invoice</strong> you.</li><li>You pay a <strong>50% deposit</strong>.</li><li><strong>Production begins.</strong></li></ul><p>Approval confirms acceptance of the design, colors, dimensions, materials, and other specifications shown. Where an order proceeds without a physical sample, the approved digital proof and your written order specifications are the reference for the finished goods.</p>"
        ],
        [
          "Deposits and Cancellations",
          "<p>A 50% deposit is required before production begins.</p><ul><li><strong>Before materials are ordered or production is scheduled:</strong> The deposit may be cancelled and refunded in full.</li><li><strong>After materials have been ordered or production has begun:</strong> The deposit becomes non-refundable only to the extent necessary to cover completed work, committed materials, supplier charges, and other costs already incurred for the order. Any remaining unused portion will be refunded or, at your option, applied as a credit toward a future order.</li></ul><p>The same principle applies to any other amount paid toward the order. On request, we will provide a plain summary of the costs already committed at the time of cancellation.</p>"
        ],
        [
          "Reporting Quality Concerns",
          "<p>Please inspect your order promptly after delivery.</p><ul><li><strong>Within 14 calendar days of delivery:</strong> Report visible shortages, shipping damage, incorrect customization, or apparent manufacturing defects.</li><li><strong>Within 30 calendar days of delivery:</strong> Report defects that could not reasonably have been identified during the initial inspection.</li><li><strong>Filing a claim:</strong> Email <a href=\"mailto:info@hotelluxurysupply.com\">info@hotelluxurysupply.com</a> with your order number, high-resolution photographs of the issue, the number of affected units, and a brief description.</li></ul><p>We will not deny a valid claim solely because you opened your cartons gradually, provided the issue is reported within the applicable period.</p>"
        ],
        [
          "What Qualifies as a Defect",
          "<p>A defect is a material difference from the approved proof, sample, or written order specifications that affects the product's appearance, branding, construction, safety, or intended use.</p><p>Minor variations that are normal in textile, leather, and custom manufacturing are not considered defects when they remain within the tolerances disclosed before approval. These include:</p><ul><li><strong>Color variance:</strong> A reasonable variance between your screen's display (RGB) and physical thread, ink, or finish, which is why we provide a sample for approval first.</li><li><strong>Placement variance:</strong> Minor shifts in logo placement of up to a few millimeters.</li><li><strong>Measurement and packaging variance:</strong> Slight differences in dimensions or packaging that do not affect branding or intended use.</li></ul><p>Issues resulting from customer-approved artwork or specifications, improper storage, misuse, normal wear, or alterations made after delivery are not covered.</p>"
        ],
        [
          "How We Resolve Valid Claims",
          "<p>For a confirmed defect, our first remedy will normally be to repair or remake the affected units at no additional product cost. We also cover reasonable shipping costs associated with correcting a confirmed manufacturing error.</p><ul><li><strong>Physical returns are usually unnecessary:</strong> We do not normally require you to ship products back, as clear photographs are sufficient. If a physical inspection is needed, we will arrange it and cover the shipping cost.</li><li><strong>When a repair or remake is not the right answer:</strong> If it is not practical, cannot be completed within a reasonable timeframe, or would no longer meet your documented business need, we may provide a proportional refund for the affected units, a credit toward the outstanding balance, a replacement with an agreed alternative, or a full refund for the affected portion of the order.</li><li><strong>Outstanding balance:</strong> You will not be required to pay the remaining balance for confirmed defective units while a claim is being reviewed.</li><li><strong>If a replacement does not resolve the issue:</strong> Where a replacement attempt does not correct the same confirmed issue, you may request a refund or credit for the affected units.</li></ul>"
        ],
        [
          "Our Commitment",
          "<p>We review claims in good faith, communicate clearly, and work toward a practical resolution. In return, we ask that customers provide reasonable documentation and an opportunity for us to inspect, repair, or replace affected products before initiating a chargeback or third-party dispute.</p>"
        ],
        [
          "Contact Information",
          "<p>HL Supply LLC · 24a Trolley Sq. Unit #4143, Wilmington, DE 19806<br />Phone: <a href=\"tel:+13022039882\">+1 (302) 203-9882</a> · Email: <a href=\"mailto:info@hotelluxurysupply.com\">info@hotelluxurysupply.com</a></p>"
        ]
      ]
    }
  };

  // Present only when the build set this from a non-empty config/google-ads.id.
  // An empty id omits the sentences, because the tag is not shipped.
  function googleAdsDisclosure() {
    return window.HL_GOOGLE_ADS_DISCLOSURE === true;
  }
  var GOOGLE_ADS_PRIVACY_ITEM = "<li><strong>Advertising Measurement:</strong> The Google Ads tag (Google LLC) loads on every page to measure ad clicks and whether a quote request was submitted. It may set cookies. The contents of our forms are not sent to Google. For visitors in the European Economic Area, the United Kingdom, and Switzerland, and for browsers that send a Global Privacy Control signal, this is off by default. Google describes this in <a href=\"https://policies.google.com/technologies/partner-sites\">How Google uses information from sites or apps that use our services</a>. Ad settings are at <a href=\"https://adssettings.google.com\">https://adssettings.google.com</a>.</li>";
  var GOOGLE_ADS_COOKIE_ITEM = "<li><strong>Google Ads:</strong> The Google Ads tag may set first-party cookies named _gcl_au and _gcl_aw (about 90 days) to measure ad clicks and whether a quote request was submitted, and Google may set IDE and test_cookie on doubleclick.net. These cookies are off by default for visitors in the European Economic Area, the United Kingdom, and Switzerland, and for browsers that send a Global Privacy Control signal. The contents of our forms are not stored in these cookies. See <a href=\"https://policies.google.com/technologies/partner-sites\">How Google uses information from sites or apps that use our services</a> and <a href=\"https://adssettings.google.com\">https://adssettings.google.com</a>.</li>";
  function legalSectionHTML(key, section) {
    var html = section[1];
    if (!googleAdsDisclosure()) return html;
    if (key === "privacy" && section[0] === "Sharing With Third Parties") {
      return html.replace("<li><strong>Legal Authorities:</strong>", GOOGLE_ADS_PRIVACY_ITEM + "<li><strong>Legal Authorities:</strong>");
    }
    if (key === "cookie-policy" && section[0] === "How We Use Cookies") {
      return html.replace("</ul>", GOOGLE_ADS_COOKIE_ITEM + "</ul>");
    }
    return html;
  }
  function legalHTML(key) {
    var pg = LEGAL[key];
    var body = pg.sections.map(function (s) { return "<h2>" + s[0] + "</h2>" + legalSectionHTML(key, s); }).join("");
    return (
      crumbs(PAGES[key].crumb) +
      hero("HL Supply / Legal", pg.h1, pg.lede) +
      '<div class="page-body page-body--legal">' +
      '<p class="page-note">' + LEGAL_EFFECTIVE + "</p>" +
      (pg.intro || "") +
      body +
      "</div>"
    );
  }

  /* ================= registry ================= */

  var PAGES = {
    about: {
      path: "/about/",
      title: "About Hotel Luxury Supply: Bespoke Design Studio",
      description: "Hotel Luxury Supply designs custom products for luxury hotels, resorts, private clubs, and spas.",
      keywords: ["bespoke hospitality products", "luxury hotel merchandise supplier", "hotel product design studio"],
      schemaType: "AboutPage",
      crumb: "About",
      render: aboutHTML
    },
    process: {
      path: "/process/",
      title: "How It Works: Begin, Design, Make, Deliver | HL Supply",
      description: "How Hotel Luxury Supply makes custom hotel products: brief, mockup and proof, then a turnaround confirmed with your quote.",
      keywords: ["custom hotel products process", "how to order custom hotel amenities", "custom merchandise lead time"],
      schemaType: "WebPage",
      crumb: "Process",
      render: processHTML
    },
    contact: {
      path: "/contact/",
      title: "Talk to a Project Lead | Hotel Luxury Supply",
      description: "Contact Hotel Luxury Supply in Wilmington: info@hotelluxurysupply.com or +1 (302) 203-9882. A project lead replies with product direction.",
      keywords: ["contact Hotel Luxury Supply", "hotel luxury supply contact"],
      schemaType: "ContactPage",
      crumb: "Contact",
      render: contactHTML,
      bind: bindContact
    },
    lookbook: {
      path: "/lookbook/",
      title: "The Hotel Luxury Supply Lookbook: Custom Hotel Amenities PDF",
      description: "Download the Hotel Luxury Supply lookbook: custom hotel supplies across eight categories and five collections, with minimums, methods, and lead times.",
      keywords: ["hotel amenities lookbook", "custom hotel products catalog pdf", "hotel merchandise catalog"],
      schemaType: "WebPage",
      crumb: "Lookbook",
      render: lookbookHTML,
      bind: bindLookbook
    },
    privacy: {
      path: "/privacy/",
      title: "Privacy Policy | HL Supply",
      description: "How HL Supply LLC collects, uses, and protects personal information when you request quotes, mockups, and custom hotel supplies on hotelluxurysupply.com.",
      schemaType: "WebPage",
      crumb: "Privacy Policy",
      noindex: true,
      render: function () { return legalHTML("privacy"); }
    },
    terms: {
      path: "/terms/",
      title: "Terms of Service | HL Supply",
      description: "Terms for custom hotel supply orders from HL Supply LLC: approvals, deposits, cancellations, quality claims, color standards, shipping, and governing law.",
      schemaType: "WebPage",
      crumb: "Terms of Service",
      noindex: true,
      render: function () { return legalHTML("terms"); }
    },
    "cookie-policy": {
      path: "/cookie-policy/",
      title: "Cookie Policy | HL Supply",
      description: "How hotelluxurysupply.com uses cookies and browser storage, the choices and controls available to you, and how we honor Global Privacy Control signals.",
      schemaType: "WebPage",
      crumb: "Cookie Policy",
      noindex: true,
      render: function () { return legalHTML("cookie-policy"); }
    },
    disclaimers: {
      path: "/disclaimers/",
      title: "Legal Disclaimers | HL Supply",
      description: "Legal disclaimers for HL Supply LLC: origin transparency, pricing and shipping, color and placement variance, timelines, product classification, and liability.",
      schemaType: "WebPage",
      crumb: "Disclaimers",
      noindex: true,
      render: function () { return legalHTML("disclaimers"); }
    },
    accessibility: {
      path: "/accessibility/",
      title: "Accessibility Statement | HL Supply",
      description: "HL Supply LLC's commitment to digital accessibility for hotelluxurysupply.com: WCAG 2.1 AA conformance goals, measures taken, known limitations, and how to reach us.",
      schemaType: "WebPage",
      crumb: "Accessibility",
      noindex: true,
      render: function () { return legalHTML("accessibility"); }
    },
    "refund-return-policy": {
      path: "/refund-return-policy/",
      title: "Refund & Return Policy | HL Supply",
      description: "Deposits, cancellations, and quality claims on custom hotel supplies: approval before deposit, reporting windows, defects, and remedies.",
      schemaType: "WebPage",
      crumb: "Refund & Return Policy",
      noindex: true,
      render: function () { return legalHTML("refund-return-policy"); }
    }
  };

  // 2026-12-03: the lookbook PDF is parked until after launch. The page, its form and the generator stay in the repo;
  // flip LOOKBOOK_LIVE (here, in build.js and in the two test suites) to bring it back.
  var LOOKBOOK_LIVE = false;
  if (!LOOKBOOK_LIVE) delete PAGES.lookbook;

  // Render a page into the shared mount. Static build: skip when pre-rendered.
  function render(slug, mount) {
    var page = PAGES[slug];
    if (!page || !mount) return false;
    var view = document.getElementById("viewPage");
    var pre = !!(view && view.hasAttribute("data-prerendered"));
    if (pre) view.removeAttribute("data-prerendered");
    if (!pre) mount.innerHTML = page.render();
    mount.setAttribute("data-page", slug);
    if (page.bind) page.bind(mount);
    return true;
  }

  // Guides and the glossary are generated at build time from content/*.
  // In SPA/preview mode (source files) they are not available, so show a
  // calm pointer instead of a broken page. Static pages are pre-rendered.
  function renderContent(seg, mount) {
    if (!mount) return;
    var view = document.getElementById("viewPage");
    if (view && view.hasAttribute("data-prerendered")) { view.removeAttribute("data-prerendered"); return; }
    var isGlossary = seg[0] === "glossary";
    var label = isGlossary ? "Glossary" : (seg[0] === "for" ? "Programs" : seg[0] === "work" ? "Work" : "Guides");
    mount.innerHTML =
      crumbs(label) +
      hero("Hotel Luxury Supply / " + label,
        isGlossary ? "Hospitality customization glossary" : (seg[0] === "for" ? "Custom goods by property and event" : "Buying guides"),
        "This content is generated for the published site. Open the preview deployment to read it, or continue to the catalog.") +
      '<div class="btn-row"><a class="btn btn--solid" href="' + U("#/products") + '">Explore Products</a><a class="btn" href="' + U("#/contact") + '">Talk to a project lead</a></div>';
    mount.setAttribute("data-page", seg.join("/"));
  }

  PAGES.__render = render;
  PAGES.__renderContent = renderContent;
  PAGES.__list = function () {
    return Object.keys(PAGES).filter(function (k) { return k.indexOf("__") !== 0; });
  };
  return PAGES;
})();
