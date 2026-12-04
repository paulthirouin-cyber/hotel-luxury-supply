// HL Supply: lead delivery through Formspree.
// Every form (concierge, contact, quote submit, bespoke, mockup, catalog
// download) calls HLLeads.send(type, payload, opts). The request is POSTed as
// multipart FormData to the Formspree form that serves that lead type, with
// Accept: application/json, so real logo / inspiration files travel with it.
//
// send() resolves { ok: true } only after Formspree answers 2xx. Anything else
// resolves { ok: false, ... } and callers keep the visitor's entries intact and
// show HLLeads.FAILURE_HTML in their existing error element.
//
// Rollback: functions/api/lead.js (Resend) is still in the repo, unused.
// To go back, restore the previous js/leads.js from git history.

window.HLLeads = (function () {
  "use strict";

  /* ---- Formspree configuration: the ONLY place form ids live ---------------
     Project "Hotel Luxury Supply". All three forms notify info@hotelluxurysupply.com.
     Never point anything here at the slipper site's form. */
  var FORMSPREE_BASE = "https://formspree.io/f/";
  var FORM_IDS = {
    quote: "xoedgglz",        // "HLS Quote & Bespoke"
    bespoke: "xoedgglz",
    mockup: "xoedgglz",
    contact: "mgakggzj",  // "HLS Contact & Concierge"
    concierge: "mgakggzj",
    catalog: "mvkaeeqe",   // "HLS Lookbook & Samples": the catalog PDF download (/catalog/)
    lookbook: "mvkaeeqe",  // retired with the lookbook page; the mapping stays for the rollback function
    "sample-kit": "mvkaeeqe"
  };
  var FORMSPREE_ENDPOINTS = {};
  Object.keys(FORM_IDS).forEach(function (k) { FORMSPREE_ENDPOINTS[k] = FORMSPREE_BASE + FORM_IDS[k]; });

  var SUBJECT_LABEL = {
    quote: "Quote", bespoke: "Bespoke request", mockup: "Mockup request", contact: "Contact message",
    concierge: "Project lead request", catalog: "Catalog download", lookbook: "Lookbook request", "sample-kit": "Sample kit request"
  };

  var CONTACT_EMAIL = "info@hotelluxurysupply.com";
  var MAX_FILE_BYTES = 25 * 1024 * 1024;   // Formspree: 25 MB per file
  var MAX_FILES = 10;                      // Formspree: 10 files per submission
  var MAX_REQUEST_MB = 95;                 // same MB unit as the 25 MB check: 1024 x 1024 bytes
  var MAX_REQUEST_BYTES = MAX_REQUEST_MB * 1024 * 1024; // under Formspree's 100 MB request cap
  var TIMEOUT_MS = 30000;                  // Formspree requests must finish within 30 s

  // Customer-facing copy (from the Copy Director, verbatim)
  var SENDING = "Sending\u2026";
  var FAILURE_HTML = "Your request didn't reach us. Please try again in a moment, or write to us at " +
    '<a href="mailto:' + CONTACT_EMAIL + '">' + CONTACT_EMAIL + "</a> and we'll take it from there. Everything you entered is still here.";
  var FILE_TOO_LARGE_HTML = "This file is over 25 MB. Please upload a smaller version, or send it to " +
    '<a href="mailto:' + CONTACT_EMAIL + '">' + CONTACT_EMAIL + "</a> after you submit.";
  var TOO_MANY_FILES_HTML = "You can attach up to 10 files. Please remove a few, or send the rest to " +
    '<a href="mailto:' + CONTACT_EMAIL + '">' + CONTACT_EMAIL + "</a> after you submit.";
  var TOO_BIG_TOTAL_HTML = "Together, these files are over " + MAX_REQUEST_MB + " MB. Please remove one or two, or send the larger files to " +
    '<a href="mailto:' + CONTACT_EMAIL + '">' + CONTACT_EMAIL + "</a> after you submit.";

  var OUTBOX = "hl_leads_outbox_v1";
  var R = window.HLRoutes;

  function endpointFor(type) {
    var o = window.HL_FORMSPREE_ENDPOINTS;  // test / override hook
    var url = (o && o[type]) || FORMSPREE_ENDPOINTS[type] || null;
    return url;
  }
  function configured(type) {
    var url = endpointFor(type);
    return !!url && url.indexOf("PLACEHOLDER") === -1;
  }
  // kept for callers / tests that ask which endpoint a type posts to
  function endpoint(type) { return endpointFor(type || "contact"); }

  function outbox() {
    try { return JSON.parse(window.localStorage.getItem(OUTBOX) || "[]"); } catch (e) { return []; }
  }
  function remember(entry) {
    try {
      var list = outbox();
      list.push(entry);
      window.localStorage.setItem(OUTBOX, JSON.stringify(list.slice(-50)));
    } catch (e) { /* memory only */ }
  }

  /* ---- files ---- */

  /** Check a list of File objects. Returns { ok: true } or { ok: false, html: "..." }. */
  function fileSize(file) {
    var n = file && Number(file.size);
    return isFinite(n) && n > 0 ? n : 0;
  }
  function checkFiles(files) {
    files = files || [];
    var total = 0;
    for (var i = 0; i < files.length; i++) {
      var size = fileSize(files[i]);
      if (size > MAX_FILE_BYTES) return { ok: false, reason: "file-too-large", file: files[i], html: FILE_TOO_LARGE_HTML };
      total += size;
    }
    if (files.length > MAX_FILES) return { ok: false, reason: "too-many", html: TOO_MANY_FILES_HTML };
    if (total > MAX_REQUEST_BYTES) return { ok: false, reason: "too-big", html: TOO_BIG_TOTAL_HTML };
    return { ok: true };
  }
  /**
   * Add incoming files to existing ones without ever queueing a file that would
   * break Formspree's limits. `also` counts toward the same submission (logo + inspiration).
   * Returns { files, rejected }.
   */
  function takeFiles(existing, incoming, also) {
    var files = (existing || []).slice();
    var rest = also || [];
    var rejected = null;
    var list = incoming || [];
    for (var i = 0; i < list.length; i++) {
      var chk = checkFiles(rest.concat(files, [list[i]]));
      if (!chk.ok) { rejected = chk; continue; }
      files.push(list[i]);
    }
    return { files: files, rejected: rejected };
  }
  function cleanSubject(s) {
    return String(s || "").replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 200);
  }

  /* ---- readable fields ---- */

  function label(key) {
    return String(key).replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[._]/g, " ").replace(/^\w/, function (c) { return c.toUpperCase(); });
  }
  function line(v) {
    if (v == null) return "";
    if (typeof v !== "object") return String(v);
    return Object.keys(v).map(function (k) {
      var s = line(v[k]);
      return s === "" ? "" : label(k) + ": " + s;
    }).filter(Boolean).join("; ");
  }
  function flatten(obj, prefix, out) {
    out = out || [];
    Object.keys(obj || {}).forEach(function (k) {
      var v = obj[k];
      var key = prefix ? prefix + " " + k : k;
      if (v == null || v === "") return;
      if (Array.isArray(v)) {
        if (!v.length) return;
        out.push([label(key), v.map(function (x, i) { return typeof x === "object" ? (i + 1) + ". " + line(x) : String(x); }).join("\n")]);
      } else if (typeof v === "object") {
        flatten(v, key, out);
      } else {
        out.push([label(key), String(v)]);
      }
    });
    return out;
  }

  function referenceOf(p) {
    return p.reference || p.ref || p.quoteReference || (p.lead && p.lead.quoteReference) || "";
  }
  function emailOf(p) {
    return String(p.email || (p.details && p.details.email) || (p.contact && p.contact.email) || "").trim();
  }
  function nameOf(p) {
    return String(p.name || (p.details && p.details.name) || (p.contact && p.contact.name) || "").replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
  }

  function buildForm(type, payload, entry, opts) {
    var fd = new window.FormData();
    var ref = (opts && opts.reference) || referenceOf(payload);
    var email = emailOf(payload);
    var who = nameOf(payload);
    var subject = "HL Supply \u2014 " + (SUBJECT_LABEL[type] || "Request") + (ref ? " " + ref : "");
    if ((type === "contact" || type === "concierge" || type === "catalog") && who) subject += " from " + who;
    if (opts && opts.subject) subject = opts.subject;
    var skip = { website: 1, email: 1, subject: 1 };
    fd.append("email", email);            // Formspree sets Reply-To from this
    // Notification Subject is the field "subject" (Formspree help, updated 2025-12-10). "_subject" is legacy.
    fd.append("subject", cleanSubject(subject));
    fd.append("form_type", type);
    if (ref) fd.append("reference", ref);
    // existing contact fields first, in a stable order, then everything else
    flatten(payload).forEach(function (kv) {
      var k = kv[0];
      if (skip[k.toLowerCase()] || /^(Reference|Ref|Quote reference)$/i.test(k) && ref) return;
      fd.append(k, kv[1]);
    });
    fd.append("page", entry.page);
    fd.append("sent_at", entry.sentAt);
    fd.append("_gotcha", "");
    var groups = (opts && opts.files) || {};
    Object.keys(groups).forEach(function (field) {
      (groups[field] || []).forEach(function (f) { fd.append(field, f, f.name); });
    });
    return fd;
  }

  /**
   * send(type, payload, opts)
   *   opts.reference  reference id (HLQ-/HLB-); default read from payload
   *   opts.subject    override the subject line
   *   opts.files      { fieldName: [File, ...] } uploaded for real
   * Resolves { ok: true } on a 2xx, otherwise { ok: false, status, reason }.
   */
  function send(type, payload, opts) {
    payload = payload || {};
    var entry = {
      type: type,
      payload: payload,
      page: (window.location && window.location.href) || "",
      sentAt: new Date().toISOString(),
      delivered: null
    };
    // Honeypot: bots fill the hidden "website" field. Pretend it worked, send nothing.
    if (String(payload.website || "").trim()) return Promise.resolve({ ok: true, spam: true });

    var all = [];
    var groups = (opts && opts.files) || {};
    Object.keys(groups).forEach(function (k) { all = all.concat(groups[k] || []); });
    var check = checkFiles(all);
    if (!check.ok) return Promise.resolve({ ok: false, reason: check.reason, html: check.html });

    var url = endpointFor(type);
    if (!url || url.indexOf("PLACEHOLDER") !== -1 || typeof window.fetch !== "function") {
      remember(entry);
      return Promise.resolve({ ok: false, reason: "not-configured", html: FAILURE_HTML });
    }
    var fd = buildForm(type, payload, entry, opts);
    var ctrl = typeof window.AbortController === "function" ? new window.AbortController() : null;
    var timer = ctrl ? window.setTimeout(function () { ctrl.abort(); }, TIMEOUT_MS) : null;
    return window.fetch(url, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: fd,
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) {
      if (timer) window.clearTimeout(timer);
      entry.delivered = !!res.ok;
      // keep names only in the local copy; files are never stored in the browser
      remember(entry);
      return res.ok ? { ok: true, status: res.status } : { ok: false, status: res.status, reason: "http", html: FAILURE_HTML };
    }).catch(function () {
      if (timer) window.clearTimeout(timer);
      remember(entry);
      return { ok: false, status: 0, reason: "network", html: FAILURE_HTML };
    });
  }

  /* ---- shared UI helpers ---- */

  /** Put a button into / out of the "Sending…" state. */
  function busy(btn, on) {
    if (!btn) return;
    if (on) {
      if (btn.__label == null) btn.__label = btn.textContent;
      btn.disabled = true;
      btn.setAttribute("aria-busy", "true");
      btn.textContent = SENDING;
    } else {
      btn.disabled = false;
      btn.removeAttribute("aria-busy");
      if (btn.__label != null) btn.textContent = btn.__label;
      btn.__label = null;
    }
  }

  /** Show a send() failure in an existing error element. Nothing else on the page changes. */
  function showFailure(box, result) {
    if (!box) return;
    box.innerHTML = (result && result.html) || FAILURE_HTML;
    box.hidden = false;
    if (box.scrollIntoView) box.scrollIntoView({ block: "nearest" });
  }
  function clearFailure(box) {
    if (box) { box.hidden = true; box.innerHTML = ""; }
  }

  // Custom events (Phase 9.3). The analytics snippet is injected at build only
  // when config/site.json enables it, so this is a no-op everywhere else.
  // Google Ads also defines gtag(), but only for one conversion event fired from
  // the quote page after a confirmed submit. These events carry a product slug
  // or a quote reference, so they are not forwarded unless the GA4 snippet set
  // window.HL_GA4 (config/site.json analytics.provider "ga4").
  function track(name, props) {
    try {
      if (typeof window.plausible === "function") window.plausible(name, props ? { props: props } : undefined);
      else if (window.HL_GA4 === true && typeof window.gtag === "function") window.gtag("event", name, props || {});
    } catch (e) { /* analytics must never break the UI */ }
  }

  return {
    send: send, outbox: outbox, endpoint: endpoint, configured: configured, track: track,
    checkFiles: checkFiles, takeFiles: takeFiles, busy: busy, showFailure: showFailure, clearFailure: clearFailure,
    FAILURE_HTML: FAILURE_HTML, SENDING: SENDING, FORM_IDS: FORM_IDS
  };
})();
