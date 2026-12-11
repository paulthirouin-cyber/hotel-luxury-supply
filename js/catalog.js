// Hotel Luxury Supply — Phase 6
// Catalog renderer for products.html, category.html, and product.html.
// Reads window.HL_CATEGORIES + window.HL_PRODUCTS, uses window.HLPricing
// and window.HLQuote. Exposed as window.HLCatalog so a preview shell or
// future router can drive it directly.

(function () {
  "use strict";

  var CATS = (window.HL_CATEGORIES || []).filter(function (c) { return !c.comingSoon; });
  var PRODS = (window.HL_PRODUCTS || []).filter(function (p) { return CATS.some(function (c) { return c.slug === p.category; }); });
  var COLS = window.HL_COLLECTIONS || [];
  var COLS = window.HL_COLLECTIONS || [];
  var P = window.HLPricing;
  var Q = window.HLQuote;
  var R = window.HLRoutes;
  var STATIC = !!(R && R.isStatic);

  // link helper — emits hash routes (SPA) or clean URLs (static build)
  function U(route) { return R ? R.href(route) : "products.html" + route; }
  function HOME() { return R ? R.home() : "index.html"; }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function catBySlug(slug) {
    return CATS.filter(function (c) { return c.slug === slug; })[0] || null;
  }

  function prodBySlug(slug) {
    return PRODS.filter(function (p) { return p.slug === slug; })[0] || null;
  }

  // Visible line under the product-name H1. Copy lives in data/product-subheadings.json
  // (window.HL_PRODUCT_SUBHEADINGS), set by the build and the test harness, so this
  // file does not edit product records. Not a heading: the name stays the only H1.
  function productSubheading(slug) {
    var data = window.HL_PRODUCT_SUBHEADINGS;
    var entry = data && data.products && data.products[slug];
    var line = entry && entry.subheading;
    return line ? String(line) : "";
  }

  function prodsInCat(slug) {
    return PRODS.filter(function (p) { return p.category === slug; });
  }

  function colBySlug(slug) {
    return COLS.filter(function (c) { return c.slug === slug; })[0] || null;
  }

  // collections that curate at least one piece from a category
  function colsForCat(slug) {
    return COLS.filter(function (c) {
      return c.products.some(function (s) { var p = prodBySlug(s); return p && p.category === slug; });
    });
  }

  function colLinksHTML(cols) {
    return cols.map(function (c) {
      return '<a href="' + U("#/collections/" + c.slug) + '">' + esc(c.name) + "</a>";
    }).join(", ");
  }

  function colBySlug(slug) {
    return COLS.filter(function (c) { return c.slug === slug; })[0] || null;
  }

  // collections that curate at least one piece from a category
  function colsForCat(slug) {
    return COLS.filter(function (c) {
      return c.products.some(function (s) { var p = prodBySlug(s); return p && p.category === slug; });
    });
  }

  function colLinksHTML(cols) {
    return cols.map(function (c) {
      return '<a href="' + U("#/collections/" + c.slug) + '">' + esc(c.name) + "</a>";
    }).join(", ");
  }

  /* ---------------- toast ---------------- */

  var toastTimer = null;

  function toast(msg, withQuoteActions) {
    var el = document.getElementById("hlToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "hlToast";
      el.className = "hl-toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    if (withQuoteActions) {
      var actions = document.createElement("div");
      actions.className = "hl-toast__actions";
      var view = document.createElement("button");
      view.type = "button";
      view.textContent = "View Quote";
      view.addEventListener("click", function () {
        el.classList.remove("is-visible");
        navigate("#/quote");
      });
      var cont = document.createElement("button");
      cont.type = "button";
      cont.textContent = "Continue Browsing";
      cont.addEventListener("click", function () {
        el.classList.remove("is-visible");
      });
      actions.appendChild(view);
      actions.appendChild(cont);
      el.appendChild(actions);
    }
    el.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      el.classList.remove("is-visible");
    }, withQuoteActions ? 6500 : 3400);
  }

  /* ---------------- quote count chip ---------------- */

  function refreshCount() {
    var chip = document.getElementById("quoteCount");
    if (!chip || !Q) return;
    var n = Q.count();
    chip.textContent = n;
    chip.hidden = n === 0;
  }

  /* ---------------- shared fragments ---------------- */

  function phHTML(tint, label, extraClass, img, cover, flat) {
    if (img) {
      return (
        '<div class="ph ' + (extraClass || "") + (cover ? " ph--cover" : flat ? " ph--flat" : " ph--photo") + '">' +
        (cover || flat ? "" : '  <div class="ph__art ' + tint + '"></div>') +
        '  <img class="ph__img" src="' + img + '" alt="' + esc(label) + '" loading="lazy" decoding="async" />' +
        "</div>"
      );
    }
    return (
      '<div class="ph ' + (extraClass || "") + '">' +
      '  <div class="ph__art ' + tint + '"><span class="ph__line"></span></div>' +
      '  <span class="ph__cap"></span>' +
      "</div>"
    );
  }

  function tiersHTML(product, activeIndex) {
    var rows = product.tiers
      .map(function (t, i) {
        var active = i === activeIndex;
        return (
          '<button type="button" class="pt-tier' + (active ? " is-active" : "") + '"' +
          ' data-tier-qty="' + t.qty + '" data-tier-for="' + product.slug + '"' +
          ' aria-pressed="' + (active ? "true" : "false") + '"' +
          ' title="Set quantity to ' + P.formatQty(t.qty) + " " + product.unitLabel + '">' +
          '  <span class="pt-tier__qty">' + P.ladderQtyLabel(product, t) + "</span>" +
          '  <span class="pt-tier__price">' + tierPriceText(product, t.price) + "</span>" +
          (active ? '<span class="pt-tier__mark">Active tier</span>' : "") +
          "</button>"
        );
      })
      .join("");
    var n = product.tiers.length;
    var cols = n <= 5 ? n : (n % 3 === 0 ? 3 : 4);
    var note = P.aboveMaxNote(product);
    return (
      '<div class="pt" data-tiers="' + product.slug + '">' +
      '  <span class="pt__label">Quantity Pricing</span>' +
      '  <div class="pt__rows pt__rows--' + cols + '" role="group" aria-label="Quantity pricing tiers">' + rows + "</div>" +
      '  <p class="pt__logo">' + esc(P.logoIncludedSentence(product)) + "</p>" +
      (note ? '<p class="pt__above">' + esc(note) + "</p>" : "") +
      "</div>"
    );
  }

  function summaryHTML(product, res, qty, detail) {
    if (res.belowMOQ) {
      return (
        '<p class="pcard__moqwarn">Minimum order for this item is ' +
        P.formatQty(res.moq) + " " + esc(product.unitLabel) + ".</p>"
      );
    }
    if (!res.tier && product.tiers && product.tiers.length) {
      return (
        '<p class="pcard__moqwarn">Unit price for this quantity is confirmed with the quote. Published pricing starts at ' +
        P.formatQty(product.tiers[0].qty) + " " + esc(product.unitLabel) + ".</p>"
      );
    }
    var totalText = typeof res.total === "number" ? P.formatTotal(res.total) : "Request a quote";
    return (
      '<p class="pcard__total"><span>Estimated total</span><strong>' +
      totalText +
      "</strong></p>"
    );
  }

  // First tier is the "From" line. A later tier adds the smaller "As low as" line.
  // No ladder (or a null first price) stays the generic quote fallback.
  // The MOQ row above is unchanged; this block does not repeat it.
  function cardPriceHTML(product) {
    var tiers = product.tiers || [];
    var first = tiers[0];
    if (!first || typeof first.price !== "number") {
      return '<p class="pcard__pricing-note">Request a quote</p>';
    }
    var unit = esc(product.unitLabel || "units");
    var html =
      '<p class="pcard__pricing-note">' +
      '<span class="pcard__from">From ' + P.formatUnit(first.price) + " at " + P.formatQty(first.qty) + " " + unit + "</span>";
    var last = tiers[tiers.length - 1];
    if (tiers.length > 1 && last && typeof last.price === "number") {
      html += '<span class="pcard__low">As low as ' + P.formatUnit(last.price) + " at " + P.ladderQtyLabel(product, last) + "</span>";
      var note = P.aboveMaxNote(product);
      if (note) html += '<span class="pcard__above">' + esc(note) + "</span>";
    }
    return html + "</p>";
  }

  function cardHTML(product) {
    var moq = product.moq;
    var cat = catBySlug(product.category);
    return (
      '<article class="pcard" data-product="' + product.slug + '">' +
      '  <a class="pcard__media-link" href="' + U("#/products/" + product.category + "/" + product.slug) + '" aria-label="View details for ' + esc(product.name) + '">' +
      phHTML(product.tint, product.imageLabel, "pcard__media", product.image, false, product.flat) +
      "  </a>" +
      '  <div class="pcard__body">' +
      '    <span class="pcard__cat">' + esc(cat ? cat.name : product.category) + " \u2014 " + esc(product.type || "") + "</span>" +
      "    <h3>" + esc(product.name) + "</h3>" +
      '    <p class="pcard__desc">' + esc(product.description) + "</p>" +
      '    <dl class="pcard__meta">' +
      "      <div><dt>MOQ</dt><dd>" + P.formatQty(moq) + " " + esc(product.unitLabel) + "</dd></div>" +
      "      <div><dt>Customization</dt><dd>" + esc(product.customization.join(", ")) + "</dd></div>" +
      "    </dl>" +
      cardPriceHTML(product) +
      '    <div class="pcard__ctas pcard__ctas--single">' +
      '      <a class="tlink" href="' + U("#/products/" + product.category + "/" + product.slug) + '">View Details</a>' +
      "    </div>" +
      "  </div>" +
      "</article>"
    );
  }

  // Bag buying guides (content/guides). Titles are the guides' own titles, used as anchor text.
  // The block on /products/bags/ lists all three. Each bag product page links the one
  // that matches the decision that piece poses. The map lives here, not on the product
  // records, so the product array order and the JSON-LD builders stay untouched.
  var BAG_GUIDES = {
    "custom-hotel-tote-bags": "Custom Hotel Tote Bags: The Complete Buyer's Guide",
    "hotel-tote-styles-compared": "Resort Tote Styles Compared: Solid, Striped, Structured, Mini, and Drawstring",
    "canvas-vs-woven-leather-tote": "Canvas vs Woven Vegan Leather Totes"
  };
  var BAG_GUIDE_ORDER = ["custom-hotel-tote-bags", "hotel-tote-styles-compared", "canvas-vs-woven-leather-tote"];
  // Signature is the plain solid canvas tote, so it points at the buyer's guide.
  // Atelier is the hand-woven vegan leather piece (material field); the sentence does not rename it or restate that material. It points at the canvas comparison.
  // Sovereign is canvas with genuine leather straps, the third material in that same comparison.
  // Nautical, Pavilion, Envoy, Petite, and Nomad differ by silhouette, so they point at the styles comparison.
  var BAG_PRODUCT_GUIDE = {
    "signature-tote": { slug: "custom-hotel-tote-bags", before: "Materials, minimums, and timelines for this solid canvas tote are in " },
    "atelier-woven-tote": { slug: "canvas-vs-woven-leather-tote", before: "How this tote compares with the canvas styles is in " },
    "sovereign-leather-strap-tote": { slug: "canvas-vs-woven-leather-tote", before: "How canvas with genuine leather straps compares with the other tote materials is in " },
    "nautical-striped-tote": { slug: "hotel-tote-styles-compared", before: "Where this shape sits among the eight tote silhouettes is in " },
    "pavilion-squared-tote": { slug: "hotel-tote-styles-compared", before: "Where this shape sits among the eight tote silhouettes is in " },
    "envoy-accent-tote": { slug: "hotel-tote-styles-compared", before: "Where this shape sits among the eight tote silhouettes is in " },
    "petite-mini-tote": { slug: "hotel-tote-styles-compared", before: "Where this shape sits among the eight tote silhouettes is in " },
    "nomad-drawstring-tote": { slug: "hotel-tote-styles-compared", before: "Where this shape sits among the eight tote silhouettes is in " }
  };

  function bagGuidesHTML() {
    return (
      '<section class="guide-link bag-guides" id="bagGuides" aria-labelledby="bagGuidesTitle">' +
      '<h2 id="bagGuidesTitle">Bag buying guides</h2>' +
      "<ul>" +
      BAG_GUIDE_ORDER.map(function (slug) {
        return '<li><a href="' + U("#/guides/" + slug) + '">' + esc(BAG_GUIDES[slug]) + "</a></li>";
      }).join("") +
      "</ul></section>"
    );
  }

  function clearBagGuides() {
    var old = document.getElementById("bagGuides");
    if (old) old.remove();
  }

  function productGuideHTML(product, cat) {
    var mapped = BAG_PRODUCT_GUIDE[product.slug];
    if (product.category === "bags" && mapped && BAG_GUIDES[mapped.slug]) {
      var title = BAG_GUIDES[mapped.slug];
      // A title that already ends in punctuation does not get a second stop.
      var stop = /[.?!]$/.test(title) ? "" : ".";
      return '    <p class="pd__guide">' + esc(mapped.before) + '<a href="' + U("#/guides/" + mapped.slug) + '">' + esc(title) + "</a>" + stop + "</p>";
    }
    if (cat && cat.guide) {
      return '    <p class="pd__guide">Planning a program? Read <a href="' + U("#/guides/" + cat.guide) + '">' + esc(cat.guideTitle || "the buying guide") + "</a>.</p>";
    }
    return "";
  }

  // Guide + glossary pointer (internal-link mesh: category → guide → glossary)
  function guideLinkHTML(cat) {
    if (!cat || !cat.guide) return "";
    return (
      '<aside class="guide-link">' +
      '  <span class="eyebrow">Buying guide</span>' +
      '  <p><a href="' + U("#/guides/" + cat.guide) + '">' + esc(cat.guideTitle || "Read the buying guide") + "</a></p>" +
      '  <small>Materials, minimums, logo methods, and timelines, plus the <a href="' + U("#/glossary") + '">customization glossary</a>.</small>' +
      (colsForCat(cat.slug).length
        ? '  <small class="guide-link__collections">Curated in: ' + colLinksHTML(colsForCat(cat.slug)) + ".</small>"
        : "") +
      '  <small class="guide-link__collections"><a href="' + U("#/specs") + '">Spec sheets</a></small>' +
      "</aside>"
    );
  }

  // A hook sentence may carry one [label](#/path) link. Copy with no link is unchanged.
  function hookCopyHTML(copy) {
    var text = String(copy || "");
    var re = /\[([^\]]+)\]\(([^)\s]+)\)/g;
    var out = "";
    var last = 0;
    var match;
    while ((match = re.exec(text))) {
      out += esc(text.slice(last, match.index));
      out += '<a href="' + esc(U(match[2])) + '">' + esc(match[1]) + "</a>";
      last = match.index + match[0].length;
    }
    return out + esc(text.slice(last));
  }

  // The answer string stays plain text so FAQPage schema matches textContent.
  // Optional f.links wrap an exact phrase in that string with an anchor.
  function faqAnswerHTML(f) {
    var html = esc(f.a);
    (f.links || []).forEach(function (link) {
      if (!link || !link.text || !link.href) return;
      var needle = esc(link.text);
      html = html.replace(needle, '<a href="' + esc(U(link.href)) + '">' + needle + "</a>");
    });
    return html;
  }

  // FAQ block (real buyer questions; the build emits matching FAQPage schema)
  function expandTierGap(text) {
    return String(text || "").replace(/\{\{tier-gap:([a-z0-9-]+)\}\}/g, function (_, slug) {
      var product = prodBySlug(slug);
      return product && P.tierGapSentence ? P.tierGapSentence(product) : "";
    });
  }

  function faqHTML(faqs, heading) {
    if (!faqs || !faqs.length) return "";
    return (
      '<section class="faq" aria-labelledby="faqTitle">' +
      '  <div class="section-head"><span class="eyebrow">Questions</span><h2 id="faqTitle">' + esc(heading || "Frequently asked questions") + "</h2></div>" +
      '  <div class="faq__list">' +
      faqs.map(function (f) {
        return '<details class="faq__item"><summary class="faq__q">' + esc(f.q) + '</summary><p class="faq__a">' + faqAnswerHTML({ q: f.q, a: expandTierGap(f.a), links: f.links }) + "</p></details>";
      }).join("") +
      "  </div>" +
      "</section>"
    );
  }

  function categoryCardHTML(cat) {
    return (
      '<a class="ccard" href="' + U("#/products/" + cat.slug) + '">' +
      phHTML(cat.tint, "", "ccard__media", cat.landingImage === "wide" ? cat.image : (cat.imageSquare || cat.image), true) + // decorative: the card heading is the link name. 4:2.9 box: square crop by default (keeps the cap centred); a category can opt into the landscape hero when its subject fills the square top to bottom
      '  <div class="ccard__body">' +
      "    <h3>" + esc(cat.name) + "</h3>" +
      "    <p>" + esc(cat.line) + "</p>" +
      '    <span class="tlink">See the pieces</span>' +
      "  </div>" +
      "</a>"
    );
  }

  /* ---------------- interactions (event delegation) ---------------- */

  function scopeFor(el) {
    return (el && el.closest && el.closest("[data-product], #productDetail")) || document;
  }

  function updateProductUI(slug, scope) {
    var product = prodBySlug(slug);
    if (!product) return;
    scope = scope || document;
    var input = scope.querySelector('[data-qty-for="' + slug + '"]');
    var preview = input ? P.readQty(product, input.value, {}) : { value: 0, above: false };
    var qty = preview.value == null ? 0 : (preview.above ? P.maxQty() : preview.value);
    var res = P.resolve(product, qty);

    // tiers
    var tiers = scope.querySelectorAll('[data-tier-for="' + slug + '"]');
    tiers.forEach(function (el, i) {
      var active = i === res.tierIndex;
      el.classList.toggle("is-active", active);
      el.setAttribute("aria-pressed", active ? "true" : "false");
      var mark = el.querySelector(".pt-tier__mark");
      if (active && !mark) {
        mark = document.createElement("span");
        mark.className = "pt-tier__mark";
        mark.textContent = "Active tier";
        el.appendChild(mark);
      } else if (!active && mark) {
        mark.remove();
      }
    });

    // summary
    var summary = scope.querySelector('[data-summary="' + slug + '"]');
    if (summary) summary.innerHTML = summaryHTML(product, res, qty, summary.hasAttribute("data-detail"));
    if (input) syncQtyStep(input, product);
  }

  function tierPriceText(product, price) {
    return P.formatPer(product, price);
  }

  function isProductQty(t) {
    return !!(t && t.hasAttribute && t.hasAttribute("data-qty-for"));
  }

  function syncQtyStep(input, product) {
    if (!input || !product) return;
    var stepper = input.closest ? input.closest(".qty-stepper") : null;
    if (!stepper) return;
    var dec = stepper.querySelector('[data-qty-step="-1"]');
    var inc = stepper.querySelector('[data-qty-step="1"]');
    var min = P.moq(product);
    var max = P.maxQty();
    var raw = String(input.value).trim();
    var qty = Math.floor(Number(raw));
    var parsed = raw !== "" && isFinite(qty);
    if (dec) dec.disabled = min > 0 ? (!parsed || qty <= min) : (parsed && qty <= 0);
    if (inc) inc.disabled = parsed && qty >= max;
  }

  function setClampNote(scope, slug, result, product) {
    var note = scope.querySelector('[data-qty-note="' + slug + '"]');
    if (!note || !result) return;
    if (result.below || result.reason === "min") {
      note.textContent = P.minimumNote(product);
      note.hidden = false;
      return;
    }
    if (result.above || result.reason === "max") {
      note.textContent = P.maximumNote(product);
      note.hidden = false;
      return;
    }
    var min = product ? P.moq(product) : 0;
    // Leave the note up at the minimum so a blur right after a clamp
    // doesn't hide the explanation. A higher in-range quantity clears it.
    if (result.value != null && (!(min > 0) || result.value > min)) {
      note.textContent = "";
      note.hidden = true;
    }
  }

  function commitQtyField(input, opts) {
    var slug = input.getAttribute("data-qty-for");
    var product = prodBySlug(slug);
    if (!product) return;
    opts = opts || {};
    var result = P.readQty(product, input.value, opts.live ? {} : opts);
    var scope = scopeFor(input);
    // Typing must not rewrite the field. Clamp only when the value is committed.
    if (!opts.live && result.value != null) input.value = String(result.value);
    setClampNote(scope, slug, result, product);
    if (result.value != null || opts.live) updateProductUI(slug, scope);
    else syncQtyStep(input, product);
  }

  function bindGlobalHandlers() {
    if (bindGlobalHandlers.done) return;
    bindGlobalHandlers.done = true;

    document.addEventListener("input", function (e) {
      if (isProductQty(e.target)) commitQtyField(e.target, { live: true });
    });

    document.addEventListener("paste", function (e) {
      if (!isProductQty(e.target)) return;
      var text = "";
      try { text = e.clipboardData ? e.clipboardData.getData("text") : ""; } catch (err) { text = ""; }
      if (!text) return;
      e.preventDefault();
      e.target.value = text;
      commitQtyField(e.target, { commit: true });
    });

    document.addEventListener("focusout", function (e) {
      if (isProductQty(e.target)) commitQtyField(e.target, { commit: true });
    });

    document.addEventListener("change", function (e) {
      if (isProductQty(e.target)) commitQtyField(e.target, { commit: true });
    });

    document.addEventListener("keydown", function (e) {
      if (!isProductQty(e.target)) return;
      if (e.key === "Enter") {
        e.preventDefault();
        commitQtyField(e.target, { commit: true });
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        commitQtyField(e.target, { delta: e.key === "ArrowDown" ? -1 : 1 });
      }
    });

    document.addEventListener("click", function (e) {
      var stepBtn = e.target.closest ? e.target.closest("[data-qty-step]") : null;
      if (stepBtn) {
        var stepper = stepBtn.closest(".qty-stepper");
        var stepInput = stepper && stepper.querySelector("[data-qty-for]");
        if (stepInput) {
          if (stepBtn.disabled) return;
          commitQtyField(stepInput, { delta: Number(stepBtn.getAttribute("data-qty-step")) });
          return;
        }
      }

      var tierBtn = e.target.closest ? e.target.closest("[data-tier-qty]") : null;
      if (tierBtn) {
        var slug = tierBtn.getAttribute("data-tier-for");
        var tierScope = scopeFor(tierBtn);
        var input = tierScope.querySelector('[data-qty-for="' + slug + '"]');
        if (input) {
          input.value = tierBtn.getAttribute("data-tier-qty");
          var tierNote = tierScope.querySelector('[data-qty-note="' + slug + '"]');
          if (tierNote) { tierNote.textContent = ""; tierNote.hidden = true; }
          updateProductUI(slug, tierScope);
        }
        return;
      }

      var addBtn = e.target.closest ? e.target.closest("[data-add]") : null;
      if (addBtn) {
        var pslug = addBtn.getAttribute("data-add");
        var product = prodBySlug(pslug);
        var qinput = scopeFor(addBtn).querySelector('[data-qty-for="' + pslug + '"]');
        if (qinput) commitQtyField(qinput, { commit: true });
        var qty = qinput ? Math.floor(Number(qinput.value) || 0) : 0;
        var res = P.resolve(product, qty);
        if (res.belowMOQ) {
          toast("Minimum order for this item is " + P.formatQty(res.moq) + " " + product.unitLabel + ".");
          return;
        }
        var noteEl = scopeFor(addBtn).querySelector('textarea[id^="notes-"]');
        Q.add(pslug, qty, noteEl ? noteEl.value : "");
        if (window.HLLeads && window.HLLeads.track) window.HLLeads.track("Add to Quote", { product: pslug, quantity: qty });
        refreshCount();
        toast("Added to quote selections.", true);
        return;
      }

      var noteBtn = e.target.closest ? e.target.closest(".js-quote-note") : null;
      if (noteBtn) {
        e.preventDefault();
        navigate("#/quote");
        return;
      }

      var mockBtn = e.target.closest ? e.target.closest(".js-mockup-note") : null;
      if (mockBtn) {
        e.preventDefault();
        toast("Mockup request noted. Your project lead will confirm details at quote review.");
        return;
      }

      // ---- self-contained catalog navigation ----
      // Handle any link that targets a catalog route, without depending on
      // location.hash being writable (sandboxed iframes may reject it).
      if (e.defaultPrevented) return; // an outer shell already handled it
      if (STATIC) return; // static site: every link is a real page load
      var nav = e.target.closest ? e.target.closest("a[href]") : null;
      if (!nav) return;
      var href = nav.getAttribute("href") || "";
      var hi = href.indexOf("#/");
      if (hi === -1) return;
      var routeStr = href.slice(hi);
      var first = routeStr.slice(2).split(/[\/?#]/)[0];
      if (routeStr.indexOf("#/products") !== 0 && routeStr.indexOf("#/quote") !== 0 &&
          routeStr.indexOf("#/bespoke") !== 0 && first !== "guides" && first !== "glossary" && first !== "for" && first !== "for" && first !== "journal" &&
          !(window.HL_PAGES && window.HL_PAGES[first])) return;
      if (!document.querySelector("[data-catalog]")) return;
      e.preventDefault();
      navigate(routeStr);
    });
  }

  /* ---------------- page renderers ---------------- */

  function seoPage(path) {
    var map = window.HL_SEO_COPY && window.HL_SEO_COPY.pages;
    return (map && map[path]) || null;
  }

  function seoInCopy(path) {
    var page = seoPage(path);
    if (!page || !page.inCopy || !window.HL_SEO_COPY) return "";
    return window.HL_SEO_COPY.expand(page.inCopy);
  }

  function renderLanding() {
    var grid = document.getElementById("catalogCategories");
    if (grid) grid.innerHTML = CATS.map(categoryCardHTML).join("");
    var heading = document.getElementById("catTitle");
    if (heading && window.HL_SEO_COPY) {
      var n = grid ? grid.querySelectorAll(".ccard").length : CATS.length;
      heading.textContent = window.HL_SEO_COPY.categoryCountHeading(n);
    }
    var page = seoPage("/products/");
    var h1 = document.querySelector("#viewLanding h1");
    if (h1 && page && page.h1) h1.textContent = page.h1;
    var lede = document.getElementById("landingLede");
    if (lede && page && page.inCopy) {
      if (!lede.getAttribute("data-base")) lede.setAttribute("data-base", lede.textContent);
      lede.innerHTML = esc(lede.getAttribute("data-base")) + " " + seoInCopy("/products/");
    }
  }

  function notFoundHTML(kind) {
    return (
      '<div class="wrap pd nf">' +
      '<nav class="pd__crumbs" aria-label="Breadcrumb"><a href="' + U("#/products") + '">Products</a></nav>' +
      '<h1 class="nf__title">' + kind + " not found</h1>" +
      '<p class="nf__copy">The page you were looking for isn\u2019t in the collection. It may have moved.</p>' +
      '<div class="btn-row"><a class="btn btn--solid" href="' + U("#/products") + '">Back to Catalog</a></div>' +
      "</div>"
    );
  }

  function renderCategory(slug) {
    clearBagGuides();
    var cat = catBySlug(slug);
    if (!cat) {
      var heroM = document.getElementById("categoryHero");
      var gridM = document.getElementById("categoryGrid");
      var introM = document.getElementById("categoryIntro");
      if (introM) introM.textContent = "";
      var useM = document.getElementById("categoryUseCases");
      if (useM) useM.innerHTML = "";
      var headM = document.getElementById("categoryHeading");
      if (headM) headM.textContent = "";
      if (gridM) gridM.innerHTML = "";
      var ansM = document.getElementById("categoryAnswer");
      var faqM = document.getElementById("categoryFaq");
      var guideM = document.getElementById("categoryGuide");
      if (ansM) ansM.textContent = "";
      if (faqM) faqM.innerHTML = "";
      if (guideM) guideM.innerHTML = "";
      if (heroM) heroM.innerHTML = notFoundHTML("Category");
      document.title = "Category not found \u2014 Hotel Luxury Supply";
      return;
    }

    if (!STATIC) document.title = cat.metaTitle || (cat.name + " \u2014 Hotel Luxury Supply");

    var hero = document.getElementById("categoryHero");
    if (hero) {
      hero.innerHTML =
        '<div class="page-hero__media">' + phHTML(cat.tint, cat.imageLabel, "page-hero__ph", cat.image, true) + "</div>" +
        '<div class="page-hero__copy">' +
        '  <span class="eyebrow">The Collection</span>' +
        "  <h1>" + esc(cat.h1 || cat.name) + "</h1>" +
        (cat.tagline ? '<p class="page-hero__tagline">' + esc(cat.tagline) + "</p>" : "") +
        '  <p class="page-hero__intro">' + esc(cat.catalogSubtitle || cat.line) + "</p>" +
        '  <a class="btn btn--solid" href="#categoryGrid">See the ' + esc(cat.name) + "</a>" +
        "</div>";
    }

    var intro = document.getElementById("categoryIntro");
    if (intro) {
      intro.textContent = cat.catalogIntro || "";
      var introLinks = seoInCopy("/products/" + cat.slug + "/");
      if (introLinks) intro.insertAdjacentHTML("beforeend", " " + introLinks);
      // Quiet cross-link to the sister studio. Slippers only; same body paragraph, not a callout.
      if (cat.slug === "slippers") {
        intro.insertAdjacentHTML("beforeend", " For slipper-only programs, see our dedicated studio, <a href=\"https://customhotelslippers.com/\">Custom Hotel Slippers</a>.");
      }
    }
    var useCases = document.getElementById("categoryUseCases");
    if (useCases) {
      var copyApi = window.HLCatalogCopy;
      useCases.innerHTML = (cat.useCases && copyApi && copyApi.storyHTML) ? copyApi.storyHTML(cat.useCases) : "";
    }
    var heading = document.getElementById("categoryHeading");
    if (heading) heading.textContent = cat.collectionTitle || ("Custom " + cat.name.toLowerCase() + " for hotels, resorts, and clubs");
    var answer = document.getElementById("categoryAnswer");
    if (answer) answer.textContent = cat.directAnswer || "";
    var faq = document.getElementById("categoryFaq");
    if (faq) faq.innerHTML = faqHTML(cat.faqs, "Questions about custom " + cat.name.toLowerCase());
    var guideEl = document.getElementById("categoryGuide");
    if (guideEl) guideEl.innerHTML = guideLinkHTML(cat);

    var BESPOKE_CTA = {
      "bags": ["Need a custom size, handle, pocket, or material?", "Start from one of our bag styles or send us your desired canvas, straps, dimensions, logo placement, and quantity.", "Start Bespoke Bag Project"],
      "hats": ["Need a specific fabric, closure, brim, or color?", "Start from one of our hat styles or send us your desired fabric, closure, color, logo placement, and quantity.", "Start Bespoke Hat Project"],
      "bottles": ["Need a specific finish, size, handle, or color?", "Start from one of our bottle styles or send us your desired finish, capacity, etching, and quantity.", "Start Bespoke Bottle Project"],
      "flip-flops": ["Need custom design, strap design, outsole mold, or color?", "Start from one of our flip-flop styles or send us your design, strap direction, and quantity.", "Start Bespoke Flip-flop Project"],
      "leather-goods": ["Need a suite-specific size, leather color, debossing, or packaging detail?", "Start from one of our leather pieces or send us your dimensions, deboss design, and quantity.", "Start Bespoke Leather Project"],
      "slippers": ["Need a specific texture, color, fabric, or suite standard?", "Start from one of our slipper styles or send us your texture, embroidery, and quantity.", "Start Bespoke Slipper Project"],
      "accessories": ["Need a custom guest accessory or coordinated retail detail?", "Send us the guest moment, design direction, and quantity and we\u2019ll shape the right accessory.", "Start Bespoke Accessories Project"],
      "pets": ["Need a pet piece we don\u2019t make yet, or a program-specific finish?", "Start from one of the six pet pieces or send us the program moment, materials, logo treatment, and quantity.", "Start Bespoke Pet Project"]
    };

    var grid = document.getElementById("categoryGrid");
    if (grid) {
      var bc = BESPOKE_CTA[cat.slug];
      grid.innerHTML = prodsInCat(cat.slug).map(cardHTML).join("") +
        (bc
          ? '<div class="cat-bespoke" style="grid-column: 1 / -1;">' +
            "<div><h3>" + bc[0] + "</h3><p>" + bc[1] + "</p></div>" +
            '<a class="btn btn--solid" href="' + U("#/bespoke?category=" + cat.slug) + '">' + bc[2] + "</a>" +
            "</div>"
          : "");
    }
    // After the product grid, so a use-cases block elsewhere in this section does not share the spot.
    if (cat.slug === "bags") {
      var gridEl = document.getElementById("categoryGrid");
      if (gridEl) gridEl.insertAdjacentHTML("afterend", bagGuidesHTML());
    }

    // mark active nav crumb
    var crumb = document.getElementById("categoryCrumb");
    if (crumb) crumb.textContent = cat.name;
  }

  function relatedHTML(product) {
    var pool = prodsInCat(product.category).filter(function (p) { return p.slug !== product.slug; });
    // rotate so different products show different neighbours
    var idx = prodsInCat(product.category).indexOf(product);
    var picks = [];
    for (var i = 0; i < pool.length && picks.length < 3; i++) {
      picks.push(pool[(idx + i) % pool.length]);
    }
    if (!picks.length) return "";
    var cat = catBySlug(product.category);
    var cards = picks
      .map(function (p) {
        return (
          '<a class="rel-card" href="' + U("#/products/" + p.category + "/" + p.slug) + '">' +
          phHTML(p.tint, "", "rel-card__media", p.image, false, p.flat) +
          '  <div class="rel-card__body"><h3>' + esc(p.name) + '</h3><span class="tlink">View Details</span></div>' +
          "</a>"
        );
      })
      .join("");
    return (
      '<section class="pd__related" aria-label="Related products">' +
      '  <h2>More from ' + esc(cat ? cat.name : product.category) + "</h2>" +
      '  <div class="rel-grid">' + cards + "</div>" +
      "</section>"
    );
  }

  function productStoryHTML(product) {
    var api = window.HLCatalogCopy;
    if (!api || !api.ready) return "";
    var html = api.storyHTML(api.productCopy(product.slug));
    if (!html) return "";
    return '<section class="pd__story" aria-label="About this piece">' + html + "</section>";
  }

  function productFaqHTML(product) {
    var api = window.HLCatalogCopy;
    if (!api || !api.ready) return "";
    var faqs = api.faqsFor(product.slug);
    if (!faqs.length) return "";
    return '<div class="pd__faq">' + faqHTML(faqs, "Questions about " + product.name) + "</div>";
  }

  function renderProduct(slug) {
    var product = prodBySlug(slug);
    var mountNF = document.getElementById("productDetail");
    if (!product) {
      if (mountNF) mountNF.innerHTML = notFoundHTML("Product");
      document.title = "Product not found \u2014 Hotel Luxury Supply";
      return;
    }
    var cat = catBySlug(product.category);
    var moq = product.moq;
    var res = P.resolve(product, moq);
    var subheading = productSubheading(product.slug);

    if (!STATIC) document.title = product.metaTitle || (product.name + " \u2014 Hotel Luxury Supply");

    var mount = document.getElementById("productDetail");
    if (!mount) return;

    // Thumbnail strip (second photo + "more views" placeholders) is parked until additional
    // product views are photographed; product.gallery keeps the labels for that day.
    var specs = (product.specifications || [])
      .map(function (s) {
        return "<div><dt>" + esc(s.label) + "</dt><dd>" + esc(s.value) + "</dd></div>";
      })
      .join("");

    mount.innerHTML =
      '<nav class="pd__crumbs" aria-label="Breadcrumb">' +
      '  <a href="' + U("#/products") + '">Products</a><span aria-hidden="true">/</span>' +
      '  <a href="' + U("#/products/" + product.category) + '">' + esc(cat ? cat.name : "") + "</a>" +
      '<span aria-hidden="true">/</span><span aria-current="page">' + esc(product.name) + "</span>" +
      "</nav>" +
      '<div class="pd__grid">' +
      '  <div class="pd__media">' +
      phHTML(product.tint, product.imageLabel, "pd__ph", product.image, false, product.flat) +
      "  </div>" +
      '  <div class="pd__info">' +
      '    <span class="pcard__cat">' + esc(cat ? cat.name : "") + " \u2014 " + esc(product.type || "") + "</span>" +
      "    <h1>" + esc(product.h1 || product.name) + "</h1>" +
      (subheading ? '    <p class="pd__subhead">' + esc(subheading) + "</p>" : "") +
      '    <p class="pd__desc">' + esc(product.description) + (seoInCopy("/products/" + product.category + "/" + product.slug + "/") ? " " + seoInCopy("/products/" + product.category + "/" + product.slug + "/") : "") + "</p>" +
      '    <dl class="pcard__meta pd__meta">' +
      "      <div><dt>MOQ</dt><dd>" + P.formatQty(moq) + " " + esc(product.unitLabel) + "</dd></div>" +
      "      <div><dt>Customization</dt><dd>" + esc(product.customization.join(", ")) + "</dd></div>" +
      "    </dl>" +
      tiersHTML(product, res.tierIndex) +
      '    <p class="pd__pricenote">Final pricing is confirmed at quote review.</p>' +
      '    <div class="pcard__qtyrow">' +
      '      <label for="qty-' + product.slug + '">Quantity (' + esc(product.unitLabel) + ")</label>" +
      '      <span class="qty-stepper">' +
      '        <button type="button" class="qty-step" data-qty-step="-1" aria-label="Decrease quantity"' + (moq > 0 ? " disabled" : "") + ">&minus;</button>" +
      '        <input id="qty-' + product.slug + '" class="pcard__qty" type="number" inputmode="numeric"' +
      '          min="' + moq + '" max="' + P.maxQty() + '" step="1" value="' + moq + '" data-qty-for="' + product.slug + '" />' +
      '        <button type="button" class="qty-step" data-qty-step="1" aria-label="Increase quantity">+</button>' +
      "      </span>" +
      "    </div>" +
      '    <p class="qty-clamp" data-qty-note="' + product.slug + '" aria-live="polite" hidden></p>' +
      '    <div class="pcard__summary" data-summary="' + product.slug + '" data-detail="1">' + summaryHTML(product, res, moq, true) + "</div>" +
      '    <div class="pd__specs">' +
      '      <h2>Product Specifications</h2>' +
      '      <dl>' + specs + "</dl>" +
      '      <p class="page-note"><a href="' + U("#/specs/" + product.slug) + '">Spec sheet</a></p>' +
      "    </div>" +
      '    <div class="pd__notes">' +
      '      <label for="notes-' + product.slug + '">Product notes</label>' +
      '      <textarea id="notes-' + product.slug + '" rows="3" placeholder="Colors, packaging, event date, or anything the design studio should know."></textarea>' +
      "    </div>" +
      '    <div class="pd__ctas">' +
      '      <button type="button" class="btn btn--solid" data-add="' + product.slug + '">Add to Quote</button>' +
      '      <button type="button" class="btn" data-bespoke="' + product.slug + '">Make It Bespoke</button>' +
      '      <button type="button" class="btn" data-mockup="' + product.slug + '">Request Mockup</button>' +
      "    </div>" +
      '    <p class="pd__logonote">Logo upload happens at quote submission.</p>' +
      productGuideHTML(product, cat) +
      (cat && cat.slug === "bags"
        ? '    <p class="pd__guide">Published prices and tiers are in <a href="' + U("#/guides/custom-hotel-tote-bag-cost") + '">How Much Do Custom Hotel Tote Bags Cost?</a>.</p>'
        : "") +
      (product.slug === "verdant-eco-friendly-slipper"
        ? '    <p class="pd__guide">How to brief the linen upper and cork sole, without unverified environmental claims, is in <a href="' + U("#/guides/eco-friendly-hotel-slippers-amenity-program") + '">Natural-Fiber Hotel Slippers</a>.</p>'
        : "") +
      (product.collections && product.collections.length
        ? '    <p class="pd__collections">Featured in: ' + colLinksHTML(product.collections.map(colBySlug).filter(Boolean)) + ".</p>"
        : "") +
      '    <p class="pd__capture"><a href="' + U("#/pricing") + '">Price matrix</a></p>' +
      "  </div>" +
      "</div>" +
      productStoryHTML(product) +
      productFaqHTML(product) +
      relatedHTML(product);
  }

  /* ---------------- collections (cross-category curation) ---------------- */

  function crumbsHTML(items) {
    return '<nav class="pd__crumbs" aria-label="Breadcrumb">' +
      items.map(function (it, i) {
        return i < items.length - 1
          ? '<a href="' + it.href + '">' + esc(it.name) + '</a><span aria-hidden="true">/</span>'
          : '<span aria-current="page">' + esc(it.name) + "</span>";
      }).join("") +
      "</nav>";
  }

  function collectionCardHTML(col) {
    return (
      '<a class="gcard gcard--collection" href="' + U("#/collections/" + col.slug) + '">' +
      '<span class="eyebrow">Collection</span>' +
      "<h2>" + esc(col.title) + "</h2>" +
      "<p>" + esc(col.line) + "</p>" +
      '<span class="tlink">See the pieces</span></a>'
    );
  }

  function renderCollectionsIndex(mount) {
    if (!STATIC) document.title = "Collections \u2014 Hotel Luxury Supply";
    mount.setAttribute("data-page", "collections");
    mount.innerHTML =
      crumbsHTML([{ name: "Home", href: HOME() }, { name: "Collections" }]) +
      '<header class="page-intro"><span class="eyebrow">Hotel Luxury Supply / Collections</span><h1>Collections built around the way guests move through a property</h1>' +
      '<p class="page-intro__lede">Five curated sets drawn from across the catalog: poolside, beach club, spa suite, golf and club, and sports and wellness. Each lists the catalog pieces that belong to one guest moment, in one colorway, with a bespoke path for what the catalog does not yet hold.</p></header>' +
      '<div class="gcards gcards--index' + (COLS.length === 5 ? " gcards--five" : COLS.length === 6 ? " gcards--six" : "") + '">' + COLS.map(collectionCardHTML).join("") + "</div>" +
      '<section class="page-section page-section--tint"><h2>Browse by category instead</h2><p>Every piece in a collection lives in one of the eight product categories, where quantity tiers, specifications, and the buying guide sit beside it.</p>' +
      '<p><a class="tlink" href="' + U("#/products") + '">Open the catalog</a></p></section>';
  }

  function renderCollection(slug, mount) {
    var col = colBySlug(slug);
    if (!col) {
      mount.innerHTML = notFoundHTML("Collection");
      document.title = "Collection not found \u2014 Hotel Luxury Supply";
      return;
    }
    if (!STATIC) document.title = col.metaTitle || (col.title + " \u2014 Hotel Luxury Supply");
    var prods = col.products.map(prodBySlug).filter(Boolean);
    var cats = [];
    prods.forEach(function (p) { if (cats.indexOf(p.category) < 0) cats.push(p.category); });
    var others = COLS.filter(function (c) { return c.slug !== col.slug; });
    mount.setAttribute("data-page", "collection");
    mount.innerHTML =
      crumbsHTML([{ name: "Home", href: HOME() }, { name: "Collections", href: U("#/collections") }, { name: col.name }]) +
      '<header class="page-intro collection-intro"><span class="eyebrow">Collection</span>' +
      "<h1>" + esc(col.h1 || col.title) + "</h1>" +
      '<p class="page-intro__lede">' + esc(col.intro) + "</p></header>" +
      '<p class="category-answer">' + esc(col.directAnswer) + "</p>" +
      (col.bagsCaption ? "<p>" + esc(col.bagsCaption).replace("resort beach bags", '<a href="' + U("#/products/bags") + '">resort beach bags</a>') + "</p>" : "") +
      '<p class="collection-framing"><span class="eyebrow">Who it is for</span>' + esc(col.framing) + "</p>" +
      '<section class="guide-products collection-products" aria-labelledby="colProductsTitle">' +
      '<div class="section-head"><span class="eyebrow">The pieces</span><h2 id="colProductsTitle">' + prods.length + " catalog pieces, one colorway</h2></div>" +
      '<div class="pgrid">' + prods.map(cardHTML).join("") + "</div>" +
      "</section>" +
      '<div class="cat-bespoke collection-hook"><div><h3>' + esc(col.hook.title) + "</h3><p>" + hookCopyHTML(col.hook.copy) + "</p></div>" +
      '<a class="btn btn--solid" href="' + U("#/bespoke?collection=" + col.slug) + '">' + esc(col.hook.cta) + "</a></div>" +
      '<section class="page-section"><div class="section-head"><span class="eyebrow">Categories</span><h2>Where these pieces live</h2></div>' +
      "<p>" + cats.map(function (slug) { var c = catBySlug(slug); return '<a href="' + U("#/products/" + slug) + '">' + esc(c ? c.name : slug) + "</a>"; }).join(", ") +
      ". Each category page carries quantity tiers, specifications, and a buying guide.</p></section>" +
      '<p class="page-note">Other collections: ' + colLinksHTML(others) + ".</p>" +
      '<div class="btn-row"><a class="btn btn--solid" href="' + U("#/quote") + '">Build a Quote</a><a class="btn" href="' + U("#/collections") + '">All collections</a></div>';
  }

  /* ---------------- hash router ---------------- */
  // Routes (work on products.html and in single-file previews):
  //   #/products                      -> catalog landing
  //   #/products/:category            -> category page
  //   #/products/:category/:product   -> product detail

  function showView(name) {
    ["viewLanding", "viewCategory", "viewProduct", "viewQuote", "viewBespoke", "viewPage"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.hidden = id !== name;
    });
    // clear stale dynamic content so slugs never exist twice in the DOM
    if (name !== "viewCategory") {
      var g = document.getElementById("categoryGrid");
      if (g) g.innerHTML = "";
    }
    if (name !== "viewProduct") {
      var d = document.getElementById("productDetail");
      if (d) d.innerHTML = "";
    }
    if (name !== "viewPage") {
      var pm = document.getElementById("pageMount");
      if (pm) { pm.innerHTML = ""; pm.removeAttribute("data-page"); }
    }
  }

  function navigate(routeStr) {
    if (STATIC) {
      try { R.go(U(routeStr)); return; } catch (err) { /* fall through */ }
    }
    if (window.HL_ON_NAVIGATE) window.HL_ON_NAVIGATE(routeStr); // preview hook
    route(routeStr);
    try {
      if (window.location.hash !== routeStr) window.location.hash = routeStr;
    } catch (err) { /* hash immutable (srcdoc iframe) — routing already done */ }
  }

  function route(forcedHash) {
    if (!document.querySelector("[data-catalog]")) return;

    var hash = (typeof forcedHash === "string" ? forcedHash : (R ? R.current() : window.location.hash)) || "";
    if (hash && hash.indexOf("#/") !== 0) return; // plain #anchor — native scroll
    if (!hash) hash = "#/products";

    // split off ?query (e.g. #/bespoke?category=hats)
    var query = {};
    var qpos = hash.indexOf("?");
    if (qpos > -1) {
      hash.slice(qpos + 1).split("&").forEach(function (kv) {
        if (!kv) return;
        var p = kv.split("=");
        query[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || "");
      });
      hash = hash.slice(0, qpos);
    }

    var seg = hash.slice(2).split("/").filter(Boolean); // ["products", cat?, slug?]

    if (seg[0] === "bespoke") {
      showView("viewBespoke");
      if (!STATIC) document.title = (seoPage("/bespoke/") && seoPage("/bespoke/").title) || "Bespoke Design Studio \u2014 Hotel Luxury Supply";
      if (window.HLBespokePage) window.HLBespokePage.render(query);
      scrollTop();
      return;
    }

    if (window.HLCapture && window.HLCapture.owns(seg)) {
      showView("viewPage");
      var captureMount = document.getElementById("pageMount");
      window.HLCapture.render(seg, captureMount, prerendered("viewPage"));
      if (!STATIC) document.title = window.HLCapture.titleFor(seg);
      scrollTop();
      return;
    }

    if (seg[0] === "collections") {
      showView("viewPage");
      if (!prerendered("viewPage")) {
        var cm = document.getElementById("pageMount");
        if (cm) { if (seg.length >= 2) renderCollection(seg[1], cm); else renderCollectionsIndex(cm); }
      }
      scrollTop();
      return;
    }

    if (seg[0] === "collections") {
      showView("viewPage");
      if (!prerendered("viewPage")) {
        var cm = document.getElementById("pageMount");
        if (cm) { if (seg.length >= 2) renderCollection(seg[1], cm); else renderCollectionsIndex(cm); }
      }
      scrollTop();
      return;
    }

    if (seg[0] === "journal") {
      showView("viewPage");
      if (window.HL_PAGES) window.HL_PAGES.__renderContent(seg, document.getElementById("pageMount"));
      if (!STATIC && window.HL_JOURNAL) document.title = window.HL_JOURNAL.JOURNAL.title;
      scrollTop();
      return;
    }

    if (window.HL_PAGES && (seg[0] === "guides" || seg[0] === "glossary" || seg[0] === "for" || seg[0] === "work")) {
      showView("viewPage");
      window.HL_PAGES.__renderContent(seg, document.getElementById("pageMount"));
      scrollTop();
      return;
    }

    if (seg[0] === "catalog" && seg[1] === "accessible" && window.HL_PAGES && window.HL_PAGES["catalog-accessible"]) {
      showView("viewPage");
      if (!STATIC) document.title = window.HL_PAGES["catalog-accessible"].title;
      if (!prerendered("viewPage")) window.HL_PAGES.__render("catalog-accessible", document.getElementById("pageMount"));
      scrollTop();
      return;
    }

    if (window.HL_PAGES && window.HL_PAGES[seg[0]] && seg.length === 1) {
      showView("viewPage");
      if (!STATIC) document.title = window.HL_PAGES[seg[0]].title;
      window.HL_PAGES.__render(seg[0], document.getElementById("pageMount"));
      scrollTop();
      return;
    }

    if (seg[0] === "quote") {
      showView("viewQuote");
      if (!STATIC) document.title = "Quote Cart \u2014 Hotel Luxury Supply";
      if (window.HLQuotePage) window.HLQuotePage.render();
      scrollTop();
      return;
    }

    if (seg[0] !== "products") seg = ["products"];

    // Pre-rendered views (static build) already contain their markup:
    // hydrate interactivity only, never re-render what is in the source.
    if (seg.length >= 3) {
      showView("viewProduct");
      if (!prerendered("viewProduct")) renderProduct(seg[2]);
    } else if (seg.length >= 2) {
      showView("viewCategory");
      if (!prerendered("viewCategory")) renderCategory(seg[1]);
    } else {
      showView("viewLanding");
      if (!STATIC) document.title = (seoPage("/products/") && seoPage("/products/").title) || "The Collection \u2014 Hotel Luxury Supply";
      if (!prerendered("viewLanding")) renderLanding();
    }
    scrollTop();
  }

  function prerendered(viewId) {
    var v = document.getElementById(viewId);
    return !!(v && v.hasAttribute("data-prerendered"));
  }

  function scrollTop() {
    if (STATIC) return; // real page loads: let the browser honour anchors
    window.scrollTo(0, 0);
  }

  /* ---------------- init ---------------- */

  function init() {
    bindGlobalHandlers();
    refreshCount();

    if (document.querySelector("[data-catalog]")) {
      window.addEventListener("hashchange", function () { route(); });
      route();
    }
  }

  window.HLCatalog = {
    init: init,
    route: route,
    navigate: navigate,
    renderLanding: renderLanding,
    renderCategory: renderCategory,
    renderProduct: renderProduct,
    renderCollection: renderCollection,
    renderCollectionsIndex: renderCollectionsIndex,
    notFoundHTML: notFoundHTML,
    faqHTML: faqHTML,
    cardHTML: cardHTML,
    guideLinkHTML: guideLinkHTML,
    isStatic: STATIC,
    refreshCount: refreshCount,
    toast: toast
  };

  // Product-page loupe. CSS scales the photograph 2.2× inside its frame. The hero's srcset
  // stays sized to the column so the first paint stays small. On a fine pointer, the first
  // hover fetches the original file (the img src, which is the full master) and lays it over
  // the hero. Until that file arrives, the zoom uses the sized image already on screen.
  function loupeFinePointer() {
    return !!(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  }
  function armLoupe(ph) {
    if (!ph || ph.getAttribute("data-loupe") || !loupeFinePointer()) return;
    var img = ph.querySelector(".ph__img");
    if (!img) return;
    var full = img.getAttribute("src");
    if (!full || !img.getAttribute("srcset")) return;
    ph.setAttribute("data-loupe", "loading");
    var pre = new Image();
    pre.onload = function () {
      if (!ph.querySelector(".ph__loupe")) {
        var overlay = document.createElement("img");
        overlay.className = "ph__loupe";
        overlay.alt = "";
        overlay.setAttribute("aria-hidden", "true");
        overlay.style.transformOrigin = img.style.transformOrigin || "50% 50%";
        overlay.src = full;
        ph.appendChild(overlay);
        var show = function () { overlay.classList.add("is-ready"); };
        if (overlay.decode) overlay.decode().then(show, show);
        else show();
      }
    };
    pre.onerror = function () { ph.removeAttribute("data-loupe"); };
    pre.src = full;
  }
  document.addEventListener("mouseover", function (e) {
    var ph = e.target && e.target.closest ? e.target.closest(".pd__media .pd__ph") : null;
    if (ph) armLoupe(ph);
  });
  document.addEventListener("mousemove", function (e) {
    var ph = e.target && e.target.closest ? e.target.closest(".pd__media .pd__ph") : null;
    if (!ph) return;
    armLoupe(ph);
    var img = ph.querySelector(".ph__img");
    if (!img) return;
    var r = ph.getBoundingClientRect();
    var x = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100));
    var y = Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100));
    var origin = x.toFixed(1) + "% " + y.toFixed(1) + "%";
    img.style.transformOrigin = origin;
    var loupe = ph.querySelector(".ph__loupe");
    if (loupe) loupe.style.transformOrigin = origin;
  });
  document.addEventListener("mouseout", function (e) {
    var ph = e.target && e.target.closest ? e.target.closest(".pd__media .pd__ph") : null;
    if (!ph || (e.relatedTarget && ph.contains(e.relatedTarget))) return;
    var img = ph.querySelector(".ph__img");
    if (img) img.style.transformOrigin = "50% 50%";
    var loupe = ph.querySelector(".ph__loupe");
    if (loupe) loupe.style.transformOrigin = "50% 50%";
  });

  init();
})();
