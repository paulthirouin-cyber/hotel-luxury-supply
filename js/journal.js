// The Turndown — the hub's name, subtitle, slug, RSS title, and document
// title. The footer link in index.html and products.html repeats navLabel
// with the same hash route as the other footer links. The build rewrites
// that route to /journal/.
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

  var api = { JOURNAL: JOURNAL };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (!root || !root.document) return;
  root.HL_JOURNAL = api;
})(typeof window !== "undefined" ? window : null);
