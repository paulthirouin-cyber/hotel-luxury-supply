// The Turndown — the only place the hub is named.
// Name, subtitle, slug, nav label, RSS title, and the document title
// all live here. Templates do not hard-code them; the build and the
// nav injector read this object.
(function (root) {
  "use strict";

  var JOURNAL = {
    name: "The Turndown",
    subtitle: "The Hotel Luxury Supply Journal",
    slug: "/journal/",
    navLabel: "The Turndown",
    rssTitle: "The Turndown \u2014 The Hotel Luxury Supply Journal",
    title: "The Turndown: A Hotel Journal | Hotel Luxury Supply",
    description: "The Turndown is the Hotel Luxury Supply journal: studio notes on custom hotel supplies, the guest moments they serve, and how a property commissions them.",
    brandSuffix: " | Hotel Luxury Supply"
  };

  function route() {
    return "#/" + String(JOURNAL.slug || "").replace(/^\/+|\/+$/g, "");
  }

  function href() {
    var R = root && root.HLRoutes;
    return R ? R.href(route()) : ("products.html" + route());
  }

  // One item in the primary nav, and the same item in the mobile nav.
  function inject(doc) {
    doc = doc || (root && root.document);
    if (!doc || !doc.querySelectorAll) return;
    var url = href();
    var lists = doc.querySelectorAll("nav.nav, nav.mobile-menu__nav");
    for (var i = 0; i < lists.length; i++) {
      var nav = lists[i];
      if (nav.querySelector("[data-journal-nav]")) continue;
      var a = doc.createElement("a");
      a.setAttribute("href", url);
      a.setAttribute("data-journal-nav", "");
      a.textContent = JOURNAL.navLabel;
      nav.appendChild(a);
    }
  }

  var api = { JOURNAL: JOURNAL, href: href, route: route, inject: inject };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (!root || !root.document) return;
  root.HL_JOURNAL = api;
  inject(root.document);
})(typeof window !== "undefined" ? window : null);
