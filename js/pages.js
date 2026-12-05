// Hotel Luxury Supply — Phase 3: trust & entity pages.
// /about/, /process/, /contact/, /catalog/ (the product catalog PDF, behind a name-and-email form) and the legal pages (/privacy/, /terms/, /cookie-policy/, /disclaimers/, /accessibility/, /refund-return-policy/) — content lives here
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
      "Production begins once you approve the proof. Turnaround is typically 20 to 30 days for most orders, and about 60 days for woven totes.",
      "Your part: proof approval. Ours: production, quality review, and updates from your project lead.",
      "typically 20 to 30 days; woven totes about 60 days"],
    ["IV", "Deliver", "Arrive at the property",
      "Goods are packed individually and shipped to the destination named in your quote. Staged deliveries can be planned for large amenity programs.",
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
      '<dl class="facts" aria-label="At a glance"><div><dt>Steps</dt><dd>Begin · Design · Make · Deliver</dd></div><div><dt>Turnaround</dt><dd>typically 20 to 30 days; woven totes about 60 days</dd></div><div><dt>Quantity tiers</dt><dd>On each product</dd></div><div><dt>Minimums</dt><dd>100 to 1,000 by category</dd></div><div><dt>Pricing</dt><dd>Confirmed at quote review</dd></div></dl>' +
      '<p class="category-answer">Hotel Luxury Supply’s process runs Begin, Design, Make, Deliver. Turnaround is typically 20 to 30 days for most orders, and about 60 days for woven totes; before that, artwork, mockups, and a quote on each piece’s quantity tiers are prepared with a project lead. Minimums start at 100 units for hats and leather goods, 200 for bags and bottles, 500 for flip-flops, and 1,000 pairs for slippers.</p>' +
      '<div class="psteps">' + steps + "</div>" +
      '<section class="page-section page-section--tint">' +
      "<h2>Planning your timeline</h2>" +
      '<table class="ptable">' +
      "<thead><tr><th scope=\"col\">Milestone</th><th scope=\"col\">What happens</th><th scope=\"col\">Typical timing</th></tr></thead>" +
      "<tbody>" +
      "<tr><th scope=\"row\">Brief</th><td>Direction, quantity, and artwork shared with a project lead</td><td>Day one</td></tr>" +
      "<tr><th scope=\"row\">Mockup and proof</th><td>Logo placement, colors, materials, and packaging confirmed</td><td>Confirmed with your quote</td></tr>" +
      "<tr><th scope=\"row\">Production</th><td>Customization and quality review</td><td>Typically 20 to 30 days; woven totes about 60 days.</td></tr>" +
      "<tr><th scope=\"row\">Delivery</th><td>Shipping to the destination in your quote</td><td>Quoted per destination</td></tr>" +
      "</tbody></table>" +
      "<p class=\"page-note\">For an opening, a tournament, or a seasonal launch, share the date in your quote or bespoke request and your project lead will build the schedule backwards from it.</p>" +
      "</section>" +
      '<section class="page-section">' +
      "<h2>Minimums and quantity tiers</h2>" +
      "<p>Every product carries per-piece quantity tiers, listed on its product page, and the published price includes the logo. Minimum order quantities by category: hats 100, leather goods 100, bags 200, bottles 200, flip-flops 500, slippers 1,000 pairs, and accessories from 100 to 250 depending on the item. A quantity between two tiers takes the lower tier's per-piece price. Where the first published price starts above the minimum, quantities in that gap are confirmed with the quote. The Sovereign and the Atelier are quoted on request above 1,000 units. Final pricing is confirmed at quote review.</p>" +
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
  // until the owner pastes a Calendly-style URL the second button requests a call back by email)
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
    function clearField(el) {
      var field = el.closest(".qd-field");
      if (!field) return;
      field.classList.remove("is-invalid");
      field.removeAttribute("data-error");
      el.removeAttribute("aria-invalid");
      el.removeAttribute("aria-describedby");
      var note = field.querySelector(".field-error");
      if (note) note.remove();
    }
    function markField(el, message, format) {
      var field = el.closest(".qd-field");
      if (field) {
        field.classList.add("is-invalid");
        if (format) field.setAttribute("data-error", "format");
        var note = document.createElement("span");
        note.id = el.id + "-error";
        note.className = "field-error";
        note.textContent = message;
        field.appendChild(note);
        el.setAttribute("aria-describedby", note.id);
      }
      el.setAttribute("aria-invalid", "true");
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var err = root.querySelector("#cfError");
      if (form.querySelector("#cfSubmit").disabled) return;
      var name = form.querySelector("#cf-name"), email = form.querySelector("#cf-email"), msg = form.querySelector("#cf-message");
      [name, email, msg].forEach(clearField);
      var problems = [];
      if (!name.value.trim()) problems.push({ el: name, label: "Name", message: "Enter your name." });
      if (!email.value.trim()) problems.push({ el: email, label: "Email", message: "Enter your email." });
      else if (email.value.indexOf("@") === -1) problems.push({ el: email, label: "Email", message: "Enter an email address in the format name@domain.com.", format: true });
      if (!msg.value.trim()) problems.push({ el: msg, label: "Message", message: "Enter your message." });
      if (problems.length) {
        problems.forEach(function (p) { markField(p.el, p.message, p.format); });
        err.textContent = "Please complete: " + problems.map(function (p) { return p.label; }).join(", ") + ".";
        if (problems.some(function (p) { return p.format; })) err.textContent += " Enter an email address in the format name@domain.com.";
        err.hidden = false;
        try { problems[0].el.focus(); } catch (x) { /* ignore */ }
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
      if (e.target && e.target.closest && e.target.closest("#contactForm")) clearField(e.target);
    });
  }

  /* ================= CATALOG (the product catalog PDF, behind a name-and-email form) ================= */

  // scripts/catalog-pdf.js builds the file into /downloads/ on every build. Its address is put on the
  // page only after the visitor's details have been sent, so the pre-rendered HTML carries no link to it.
  var CATALOG_PDF = "downloads/hotel-luxury-supply-catalog.pdf";
  var CATALOG_FILENAME = "Hotel-Luxury-Supply-Catalog.pdf";

  function catalogAltHTML() {
    var P = window.HLPricing;
    var live = (window.HL_CATEGORIES || []).filter(function (c) { return !c.comingSoon; });
    var prods = window.HL_PRODUCTS || [];
    var chapters = live.map(function (cat) {
      var items = prods.filter(function (p) { return p.category === cat.slug; });
      if (!items.length) return "";
      var pieces = items.map(function (p) {
        var specs = (p.specifications || []).map(function (s) {
          return "<li><strong>" + esc(s.label) + ":</strong> " + esc(s.value) + "</li>";
        }).join("");
        // B-002 (Atelier) and B-004 (Sovereign) stop at the last published tier.
        // quoteAboveMax on the product decides when that flag is on the data.
        var closed = p && Object.prototype.hasOwnProperty.call(p, "quoteAboveMax")
          ? !!p.quoteAboveMax
          : p.id === "B-002" || p.id === "B-004";
        var tiers = (p.tiers || []).map(function (tier, i, all) {
          var qty = P ? P.formatQty(tier.qty) : String(tier.qty);
          var price = P ? P.formatUnit(tier.price) : String(tier.price);
          var open = !(closed && i === all.length - 1);
          return qty + (open ? "+" : "") + " at " + price;
        }).join("; ");
        if (closed && (p.tiers || []).length) tiers += "; Quoted on request";
        return (
          "<article>" +
          '<h4><a href="' + U("#/products/" + p.category + "/" + p.slug) + '">' + esc(p.name) + "</a></h4>" +
          "<p>" + esc(p.ref) + " · Minimum " + (P ? P.formatQty(p.moq) : p.moq) + " " + esc(p.unitLabel) + ". " + esc(p.description || "") + "</p>" +
          (specs ? "<ul>" + specs + "</ul>" : "") +
          "<p>Quantity pricing: " + esc(tiers) + ".</p>" +
          "</article>"
        );
      }).join("");
      return "<h3>" + esc(cat.name) + "</h3>" + pieces;
    }).join("");
    return (
      '<section class="catalog-html" id="catalog-html" aria-labelledby="catalogHtmlTitle">' +
      '<h2 id="catalogHtmlTitle">The collection, in HTML</h2>' +
      "<p>This list is the HTML alternative to the catalog PDF. It carries the same pieces, specifications, minimums and quantity prices. Each name links to the product page, where the photograph sits with the same figures. The PDF is laid out for print and is not a tagged document. Call <a href=\"tel:+13022039882\">+1 (302) 203-9882</a> or email <a href=\"mailto:info@hotelluxurysupply.com\">info@hotelluxurysupply.com</a> if you need the list another way.</p>" +
      chapters +
      "</section>"
    );
  }

  function catalogHTML() {
    var live = (window.HL_CATEGORIES || []).filter(function (c) { return !c.comingSoon; });
    var cats = live.map(function (c) { return c.name; });
    var n = (window.HL_PRODUCTS || []).filter(function (p) { return live.some(function (c) { return c.slug === p.category; }); }).length;
    return (
      crumbs("Catalog") +
      hero("Hotel Luxury Supply / The Collection", "The product catalog and price guide.",
        "Every piece in the collection in one PDF, with its photograph, materials, customization, minimum order and quantity pricing. Tell us who is asking and the download starts.") +
      '<div class="contact-grid catalog-grid">' +
      '  <aside class="contact-card catalog-card">' +
      '    <figure class="catalog-cover">' +
      '      <span class="catalog-cover__ribbon" aria-hidden="true"></span>' +
      '      <img class="catalog-cover__mark" src="' + A("assets/icons/icon-96.png") + '" alt="Hotel Luxury Supply monogram" width="96" height="96" loading="lazy" decoding="async" />' +
      '      <span class="catalog-cover__photo"><img src="' + A("assets/catalog/hotel-boutique-custom-tote-bag-display.jpg") + '" alt="Cover of the catalog: a navy woven tote on a hotel boutique counter" loading="lazy" decoding="async" /></span>' +
      '      <span class="catalog-cover__title">The Collection</span>' +
      '      <span class="catalog-cover__sub">Product Catalog &amp; Price Guide</span>' +
      "    </figure>" +
      "    <h2>What’s inside</h2>" +
      '    <ul class="contact-card__list">' +
      "      <li>" + n + " pieces across " + cats.length + " categories: " + esc(cats.join(", ")) + "</li>" +
      "      <li>Each piece with its photograph, materials, logo method, minimum order and the unit price at every quantity tier</li>" +
      "      <li>A price index of the whole collection on two pages</li>" +
      "      <li>How a project runs, the five collections, and the route to a bespoke piece</li>" +
      "    </ul>" +
      '    <p class="page-note">The prices are the tier prices on each <a href="' + U("#/products") + '">product page</a>. Final pricing is confirmed at quote review.</p>' +
      "  </aside>" +
      '  <section class="qcard contact-form" aria-labelledby="catalogFormTitle">' +
      '    <h2 id="catalogFormTitle">Download the catalog</h2>' +
      '    <form id="catalogForm" class="qd-form" novalidate>' +
      '      <div class="qd-field" data-field="name"><label for="cat-name">Name</label><input id="cat-name" name="name" type="text" autocomplete="name" required /></div>' +
      '      <div class="qd-field" data-field="email"><label for="cat-email">Work email</label><input id="cat-email" name="email" type="email" autocomplete="email" required /></div>' +
      '      <div class="qd-field qd-field--wide" data-field="property"><label for="cat-property">Property / Company <span class="qd-optional">(optional)</span></label><input id="cat-property" name="property" type="text" autocomplete="organization" /></div>' +
      '      <input type="text" name="website" id="cat-website" class="hp-field" tabindex="-1" autocomplete="off" aria-hidden="true" />' +
      '      <div class="qerror" id="catError" role="alert" hidden></div>' +
      '      <button type="submit" class="btn btn--solid qaction" id="catSubmit">Download the Catalog</button>' +
      '      <p class="qnote">The PDF downloads as soon as your details are sent. A project lead may follow up to see whether a mockup or a quote would help. No newsletter. <a href="' + U("#/privacy") + '">Privacy Policy</a>.</p>' +
      '      <p class="page-note"><a href="' + U("#/catalog/accessible") + '">Accessible HTML version</a> of this catalog, with the same specifications, minimums and prices.</p>' +
      "    </form>" +
      '    <div class="qsuccess contact-success" id="catalogSuccess" hidden>' +
      '      <div class="qsuccess__rule" aria-hidden="true"></div>' +
      "      <h2>Your catalog is ready.</h2>" +
      "      <p>The download has started. If it has not, use the button below.</p>" +
      '      <div class="btn-row"><a class="btn btn--solid" id="catDownload" download="' + CATALOG_FILENAME + '">Download the Catalog (PDF)</a><a class="btn" href="' + U("#/products") + '">Explore the Collection</a></div>' +
      '      <p class="page-note catalog-next">Have a piece in mind? <a href="' + U("#/quote") + '">Build a quote</a> or <a href="' + U("#/contact") + '">talk to a project lead</a>.</p>' +
      "    </div>" +
      "  </section>" +
      "</div>"
    );
  }

  function catalogAccessibleHTML() {
    return (
      crumbs("Accessible catalog") +
      hero("Hotel Luxury Supply / The Collection", "The catalog, in HTML.",
        "Every piece in the collection, with its specifications, minimum order and quantity prices. This is the HTML alternative to the print PDF.") +
      '<div class="page-body">' + catalogAltHTML() + "</div>"
    );
  }

  function bindCatalog(root) {
    var form = root.querySelector("#catalogForm");
    if (!form || form.__bound) return;
    form.__bound = true;
    var HL = window.HLLeads;
    var dl = root.querySelector("#catDownload");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var err = root.querySelector("#catError");
      if (form.querySelector("#catSubmit").disabled) return;
      var name = form.querySelector("#cat-name"), email = form.querySelector("#cat-email");
      form.querySelectorAll(".qd-field").forEach(function (field) {
        field.classList.remove("is-invalid");
        field.removeAttribute("data-error");
        var input = field.querySelector("input, textarea");
        if (input && input.type !== "text" || (input && input.id !== "cat-website")) {
          if (input && input.id !== "cat-website") {
            input.removeAttribute("aria-invalid");
            input.removeAttribute("aria-describedby");
          }
        }
        var old = field.querySelector(".field-error");
        if (old) old.remove();
      });
      var problems = [];
      if (!name.value.trim()) problems.push({ el: name, label: "Name", message: "Enter your name." });
      if (!email.value.trim()) problems.push({ el: email, label: "Work email", message: "Enter your email." });
      else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.value.trim())) problems.push({ el: email, label: "Work email", message: "Enter an email address in the format name@domain.com.", format: true });
      if (problems.length) {
        problems.forEach(function (p) {
          var field = p.el.closest(".qd-field");
          if (field) {
            field.classList.add("is-invalid");
            if (p.format) field.setAttribute("data-error", "format");
            var note = document.createElement("span");
            note.id = p.el.id + "-error";
            note.className = "field-error";
            note.textContent = p.message;
            field.appendChild(note);
            p.el.setAttribute("aria-describedby", note.id);
          }
          p.el.setAttribute("aria-invalid", "true");
        });
        err.textContent = "Please complete: " + problems.map(function (p) { return p.label; }).join(", ") + ".";
        if (problems.some(function (p) { return p.format; })) err.textContent += " Enter an email address in the format name@domain.com.";
        err.hidden = false;
        try { problems[0].el.focus(); } catch (x) { /* ignore */ }
        return;
      }
      HL.clearFailure(err);
      var payload = {
        name: name.value.trim(), email: email.value.trim(),
        property: (form.querySelector("#cat-property").value || "").trim(),
        request: "Product catalog (PDF)",
        website: (form.querySelector("#cat-website") || {}).value || ""
      };
      var btn = form.querySelector("#catSubmit");
      HL.busy(btn, true);
      HL.send("catalog", payload).then(function (res) {
        HL.busy(btn, false);
        if (!res.ok) { HL.showFailure(err, res); return; }
        if (HL.track) HL.track("Catalog Request");
        var url = A(CATALOG_PDF);
        dl.setAttribute("href", url);
        form.hidden = true;
        var ok = root.querySelector("#catalogSuccess");
        ok.hidden = false;
        var h = ok.querySelector("h2");
        if (h) { h.setAttribute("tabindex", "-1"); try { h.focus(); } catch (x) { /* ignore */ } }
        // Start the download. window.HL_DOWNLOAD lets tests and previews observe it; a browser that
        // refuses a download it did not see a click for still has the button.
        try {
          if (typeof window.HL_DOWNLOAD === "function") window.HL_DOWNLOAD(url, CATALOG_FILENAME);
          else dl.click();
        } catch (x) { /* the button remains */ }
      });
    });
    form.addEventListener("input", function (e) {
      var field = e.target.closest && e.target.closest(".qd-field");
      if (!field) return;
      field.classList.remove("is-invalid");
      field.removeAttribute("data-error");
      e.target.removeAttribute("aria-invalid");
      e.target.removeAttribute("aria-describedby");
      var note = field.querySelector(".field-error");
      if (note) note.remove();
    });
    if (dl) dl.addEventListener("click", function () {
      if (HL && HL.track) HL.track("Catalog Download");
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
          "<p>We do not \"sell\" your personal data to third parties for marketing purposes. We only disclose data to:</p><ul><li><strong>Logistics Partners:</strong> International and domestic carriers (e.g., USPS, FedEx, UPS).</li><li><strong>Customs Brokers:</strong> Where required to facilitate the legal entry of goods.</li><li><strong>Payment Processors:</strong> To securely process transactions.</li><li><strong>Form Delivery:</strong> Form submissions, including any files you attach, are processed and stored by Formspree (Formspree, Inc., <a href=\"https://formspree.io/legal/privacy-policy\">https://formspree.io/legal/privacy-policy</a>) to deliver them to a project lead by email. The service that hosts this website processes that data only on our behalf.</li><li><strong>Advertising Measurement:</strong> This website uses Google Ads tags (Google LLC, <a href=\"https://policies.google.com/privacy\">https://policies.google.com/privacy</a>) on its pages to measure how well our advertising works, including when a quote request is submitted. Google may set cookies for this purpose but does not receive the contents of any form. For visitors in the EEA, the UK and Switzerland, and for browsers sending a Global Privacy Control signal, advertising cookies are off by default.</li><li><strong>Legal Authorities:</strong> When required by law or to protect our rights in a dispute.</li></ul>"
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
          "<ul><li><strong>Standard Lead Time:</strong> Our estimated production timeline is typically 20 to 30 days for most orders, and about 60 days for woven totes, after you approve your sample and pay your deposit. This is a good-faith estimate, not a guarantee.</li><li><strong>Rush Orders:</strong> If a guaranteed date is agreed upon in writing, it is subject to your timely email approvals. Every 24-hour delay in your response may add 24 hours to the guarantee.</li><li><strong>Uncontrollable Events:</strong> We are not liable for delays caused by customs inspections, international holidays, or global logistics disruptions.</li></ul>"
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
          "<ul><li><strong>Necessary Cookies:</strong> Vital for the site to function, navigating the site, using the quote and request forms, and keeping your quote selections in your session.</li><li><strong>Functional Cookies:</strong> Remember your preferences for a more personalized experience.</li><li><strong>Analytics Cookies:</strong> Help us understand how visitors find us (e.g., via search or social media), so we can improve the site and manage production capacity.</li><li><strong>Marketing/Targeting Cookies:</strong> May show you relevant advertisements after you leave our site. We do not sell your cookie data to third-party data brokers.</li><li><strong>Advertising Measurement:</strong> This website uses Google Ads tags (Google LLC, <a href=\"https://policies.google.com/privacy\">https://policies.google.com/privacy</a>) on its pages to measure how well our advertising works, including when a quote request is submitted. Google may set cookies for this purpose but does not receive the contents of any form. For visitors in the EEA, the UK and Switzerland, and for browsers sending a Global Privacy Control signal, advertising cookies are off by default.</li></ul>"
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
          "<ul><li><strong>Typical Lead Time:</strong> Our stated production time is typically 20 to 30 days for most orders, and about 60 days for woven totes. This is a good-faith estimate, not a contractual guarantee.</li><li><strong>Force Majeure:</strong> We are not liable for delays caused by customs inspections, international holidays, flight cancellations, or global logistics disruptions.</li></ul>"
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
      "lede": "How we aim to meet WCAG 2.2 Level AA, and how to tell us when something gets in the way.",
      "intro": "",
      "sections": [
        [
          "Our Commitment",
          "<p>HL Supply LLC wants hotelluxurysupply.com to work for the people who plan guest products, including people with disabilities. We repair barriers as we find them. The standard we work to is the Web Content Accessibility Guidelines.</p>"
        ],
        [
          "Conformance status",
          "<p>We aim to conform to <a href=\"https://www.w3.org/TR/WCAG22/\">WCAG 2.2</a> Level AA. This website <strong>partially conforms</strong> to WCAG 2.2 Level AA: the pages and states we have checked meet the criteria we tested, and the gaps we still know about are listed below. Partially conforms means some parts of the content do not fully meet the standard.</p><p>This page is not a certification, not an audit report, and not a claim that every page fully conforms.</p>"
        ],
        [
          "What is in place",
          "<ul><li>Each page has one main region, and the first keyboard stop is “Skip to main content.”</li><li>Name, email, telephone and organization fields on the quote and bespoke forms tell the browser what they are for.</li><li>An incomplete quote, contact, catalog or concierge form names the missing fields, marks each one, and moves focus to the first.</li><li>Form fields and quantity buttons use a border that meets non-text contrast. Inline links are underlined.</li><li>Wide comparison tables can be scrolled from the keyboard, and empty header cells are named.</li><li>The sticky header leaves room so a focused field is not covered. The mobile menu keeps focus inside the panel.</li><li>Removing a piece from the quote cart moves focus and announces that the item was removed.</li></ul>"
        ],
        [
          "Known limitations",
          "<p>These are why the status above is partial.</p><ul><li><strong>Catalog PDF.</strong> The downloadable catalog is laid out for print and is not a tagged PDF. The same pieces, specifications, minimum orders and quantity prices are in the <a href=\"" + U("#/catalog/accessible") + "\">accessible HTML version</a> and on each product page. Call <a href=\"tel:+13022039882\">+1 (302) 203-9882</a> or email <a href=\"mailto:info@hotelluxurysupply.com\">info@hotelluxurysupply.com</a> if you need them another way.</li><li><strong>Coverage.</strong> Representative pages were checked with automated tools and a keyboard: the homepage, quote, contact, bespoke, a category, a product, a guide and this statement. This is not a third-party audit, and it is not a claim that every page fully conforms.</li></ul>"
        ],
        [
          "Feedback",
          "<p>If you hit a barrier, tell us and we will help with the task. Phone: <a href=\"tel:+13022039882\">+1 (302) 203-9882</a> · Email: <a href=\"mailto:info@hotelluxurysupply.com\">info@hotelluxurysupply.com</a> · <a href=\"" + U("#/contact") + "\">Talk to a project lead</a>. We aim to answer accessibility feedback within two business days.</p>"
        ],
        [
          "How we check",
          "<p>We review the site ourselves: automated checks, keyboard passes on the main paths, contrast checks against the brand palette, and the notes people send us.</p>"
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

  function legalHTML(key) {
    var pg = LEGAL[key];
    var body = pg.sections.map(function (s) { return "<h2>" + s[0] + "</h2>" + s[1]; }).join("");
    return (
      crumbs(PAGES[key].crumb) +
      hero("HL Supply / Legal", pg.h1, pg.lede) +
      '<div class="page-body page-body--legal">' +
      '<p class="page-note">' + (key === "accessibility" ? "Last reviewed December 5, 2026" : LEGAL_EFFECTIVE) + "</p>" +
      (pg.intro || "") +
      body +
      "</div>"
    );
  }

  /* ================= registry ================= */

  var PAGES = {
    about: {
      path: "/about/",
      title: "About the Design Studio | Hotel Luxury Supply",
      description: "Hotel Luxury Supply designs custom products for luxury hotels, resorts, private clubs, and spas: totes, headwear, bottles, slippers, and leather goods.",
      keywords: ["bespoke hospitality products", "luxury hotel merchandise supplier", "hotel product design studio"],
      schemaType: "AboutPage",
      crumb: "About",
      render: aboutHTML
    },
    process: {
      path: "/process/",
      title: "How It Works: Begin to Deliver | Hotel Luxury Supply",
      description: "How Hotel Luxury Supply makes custom hotel products: brief, mockup and proof, then 20 to 30 days, or about 60 days for woven totes.",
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
    catalog: {
      path: "/catalog/",
      title: "Custom Hotel Supplies Catalog (PDF) | Hotel Luxury Supply",
      description: "Download the Hotel Luxury Supply catalog (PDF): every piece in the collection, with photographs, materials, minimum orders, and quantity prices.",
      keywords: ["custom hotel supplies catalog", "hotel amenities catalog pdf", "hotel supplies price list"],
      schemaType: "WebPage",
      crumb: "Catalog",
      render: catalogHTML,
      bind: bindCatalog
    },
    "catalog-accessible": {
      path: "/catalog/accessible/",
      title: "Accessible HTML Catalog | Hotel Luxury Supply",
      description: "The Hotel Luxury Supply catalog in HTML: specifications, minimum orders and quantity prices for every piece, without the print PDF.",
      schemaType: "WebPage",
      crumb: "Accessible catalog",
      noindex: true,
      render: catalogAccessibleHTML
    },
    privacy: {
      path: "/privacy/",
      title: "Privacy Policy | Hotel Luxury Supply",
      description: "How HL Supply LLC collects, uses, and protects personal information when you request quotes, mockups, and custom hotel supplies on hotelluxurysupply.com.",
      schemaType: "WebPage",
      crumb: "Privacy Policy",
      noindex: true,
      render: function () { return legalHTML("privacy"); }
    },
    terms: {
      path: "/terms/",
      title: "Terms of Service | Hotel Luxury Supply",
      description: "Terms for custom hotel supply orders from HL Supply LLC: approvals, deposits, cancellations, quality claims, color standards, shipping, and governing law.",
      schemaType: "WebPage",
      crumb: "Terms of Service",
      noindex: true,
      render: function () { return legalHTML("terms"); }
    },
    "cookie-policy": {
      path: "/cookie-policy/",
      title: "Cookie Policy | Hotel Luxury Supply",
      description: "How hotelluxurysupply.com uses cookies and browser storage, the choices and controls available to you, and how we honor Global Privacy Control signals.",
      schemaType: "WebPage",
      crumb: "Cookie Policy",
      noindex: true,
      render: function () { return legalHTML("cookie-policy"); }
    },
    disclaimers: {
      path: "/disclaimers/",
      title: "Legal Disclaimers | Hotel Luxury Supply",
      description: "Legal disclaimers for HL Supply LLC: pricing and shipping, color and placement variance, timelines, product classification, and liability.",
      schemaType: "WebPage",
      crumb: "Disclaimers",
      noindex: true,
      render: function () { return legalHTML("disclaimers"); }
    },
    accessibility: {
      path: "/accessibility/",
      title: "Accessibility Statement | Hotel Luxury Supply",
      description: "HL Supply LLC's commitment to digital accessibility on hotelluxurysupply.com: WCAG 2.1 AA goals, measures taken, known limitations, and how to reach us.",
      schemaType: "WebPage",
      crumb: "Accessibility",
      noindex: true,
      render: function () { return legalHTML("accessibility"); }
    },
    "refund-return-policy": {
      path: "/refund-return-policy/",
      title: "Refund & Return Policy | Hotel Luxury Supply",
      description: "Deposits, cancellations, and quality claims on custom hotel supplies: approval before deposit, reporting windows, defects, and remedies.",
      schemaType: "WebPage",
      crumb: "Refund & Return Policy",
      noindex: true,
      render: function () { return legalHTML("refund-return-policy"); }
    }
  };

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
    var journal = window.HL_JOURNAL && window.HL_JOURNAL.JOURNAL;
    var isJournal = seg[0] === "journal";
    var isGlossary = seg[0] === "glossary";
    var label = isJournal ? (journal ? journal.name : "Journal") : isGlossary ? "Glossary" : (seg[0] === "for" ? "Programs" : seg[0] === "work" ? "Work" : "Guides");
    var heading = isJournal ? (journal ? journal.name : "Journal") : isGlossary ? "Hospitality customization glossary" : (seg[0] === "for" ? "Custom goods by property and event" : "Buying guides");
    var lede = isJournal
      ? ((journal ? journal.subtitle + ". " : "") + "Open the published site to read the notes, or continue to the catalog.")
      : "This content is generated for the published site. Open the preview deployment to read it, or continue to the catalog.";
    mount.innerHTML =
      crumbs(label) +
      hero("Hotel Luxury Supply / " + label, heading, lede) +
      '<div class="btn-row"><a class="btn btn--solid" href="' + U("#/products") + '">Explore Products</a><a class="btn" href="' + U("#/contact") + '">Talk to a project lead</a></div>';
    mount.setAttribute("data-page", seg.join("/"));
  }

  PAGES.__render = render;
  PAGES.__renderContent = renderContent;
  PAGES.__steps = STEPS; // the catalog PDF prints the same four steps (scripts/catalog-pdf.js)
  PAGES.__list = function () {
    return Object.keys(PAGES).filter(function (k) { return k.indexOf("__") !== 0; });
  };
  return PAGES;
})();
