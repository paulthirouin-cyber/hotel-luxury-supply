// Hotel Luxury Supply — Phase 7
// Quote Cart page (#/quote): Project Selections, Quote Summary,
// Project Details, gated Instant Quote PDF, Logo Upload, Submit to Concierge.

window.HLQuotePage = (function () {
  "use strict";

  var Q = window.HLQuote;
  var P = window.HLPricing;
  var R = window.HLRoutes;
  function U(route) { return R ? R.href(route) : "products.html" + route; }
  function HOME(anchor) { return R ? R.home(anchor) : "index.html" + (anchor ? "#" + anchor : ""); }

  var sessionFiles = []; // File objects live only for the session; names persist at submit
  var submitting = false; // one in-flight quote POST; a second click does not send again

  var REQUIRED = [
    ["name", "Name"],
    ["email", "Email"],
    ["property", "Property / Company / Event Name"]
  ];

  var PROPERTY_TYPES = ["Hotel / Resort", "Private Club", "Golf Property", "Beach Club",
    "Spa / Wellness", "Destination Event", "Corporate Retreat", "Other"];

  function aboveNoteHTML(product) {
    var note = P.aboveMaxNote(product);
    return note ? ' <span class="qline__above">' + esc(note) + "</span>" : "";
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function prod(slug) {
    return (window.HL_PRODUCTS || []).filter(function (p) { return p.slug === slug; })[0] || null;
  }
  function catName(slug) {
    var c = (window.HL_CATEGORIES || []).filter(function (c) { return c.slug === slug; })[0];
    return c ? c.name : slug;
  }
  function mount() { return document.getElementById("quoteMount"); }

  /* ---------------- line pricing ---------------- */

  // The quote line prints a bare amount when the piece is priced per unit, which
  // is what every category other than pairs already showed. A different unit
  // (pairs → pair) is written on the amount so it matches the quantity.
  function quoteUnitPrice(product, price) {
    if (typeof price !== "number") return P.formatUnit(price);
    var unit = P.priceUnit(product);
    var text = P.formatUnit(price);
    return unit === "unit" ? text : text + " / " + unit;
  }

  function lineData(item) {
    var p = prod(item.slug);
    if (!p) return null;
    var res = P.resolve(p, item.quantity);
    return {
      product: p,
      item: item,
      res: res,
      unitPrice: res.belowMOQ ? "\u2014" : quoteUnitPrice(p, res.unitPrice),
      lineTotal: res.belowMOQ ? "\u2014" :
        (typeof res.total === "number" ? P.formatTotal(res.total) : "Request a quote")
    };
  }

  // A line with no published price makes the summary "Request a quote".
  // When every line has a number, the summary is that total.
  function summaryText() {
    var items = Q.items();
    if (!items.length) return "Estimate pending";
    var sum = 0;
    for (var i = 0; i < items.length; i++) {
      var L = lineData(items[i]);
      if (!L) return "Estimate pending";
      if (!L.res.belowMOQ && typeof L.res.unitPrice !== "number") return "Request a quote";
      if (typeof L.res.total !== "number") return "Estimate pending";
      sum += L.res.total;
    }
    return P.formatTotal(sum);
  }

  function paintSummary() {
    var text = summaryText();
    var sub = document.getElementById("qsumSubtotal");
    var total = document.getElementById("qsumTotal");
    if (sub) sub.textContent = text;
    if (total) total.textContent = text;
  }

  /* ---------------- fragments ---------------- */

  function lineHTML(item) {
    var L = lineData(item);
    if (!L) return "";
    var p = L.product, res = L.res;
    return (
      '<article class="qline" data-qline="' + p.slug + '">' +
      '  <div class="qline__media ph' + (p.image ? (p.flat ? " ph--flat" : " ph--photo") : "") + '">' +
      (p.image && p.flat ? "" : '    <div class="ph__art ' + p.tint + '"></div>') +
      (p.image
        ? '    <img class="ph__img" src="' + p.image + '" alt="' + esc(p.imageLabel) + '" loading="lazy" />'
        : '    <span class="ph__cap"></span>') +
      "  </div>" +
      '  <div class="qline__body">' +
      '    <div class="qline__top">' +
      "      <div>" +
      '        <span class="pcard__cat">' + esc(catName(p.category)) + "</span>" +
      "        <h3>" + esc(p.name) + "</h3>" +
      "      </div>" +
      '      <button type="button" class="qline__remove" data-qline-remove="' + p.slug + '" aria-label="Remove ' + esc(p.name) + ' from quote">Remove</button>' +
      "    </div>" +
      '    <dl class="qline__meta">' +
      "      <div><dt>MOQ</dt><dd>" + P.formatQty(p.moq) + " " + esc(p.unitLabel) + "</dd></div>" +
      "      <div><dt>Customization</dt><dd>" + esc(p.customization.join(", ")) + "</dd></div>" +
      (res.belowMOQ || !res.tier ? "" :
      "      <div><dt>Active tier</dt><dd>" + P.activeTierLabel(p, res.tier) + " " + esc(p.unitLabel) + aboveNoteHTML(p) + "</dd></div>" +
      "      <div><dt>Unit price</dt><dd>" + L.unitPrice + "</dd></div>") +
      "    </dl>" +
      '    <div class="qline__edit">' +
      '      <label for="qline-qty-' + p.slug + '">Quantity</label>' +
      '      <span class="qline__qty">' +
      '        <span class="qty-stepper">' +
      '          <button type="button" class="qty-step" data-qty-step="-1" aria-label="Decrease quantity"' + (p.moq > 0 && item.quantity <= p.moq ? " disabled" : "") + ">&minus;</button>" +
      '          <input id="qline-qty-' + p.slug + '" type="number" inputmode="numeric" min="' + p.moq + '" max="' + P.maxQty() + '" step="1"' +
      '            value="' + item.quantity + '" data-qline-qty="' + p.slug + '" />' +
      '          <button type="button" class="qty-step" data-qty-step="1" aria-label="Increase quantity"' + (item.quantity >= P.maxQty() ? " disabled" : "") + ">+</button>" +
      "        </span>" +
      '        <span class="qline__unit">' + esc(p.unitLabel) + "</span>" +
      "      </span>" +
      "    </div>" +
      '    <p class="qty-clamp" data-qty-note="' + p.slug + '" aria-live="polite" hidden></p>' +
      '    <p class="qline__total" data-qline-total="' + p.slug + '">' +
      (res.belowMOQ
        ? '<span class="qline__moq">Minimum order for this item is ' + P.formatQty(res.moq) + " " + esc(p.unitLabel) + ".</span>"
        : (!res.tier
          ? '<span class="qline__moq">Unit price for this quantity is confirmed with the quote. Published pricing starts at ' + P.formatQty(p.tiers[0].qty) + " " + esc(p.unitLabel) + ".</span>"
          : "<span>Line total</span><strong>" + L.lineTotal + "</strong>")) +
      "    </p>" +
      '    <div class="qline__notes">' +
      '      <label for="qline-notes-' + p.slug + '">Product notes</label>' +
      '      <textarea id="qline-notes-' + p.slug + '" rows="2" data-qline-notes="' + p.slug + '"' +
      '        placeholder="Colors, placement, packaging, or anything the design studio should know.">' + esc(item.notes) + "</textarea>" +
      "    </div>" +
      "  </div>" +
      "</article>"
    );
  }

  function summaryHTML() {
    return (
      '<section class="qcard" aria-labelledby="qsumTitle">' +
      '  <h2 id="qsumTitle">Quote Summary</h2>' +
      '  <dl class="qsum">' +
      '    <div><dt>Product subtotal</dt><dd id="qsumSubtotal">' + summaryText() + "</dd></div>" +
      "    <div><dt>Customization review</dt><dd>Pending</dd></div>" +
      "    <div><dt>Shipping</dt><dd>Calculated after review</dd></div>" +
      '    <div class="qsum__total"><dt>Estimated total</dt><dd id="qsumTotal">' + summaryText() + "</dd></div>" +
      "  </dl>" +
      '  <p class="qnote">Final pricing is confirmed at quote review.</p>' +
      "</section>"
    );
  }

  // 1.3.5 / H98: only fields that collect information about the user, and only tokens from the HTML autofill list.
  var AUTOCOMPLETE = { name: "name", email: "email", phone: "tel", property: "organization" };

  function fieldHTML(key, label, value, type, optional) {
    var opt = optional ? ' <span class="qd-optional">(optional)</span>' : "";
    var req = optional ? "" : " required";
    var ac = AUTOCOMPLETE[key] ? ' autocomplete="' + AUTOCOMPLETE[key] + '"' : "";
    if (key === "propertyType") {
      var opts = ['<option value="">Select property type</option>'].concat(
        PROPERTY_TYPES.map(function (t) {
          return '<option value="' + esc(t) + '"' + (value === t ? " selected" : "") + ">" + esc(t) + "</option>";
        })
      ).join("");
      return (
        '<div class="qd-field" data-field="' + key + '">' +
        '  <label for="pd-' + key + '">' + esc(label) + opt + "</label>" +
        '  <select id="pd-' + key + '" data-pd="' + key + '"' + req + ">" + opts + "</select>" +
        "</div>"
      );
    }
    return (
      '<div class="qd-field" data-field="' + key + '">' +
      '  <label for="pd-' + key + '">' + esc(label) + opt + "</label>" +
      '  <input id="pd-' + key + '" type="' + (type || "text") + '" data-pd="' + key + '" value="' + esc(value) + '"' + ac + req + " />" +
      "</div>"
    );
  }

  function detailsHTML() {
    var d = Q.details();
    return (
      '<section class="qcard" aria-labelledby="qpdTitle">' +
      '  <h2 id="qpdTitle">Project Details</h2>' +
      '  <p class="qcard__intro">Please provide your information to generate your instant quote PDF. This helps us prepare an accurate follow-up if you choose to submit your project for review.</p>' +
      '  <div class="qd-form">' +
      fieldHTML("name", "Name", d.name) +
      fieldHTML("email", "Email", d.email, "email") +
      fieldHTML("phone", "Phone", d.phone, "tel", true) +
      fieldHTML("property", "Property / Company / Event Name", d.property) +
      fieldHTML("propertyType", "Property Type", d.propertyType, null, true) +
      fieldHTML("destination", "Shipping Destination", d.destination, null, true) +
      fieldHTML("deliveryDate", "Desired Delivery Date", d.deliveryDate, "date", true) +
      '    <div class="qd-field qd-field--wide">' +
      '      <label for="pd-notes">Project Notes <span class="qd-optional">(optional)</span></label>' +
      '      <textarea id="pd-notes" rows="3" data-pd="notes" placeholder="Tell us anything important about your property, event, timeline, brand standards, packaging, or customization needs.">' + esc(d.notes) + "</textarea>" +
      "    </div>" +
      "  </div>" +
      '  <div class="qerror" id="pdError" role="alert" hidden></div>' +
      '  <button type="button" class="btn btn--solid qaction" id="btnPdf" aria-describedby="pdfHint">Download Instant Quote PDF</button>' +
      '  <p class="qnote" id="pdfHint">Available once your selections and project details are complete. Instant quotes are preliminary.</p>' +
      "</section>"
    );
  }

  function uploadHTML() {
    return (
      '<section class="qcard" aria-labelledby="qupTitle">' +
      '  <h2 id="qupTitle">Add your logo</h2>' +
      '  <p class="qcard__intro">Add your logo now or send it later. Vector files are preferred for embroidery, etching, debossing, printing, and production review.</p>' +
      '  <label class="qdrop" id="logoDrop" for="logoInput">' +
      '    <span class="qdrop__main">Drop files here or choose files</span>' +
      '    <span class="qdrop__sub">Vector artwork is preferred. AI, EPS, SVG, PDF, PNG, JPG.</span>' +
      '    <input type="file" id="logoInput" multiple accept=".ai,.eps,.svg,.pdf,.png,.jpg,.jpeg" />' +
      "  </label>" +
      '  <ul class="qfiles" id="logoFiles" aria-label="Uploaded artwork files"></ul>' +
      '  <input type="text" name="website" id="q-website" class="hp-field" tabindex="-1" autocomplete="off" aria-hidden="true" />' +
      '  <div class="qerror" id="upError" role="alert" hidden></div>' +
      '  <button type="button" class="btn btn--solid qaction" id="btnSubmit">Submit to a project lead</button>' +
      '  <p class="qnote">Our team reviews artwork, customization, quantities, and production requirements, then follows up with a formal quote and proof.</p>' +
      "</section>"
    );
  }

  /* ---------------- states ---------------- */

  function emptyHTML() {
    return (
      '<div class="qempty">' +
      "  <h1>Your quote cart is waiting.</h1>" +
      "  <p>Explore the collection and add the custom hotel supplies you would like quoted for your property, event, or collection.</p>" +
      '  <a class="btn btn--solid" href="' + U("#/products") + '">Explore Products</a>' +
      "</div>"
    );
  }

  function successHTML(sub) {
    var files = (sub.fileNames || []).map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("");
    var artwork = files ? "<ul>" + files + "</ul>" : "To be sent later";
    return (
      '<div class="qsuccess">' +
      '  <div class="qsuccess__rule" aria-hidden="true"></div>' +
      "  <h1>Your selections have been sent to your project lead.</h1>" +
      "  <p>Our team will review your artwork, customization details, quantities, and production requirements. We\u2019ll follow up with a formal quote and proof.</p>" +
      '  <dl class="qsuccess__meta">' +
      "    <div><dt>Quote reference</dt><dd>" + esc(sub.ref) + "</dd></div>" +
      "    <div><dt>We'll reply to</dt><dd>" + esc(sub.email) + "</dd></div>" +
      "    <div><dt>Artwork received</dt><dd>" + artwork + "</dd></div>" +
      "  </dl>" +
      '  <div class="btn-row">' +
      '    <a class="btn btn--solid" href="' + U("#/products") + '">Explore More Products</a>' +
      '    <a class="btn" href="' + HOME() + '">Back to Home</a>' +
      (Q.pdfDownloaded() ? "" : '    <button type="button" class="btn" id="btnPdfLate">Download Instant Quote PDF</button>') +
      "  </div>" +
      '  <p class="qnote"><button type="button" class="qreset" id="btnReset">Start a new project</button></p>' +
      "</div>"
    );
  }

  /* ---------------- validation ---------------- */

  function detailProblems() {
    var d = Q.details();
    var problems = [];
    REQUIRED.forEach(function (f) {
      var v = (d[f[0]] || "").trim();
      if (!v) {
        problems.push({
          key: f[0],
          label: f[1],
          message: f[0] === "name" ? "Enter your name." : f[0] === "email" ? "Enter your email." : "Enter the property, company, or event name."
        });
      } else if (f[0] === "email" && v.indexOf("@") === -1) {
        problems.push({ key: f[0], label: f[1], format: true, message: "Enter an email address in the format name@domain.com." });
      }
    });
    return problems;
  }

  function detailsSummary(problems, tail) {
    var msg = "Please complete: " + problems.map(function (f) { return f.label; }).join(", ") + " " + tail;
    if (problems.some(function (f) { return f.format; })) msg += " Enter an email address in the format name@domain.com.";
    return msg;
  }

  function clearInvalid(scope) {
    var root = scope || document;
    root.querySelectorAll(".qd-field.is-invalid").forEach(function (f) {
      f.classList.remove("is-invalid");
      f.removeAttribute("data-error");
    });
    root.querySelectorAll(".field-error").forEach(function (n) { n.remove(); });
    root.querySelectorAll("[aria-invalid]").forEach(function (el) {
      el.removeAttribute("aria-invalid");
      el.removeAttribute("aria-describedby");
    });
  }

  function markInvalid(input, message) {
    if (!input) return;
    var field = input.closest(".qd-field");
    if (field) {
      field.classList.add("is-invalid");
      if (/format/.test(message)) field.setAttribute("data-error", "format");
    }
    var note = document.createElement("span");
    note.id = input.id + "-error";
    note.className = "field-error";
    note.textContent = message;
    (field || input.parentNode).appendChild(note);
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", note.id);
  }

  function quantityMissing() {
    return Q.items().some(function (item) {
      var n = Number(item.quantity);
      return !isFinite(n) || n < 1;
    });
  }

  function showError(id, msg, problems) {
    var box = document.getElementById(id);
    if (!box) return;
    box.textContent = msg;
    box.hidden = false;
    clearInvalid(mount() || document);
    var first = null;
    (problems || []).forEach(function (f) {
      var input = document.getElementById("pd-" + f.key);
      markInvalid(input, f.message);
      if (!first) first = input;
    });
    if (first) {
      try { first.focus(); } catch (e) { /* ignore */ }
    } else if (box.scrollIntoView) {
      box.scrollIntoView({ block: "nearest" });
    }
  }

  function clearError(id) {
    var box = document.getElementById(id);
    if (box) { box.hidden = true; box.textContent = ""; }
  }

  /* ---------------- quote document data ---------------- */

  function buildDocData() {
    var lines = Q.items().map(function (item) {
      var L = lineData(item);
      var p = L.product, res = L.res;
      return {
        name: p.name,
        category: catName(p.category),
        quantity: P.formatQty(item.quantity),
        unitLabel: p.unitLabel,
        tierQty: res.tier ? P.activeTierLabel(p, res.tier) : P.formatQty(res.moq),
        aboveNote: P.aboveMaxNote(p),
        unitPrice: L.unitPrice,
        lineTotal: L.lineTotal,
        customization: p.customization.join(", "),
        notes: item.notes || ""
      };
    });
    var subtotal = summaryText();
    return {
      ref: Q.ensureRef(),
      date: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
      details: Q.details(),
      lines: lines,
      summary: { subtotal: subtotal }
    };
  }

  /* ---------------- actions ---------------- */

  function anyBelowMinimum() {
    return Q.items().some(function (item) {
      var p = prod(item.slug);
      if (!p) return false;
      var min = P.moq(p);
      if (!(min > 0)) return false;
      if (Math.floor(Number(item.quantity) || 0) < min) return true;
      var input = document.getElementById("qline-qty-" + item.slug);
      if (!input) return false;
      var raw = String(input.value).trim();
      if (raw === "") return false;
      var typed = Math.floor(Number(raw));
      return isFinite(typed) && typed < min;
    });
  }

  function syncActions() {
    var blocked = anyBelowMinimum();
    ["btnPdf", "btnSubmit", "btnPdfLate"].forEach(function (id) {
      var btn = document.getElementById(id);
      if (!btn) return;
      btn.disabled = blocked;
      btn.title = blocked ? "Each line must meet its minimum order." : "";
    });
    var gate = document.getElementById("qtyGate");
    if (gate) gate.hidden = !blocked;
  }

  function onPdfClick() {
    clearError("pdError");
    if (!Q.count()) return;
    if (anyBelowMinimum()) {
      showError("pdError", "Each line must meet its minimum order.");
      syncActions();
      return;
    }
    var missing = detailProblems();
    if (missing.length) {
      showError("pdError", detailsSummary(missing, "before downloading your instant quote."), missing);
      return;
    }
    if (quantityMissing()) {
      showError("pdError", "Please add an approximate quantity for each piece.", []);
      return;
    }
    var data = buildDocData();
    window.HLQuotePDF.open(data);
    Q.markPdfDownloaded();
    if (window.HLLeads && window.HLLeads.track) window.HLLeads.track("Instant Quote PDF", { ref: data.ref, lines: data.lines ? data.lines.length : 0 });
    Q.setLead(Q.buildLead(data.lines, data.summary));
    if (window.HLCatalog && window.HLCatalog.toast) {
      window.HLCatalog.toast("Your instant quote has been generated. Submit to a project lead when you\u2019re ready for formal review.");
    }
  }

  // Google Ads "HLS Quote request". Only a confirmed Formspree 2xx for this quote
  // form. Bespoke and mockup post to the same Formspree form and do not call this.
  // send_to plus a random transaction_id for dedupe. No email, name, property,
  // quote reference, or other field values.
  function newTransactionId() {
    var bytes = new Uint8Array(16);
    var crypto = window.crypto;
    var i;
    try {
      if (crypto && crypto.getRandomValues) crypto.getRandomValues(bytes);
      else throw new Error("no crypto");
    } catch (e) {
      for (i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    var hex = "";
    for (i = 0; i < bytes.length; i++) hex += (bytes[i] < 16 ? "0" : "") + bytes[i].toString(16);
    return hex;
  }
  function reportQuoteConversion() {
    try {
      var ads = window.HL_GOOGLE_ADS;
      if (!ads || typeof window.gtag !== "function") return;
      var sendTo = String(ads.sendTo || "");
      if (!/^AW-\d+\/[A-Za-z0-9_-]+$/.test(sendTo)) return;
      window.gtag("event", "conversion", { send_to: sendTo, transaction_id: newTransactionId() });
    } catch (e) { /* conversion tracking must never break the quote */ }
  }

  function onSubmitClick() {
    clearError("upError");
    clearError("pdError");
    if (!Q.count()) return;
    if (anyBelowMinimum()) {
      showError("upError", "Each line must meet its minimum order.");
      syncActions();
      return;
    }
    var missing = detailProblems();
    if (missing.length) {
      showError("pdError", detailsSummary(missing, "before submitting to a project lead."), missing);
      return;
    }
    if (quantityMissing()) {
      showError("pdError", "Please add an approximate quantity for each piece.", []);
      return;
    }
    var HL = window.HLLeads;
    var btn = document.getElementById("btnSubmit");
    if (submitting || (btn && btn.disabled)) return;
    var files = sessionFiles.slice();
    var check = HL.checkFiles(files);
    if (!check.ok) { HL.showFailure(document.getElementById("upError"), check); return; }
    var sub = {
      ref: Q.ensureRef(),
      email: (Q.details().email || "").trim(),
      fileNames: files.map(function (f) { return f.name; }),
      submittedAt: new Date().toISOString()
    };
    var d = Q.details();
    var payload = {
      ref: sub.ref, email: sub.email, submittedAt: sub.submittedAt,
      details: d,
      items: Q.items().map(function (it) {
        var p = prod(it.slug);
        return { ref: p ? p.ref : it.slug, name: p ? p.name : it.slug, quantity: it.quantity, notes: it.notes || "" };
      }),
      attachedFiles: sub.fileNames,
      website: (document.getElementById("q-website") || {}).value || ""
    };
    HL.busy(btn, true);
    submitting = true;
    var reported = false;
    HL.send("quote", payload, {
      reference: sub.ref,
      subject: "HL Supply \u2014 Quote " + sub.ref + (d.property ? " \u2014 " + d.property : ""),
      files: { logo: files }
    }).then(function (res) {
      submitting = false;
      HL.busy(btn, false);
      if (!res.ok) { HL.showFailure(document.getElementById("upError"), res); return; }
      Q.setSubmission(sub);
      if (HL.track) HL.track("Quote Submit", { ref: sub.ref, lines: payload.items.length });
      // Honeypot resolves ok without a Formspree response. That is not a conversion.
      if (!res.spam && !reported) {
        reported = true;
        reportQuoteConversion();
      }
      render();
      window.scrollTo(0, 0);
    });
  }

  function renderFileList() {
    var list = document.getElementById("logoFiles");
    if (!list) return;
    list.innerHTML = sessionFiles
      .map(function (f) { return "<li>" + esc(f.name) + "</li>"; })
      .join("");
  }

  function addFiles(fileList) {
    var HL = window.HLLeads;
    if (HL && HL.takeFiles) {
      var taken = HL.takeFiles(sessionFiles, fileList);
      sessionFiles = taken.files;
      renderFileList();
      clearError("upError");
      if (taken.rejected) HL.showFailure(document.getElementById("upError"), taken.rejected);
      return;
    }
    for (var i = 0; i < fileList.length; i++) sessionFiles.push(fileList[i]);
    renderFileList();
    clearError("upError");
  }

  /* ---------------- quantity field ---------------- */

  function quoteQtyInput(t) {
    return !!(t && t.hasAttribute && t.hasAttribute("data-qline-qty"));
  }

  function syncQuoteStep(input, product) {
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

  function setQuoteNote(slug, result, product) {
    var note = document.querySelector('[data-qline="' + slug + '"] [data-qty-note="' + slug + '"]');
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
    if (result.value != null && (!(min > 0) || result.value > min)) {
      note.textContent = "";
      note.hidden = true;
    }
  }

  function applyQuoteQty(input, opts) {
    var slug = input.getAttribute("data-qline-qty");
    var product = prod(slug);
    if (!product) return;
    opts = opts || {};
    var result = P.readQty(product, input.value, opts.live ? {} : opts);
    if (opts.live) {
      setQuoteNote(slug, result, product);
      if (result.value != null) refreshLine(slug, result.above ? P.maxQty() : result.value);
      syncQuoteStep(input, product);
      syncActions();
      return;
    }
    if (result.value != null) {
      input.value = String(result.value);
      Q.updateQty(slug, result.value);
      refreshLine(slug);
    }
    setQuoteNote(slug, result, product);
    syncQuoteStep(input, product);
    syncActions();
    paintSummary();
    if (window.HLCatalog) window.HLCatalog.refreshCount();
  }

  /* ---------------- events (bound once) ---------------- */

  var bound = false;
  function bind() {
    if (bound) return;
    bound = true;
    var root = mount();
    if (!root) return;

    root.addEventListener("input", function (e) {
      var t = e.target;
      if (t.hasAttribute("data-pd")) {
        Q.setDetail(t.getAttribute("data-pd"), t.value);
        var field = t.closest(".qd-field");
        if (field) {
          field.classList.remove("is-invalid");
          field.removeAttribute("data-error");
          t.removeAttribute("aria-invalid");
          t.removeAttribute("aria-describedby");
          var note = field.querySelector(".field-error");
          if (note) note.remove();
        }
        return;
      }
      if (quoteQtyInput(t)) {
        applyQuoteQty(t, { live: true });
        return;
      }
      if (t.hasAttribute("data-qline-notes")) {
        Q.updateNotes(t.getAttribute("data-qline-notes"), t.value);
      }
    });

    root.addEventListener("paste", function (e) {
      if (!quoteQtyInput(e.target)) return;
      var text = "";
      try { text = e.clipboardData ? e.clipboardData.getData("text") : ""; } catch (err) { text = ""; }
      if (!text) return;
      e.preventDefault();
      e.target.value = text;
      applyQuoteQty(e.target, { commit: true });
    });

    root.addEventListener("focusout", function (e) {
      if (quoteQtyInput(e.target)) applyQuoteQty(e.target, { commit: true });
    });

    root.addEventListener("keydown", function (e) {
      if (!quoteQtyInput(e.target)) return;
      if (e.key === "Enter") {
        e.preventDefault();
        applyQuoteQty(e.target, { commit: true });
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        applyQuoteQty(e.target, { delta: e.key === "ArrowDown" ? -1 : 1 });
      }
    });

    root.addEventListener("change", function (e) {
      if (e.target.id === "logoInput" && e.target.files) addFiles(e.target.files);
      if (quoteQtyInput(e.target)) applyQuoteQty(e.target, { commit: true });
      if (e.target.hasAttribute && e.target.hasAttribute("data-pd")) {
        Q.setDetail(e.target.getAttribute("data-pd"), e.target.value);
      }
    });

    root.addEventListener("click", function (e) {
      var stepBtn = e.target.closest ? e.target.closest("[data-qty-step]") : null;
      if (stepBtn) {
        var stepper = stepBtn.closest(".qty-stepper");
        var stepInput = stepper && stepper.querySelector("[data-qline-qty]");
        if (stepInput) {
          if (!stepBtn.disabled) applyQuoteQty(stepInput, { delta: Number(stepBtn.getAttribute("data-qty-step")) });
          return;
        }
      }
      var rm = e.target.closest("[data-qline-remove]");
      if (rm) {
        var slug = rm.getAttribute("data-qline-remove");
        var items = Q.items();
        var idx = 0;
        items.forEach(function (it, i) { if (it.slug === slug) idx = i; });
        var next = items[idx + 1] || items[idx - 1];
        var nextSlug = next && next.slug !== slug ? next.slug : "";
        Q.remove(slug);
        if (window.HLCatalog) window.HLCatalog.refreshCount();
        render();
        var live = document.getElementById("quoteLive");
        if (!live) {
          live = document.createElement("div");
          live.id = "quoteLive";
          live.className = "field-error";
          live.setAttribute("role", "status");
          live.setAttribute("aria-live", "polite");
          document.body.appendChild(live);
        }
        live.textContent = "";
        window.setTimeout(function () { live.textContent = "Item removed."; }, 30);
        var focusEl = (nextSlug && document.querySelector('[data-qline-remove="' + nextSlug + '"]')) || document.querySelector("#quoteMount h1");
        if (focusEl) {
          if (focusEl.tagName === "H1") focusEl.setAttribute("tabindex", "-1");
          try { focusEl.focus(); } catch (err) { /* ignore */ }
        }
        return;
      }
      if (e.target.id === "btnPdf") { onPdfClick(); return; }
      if (e.target.id === "btnSubmit") { onSubmitClick(); return; }
      if (e.target.id === "btnPdfLate") { onPdfClick(); render(); return; }
      if (e.target.id === "btnReset") {
        Q.reset();
        sessionFiles = [];
        if (window.HLCatalog) window.HLCatalog.refreshCount();
        render();
      }
    });

    // drag & drop on the upload zone (delegated so re-renders keep working)
    root.addEventListener("dragover", function (e) {
      var zone = e.target.closest && e.target.closest("#logoDrop");
      if (zone) { e.preventDefault(); zone.classList.add("is-drag"); }
    });
    root.addEventListener("dragleave", function (e) {
      var zone = e.target.closest && e.target.closest("#logoDrop");
      if (zone) zone.classList.remove("is-drag");
    });
    root.addEventListener("drop", function (e) {
      var zone = e.target.closest && e.target.closest("#logoDrop");
      if (zone) {
        e.preventDefault();
        zone.classList.remove("is-drag");
        if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files);
      }
    });
  }

  /* ---------------- partial refresh ---------------- */

  function refreshLine(slug, qtyOverride) {
    var item = Q.items().filter(function (i) { return i.slug === slug; })[0];
    var box = document.querySelector('[data-qline-total="' + slug + '"]');
    if (!item || !box) return;
    var display = item;
    if (qtyOverride != null) {
      display = { slug: item.slug, quantity: qtyOverride, notes: item.notes };
    }
    var L = lineData(display);
    var p = L.product, res = L.res;
    box.innerHTML = res.belowMOQ
      ? '<span class="qline__moq">Minimum order for this item is ' + P.formatQty(res.moq) + " " + esc(p.unitLabel) + ".</span>"
      : (!res.tier
        ? '<span class="qline__moq">Unit price for this quantity is confirmed with the quote. Published pricing starts at ' + P.formatQty(p.tiers[0].qty) + " " + esc(p.unitLabel) + ".</span>"
        : "<span>Line total</span><strong>" + L.lineTotal + "</strong>");
    // refresh tier/unit meta rows
    var line = document.querySelector('[data-qline="' + slug + '"] .qline__meta');
    if (line) {
      line.innerHTML =
        "<div><dt>MOQ</dt><dd>" + P.formatQty(p.moq) + " " + esc(p.unitLabel) + "</dd></div>" +
        "<div><dt>Customization</dt><dd>" + esc(p.customization.join(", ")) + "</dd></div>" +
        (res.belowMOQ || !res.tier ? "" :
        "<div><dt>Active tier</dt><dd>" + P.activeTierLabel(p, res.tier) + " " + esc(p.unitLabel) + aboveNoteHTML(p) + "</dd></div>" +
        "<div><dt>Unit price</dt><dd>" + L.unitPrice + "</dd></div>");
    }
  }

  /* ---------------- render ---------------- */

  function render() {
    var root = mount();
    if (!root) return;
    bind();

    var sub = Q.submission();
    if (sub) {
      root.innerHTML = successHTML(sub);
      return;
    }

    if (!Q.count()) {
      root.innerHTML = emptyHTML();
      return;
    }

    root.innerHTML =
      '<header class="qhead">' +
      "  <h1>Quote Cart</h1>" +
      "  <p>Review your selections, provide your project details, and download an instant preliminary quote or submit your request to a project lead.</p>" +
      '  <p class="qhead__note">Instant quotes are preliminary and list per-piece prices. The published price includes the logo. Final pricing is confirmed at quote review.</p>' +
      "</header>" +
      '<div class="qgrid">' +
      '  <div class="qgrid__lines" aria-label="Project Selections">' +
      '    <h2 class="qgrid__lines-title">Project Selections</h2>' +
      '    <p class="qty-clamp" id="qtyGate" hidden>Each line must meet its minimum order.</p>' +
      Q.items().map(lineHTML).join("") +
      "  </div>" +
      '  <aside class="qgrid__side">' +
      summaryHTML() +
      detailsHTML() +
      uploadHTML() +
      "  </aside>" +
      "</div>" +
      '<p class="qnote qnote--foot">Published prices are per piece and include the logo. Final pricing is confirmed at quote review.</p>';

    renderFileList();
    paintSummary();
    syncActions();
  }

  return { render: render };
})();

// If the quote view is already active (deep link), render immediately.
(function () {
  var view = document.getElementById("viewQuote");
  if (view && !view.hidden && window.HLQuotePage) window.HLQuotePage.render();
})();
