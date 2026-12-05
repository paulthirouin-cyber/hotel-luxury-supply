// Hotel Luxury Supply — catalog positioning copy (intros, product essays, FAQs).
//
// Wording lives in data/catalog-copy.json so a later copy file can replace it.
// build.js and the test harness set window.HL_CATALOG_COPY_DATA, then eval
// this file, so the pre-rendered HTML already contains the copy. The public
// pages do not load this script: a browser has no copy payload, and the
// pre-rendered views are not drawn again. The preview still inlines it,
// because that file renders the catalog in the browser.
//
// Lead times in this file are the copy sentences. Most orders are typically
// 20 to 30 days; woven totes are about 60 days. Tooling time for a
// custom-molded flip-flop outsole is still confirmed in the quote. The
// product spec row is set in js/products.js: "20 to 30 days", or
// "About 60 days" for a woven tote.

(function (root) {
  "use strict";

  // Last sentence of the existing directAnswer, except where that sentence
  // repeats the new intro (hats: the proofing clause; leather: the deboss
  // clause). Those two keep the opening sentence, the only one left that is
  // not an MOQ line and not already inside the intro.
  var DIRECT_ANSWER_INDEX = {
    bags: -1,
    hats: 0,
    bottles: -1,
    "flip-flops": -1,
    "leather-goods": 0,
    slippers: -1,
    accessories: -1
  };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function sentences(text) {
    return String(text || "").split(/(?<=[.!?])\s+/).map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function dropMarked(text) {
    var kept = sentences(text).filter(function (s) { return !/\[NEEDS OWNER\]/i.test(s); });
    return kept.join(" ").trim();
  }

  function trimDirectAnswer(text, slug) {
    var parts = sentences(text);
    if (!parts.length) return "";
    var index = Object.prototype.hasOwnProperty.call(DIRECT_ANSWER_INDEX, slug) ? DIRECT_ANSWER_INDEX[slug] : -1;
    var picked = parts[index < 0 ? parts.length - 1 : index] || parts[parts.length - 1];
    return dropMarked(picked);
  }

  function cleanFaq(f) {
    if (!f || /\[NEEDS OWNER\]/i.test(f.q || "")) return null;
    var a = dropMarked(f.a || "");
    if (!a) return null;
    var out = { q: String(f.q).trim(), a: a };
    if (f.links && f.links.length) out.links = f.links.map(function (l) { return { text: String(l.text), href: String(l.href) }; });
    return out;
  }

  function inline(text) {
    var out = "";
    var re = /\[([^\]]+)\]\(([^)\s]+)\)|\*([^*]+)\*/g;
    var last = 0;
    var match;
    while ((match = re.exec(text))) {
      out += esc(text.slice(last, match.index));
      if (match[1]) {
        var href = match[2];
        if (root.HLRoutes && (href.charAt(0) === "/" || href.charAt(0) === "#")) href = root.HLRoutes.href(href);
        out += '<a href="' + esc(href) + '">' + esc(match[1]) + "</a>";
      } else {
        out += "<em>" + esc(match[3]) + "</em>";
      }
      last = match.index + match[0].length;
    }
    return out + esc(text.slice(last));
  }

  function storyHTML(markdown) {
    var blocks = String(markdown || "").replace(/\r\n/g, "\n").trim().split(/\n{2,}/);
    var html = [];
    blocks.forEach(function (block) {
      var line = block.trim();
      if (!line) return;
      var heading = line.match(/^\*\*([^*]+)\*\*$/);
      if (heading) {
        if (/\[NEEDS OWNER\]/i.test(heading[1])) return;
        html.push("<h2>" + esc(heading[1].trim()) + "</h2>");
        return;
      }
      var cleaned = dropMarked(line);
      if (!cleaned) return;
      html.push("<p>" + inline(cleaned) + "</p>");
    });
    return html.join("");
  }

  var data = root && root.HL_CATALOG_COPY_DATA;
  var faqs = {};
  if (data && data.faqs) {
    Object.keys(data.faqs).forEach(function (key) {
      faqs[key] = (data.faqs[key] || []).map(cleanFaq).filter(Boolean);
    });
  }

  function apply() {
    if (!data || !root) return;
    (root.HL_CATEGORIES || []).forEach(function (cat) {
      var block = data.categories && data.categories[cat.slug];
      if (!block) return;
      if (block.intro) cat.catalogSubtitle = dropMarked(block.intro);
      if (cat.directAnswer) cat.directAnswer = trimDirectAnswer(cat.directAnswer, cat.slug);
      if (faqs[cat.slug]) cat.faqs = faqs[cat.slug].slice();
    });
  }

  var api = {
    ready: !!(data && data.categories && data.products),
    faqsFor: function (key) { return (faqs[key] || []).slice(); },
    productCopy: function (slug) {
      var block = data && data.products && data.products[slug];
      return block && block.copy ? block.copy : "";
    },
    storyHTML: storyHTML,
    trimDirectAnswer: trimDirectAnswer
  };

  if (api.ready) apply();
  if (root) root.HLCatalogCopy = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : null);
