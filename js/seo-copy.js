// Hotel Luxury Supply — titles, H1s, and meta descriptions.
//
// One place for the copy team. build.js reads this file, and the pages
// apply it at render time, so a wording change here is the change that ships.
//
// Titles must be 60 characters or fewer. Meta descriptions must be 155 or fewer.
// Titles use " | Hotel Luxury Supply" when the full title stays within 60 characters, and " | HL Supply" otherwise. The homepage already uses the full name.
// Leave title or description off a page to keep the wording already in the
// catalog data. h1 is the visible heading; it does not rename the product
// or the category card.
//
// inCopy is one or two sentences inserted into the page body. Link tokens
// look like {category:flip-flops|custom hotel flip-flops} and resolve to
// the real URL for the current mode (clean URL on the built site).

(function (root) {
  "use strict";

  var LIMITS = { title: 60, description: 155 };

  var COUNT_WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];

  var pages = {
    "/": {
      title: "Custom Hotel Supplies & Amenities | Hotel Luxury Supply",
      description: "Custom woven and canvas totes, slippers, flip-flops, hats, bottles and leather goods for luxury hotels and resorts, designed around your property.",
      h1: "Custom products worthy of carrying your name.",
      h1Html: "Custom products worthy of carrying <em>your</em> name.",
      inCopy: "A day at the beach is often briefed as {category:flip-flops|custom hotel flip-flops} together with the {collection:beach-club|beach club collection}, while {category:accessories|hotel guest accessories} cover the umbrella and the sunglasses, and the {guide:custom-hotel-tote-bags|custom hotel tote bags buyer's guide} sets out how the bag itself is chosen."
    },
    "/products/": {
      title: "Custom Hotel Supplies: Totes, Slippers & More | HL Supply",
      description: "Custom hotel supplies: totes and beach bags, hats, bottles, flip-flops, slippers, leather goods and accessories. MOQs and tiers shown.",
      h1: "Custom Hotel Supplies Catalog for Hotels and Resorts",
      inCopy: "It runs from {category:flip-flops|custom hotel flip-flops} and {category:accessories|hotel guest accessories} to the {collection:beach-club|beach club collection}, and the {guide:custom-hotel-tote-bags|custom hotel tote bags buyer's guide} is there when a tote program is the brief."
    },
    "/products/bags/": {
      title: "Custom Hotel Tote Bags & Resort Beach Bags | HL Supply",
      description: "Custom hotel tote bags and resort beach bags in cotton canvas, hand-woven vegan leather and stripes, embroidered with your logo. Starts at 200 units.",
      h1: "Custom Hotel Tote Bags and Resort Beach Bags",
      inCopy: "Beach clubs usually order these beside {category:flip-flops|custom hotel flip-flops} from the {collection:beach-club|beach club collection}, with {category:accessories|hotel guest accessories} in the same colors. The {guide:custom-hotel-tote-bags|custom hotel tote bags buyer's guide} covers materials, minimums, and where the embroidery sits. They are used as hotel beach bags, resort tote bags, boutique retail pieces and VIP gifts."
    },
    "/products/slippers/": {
      title: "Custom Hotel Slippers with Embroidered Logo | HL Supply",
      description: "Custom hotel and spa slippers with an embroidered logo: terry, waffle, ribbed knit and natural-fiber styles in your colors. From 1,000 pairs, quote-based.",
      h1: "Custom Hotel Slippers with Embroidered Logo"
    },
    "/products/flip-flops/": {
      description: "Custom hotel and resort flip-flops in your property colors, with logo straps and sand-print soles. Amenity and retail ready. From 500 pairs, quote-based.",
      h1: "Custom Hotel and Resort Flip-Flops with Logo"
    },
    "/products/hats/": {
      description: "Custom embroidered caps, bucket hats and trucker hats for hotels, golf clubs and beach clubs, in any color. MOQ 100 units, quote-based pricing.",
      h1: "Custom Hotel and Resort Hats with Embroidered Logo"
    },
    "/products/bottles/": {
      title: "Custom Insulated Hotel Water Bottles with Logo | HL Supply",
      description: "Custom insulated hotel water bottles, triple-wall vacuum stainless steel, 350 or 500 ml, laser-etched with your logo in your colors. MOQ 200 units.",
      h1: "Custom Insulated Hotel Water Bottles with Logo"
    },
    "/products/leather-goods/": {
      title: "Custom Leather Valet Trays for Hotel Suites | HL Supply",
      description: "Debossed vegan leather valet trays, luggage tags, tissue box covers and bathroom boxes for luxury hotel suites, in your colors. MOQ 100 units, quote-based.",
      h1: "Custom Leather Valet Trays and Suite Goods for Hotels"
    },
    "/products/accessories/": {
      h1: "Custom Hotel Guest Accessories with Logo"
    },
    "/bespoke/": {
      title: "Bespoke Hotel Products & Custom Hotel Supplies | HL Supply",
      description: "Bespoke hotel products developed from your brief: custom dimensions, materials, colors, trims, packaging and logo treatments. Start a bespoke project.",
      h1: "Bespoke Hotel Products and Custom Hotel Supplies"
    },
    "/collections/beach-club/": {
      title: "Beach Club Collection: Custom Resort Beach Bags | HL Supply",
      description: "Custom beach club goods for resorts and private clubs: beach bags and totes, sand-print flip-flops, trucker hats and mini totes in the club's colors.",
      h1: "Beach Club Collection: Custom Beach Bags and Amenities"
    },
    "/collections/spa-suite/": {
      h1: "Spa Suite Collection: Custom Hotel Spa Amenities and Retail"
    },

    "/products/bags/atelier-woven-tote/": {
      title: "Atelier Hand-Woven Vegan Leather Tote for Hotels | HL Supply",
      description: "The Atelier: a 20-inch hand-woven vegan leather tote, custom-colored with an embroidered hotel logo, for boutique retail and VIP gifts. MOQ 200.",
      h1: "The Atelier Hand-Woven Vegan Leather Tote",
      inCopy: "The {guide:custom-hotel-tote-bags|custom hotel tote bags buyer's guide} places this woven piece beside the canvas styles. The {collection:beach-club|beach club collection} is the canvas side of that brief, with {category:flip-flops|custom hotel flip-flops} for the sand and {category:accessories|hotel guest accessories} for the deck."
    },
    "/products/bags/signature-tote/": {
      title: "Canvas Hotel Tote Bag, Custom Embroidered | HL Supply"
    },
    "/products/bags/nautical-striped-tote/": {
      title: "Striped Resort Beach Tote, Custom Logo | Hotel Luxury Supply"
    },
    "/products/bags/sovereign-leather-strap-tote/": {
      title: "Canvas Tote with Leather Straps, Custom Logo | HL Supply"
    },
    "/products/bags/pavilion-squared-tote/": {
      title: "Structured Square Canvas Tote for Resorts | HL Supply"
    },
    "/products/bags/envoy-accent-tote/": {
      title: "Two-Tone Accent Canvas Tote, Custom Hotel Logo | HL Supply"
    },
    "/products/bags/petite-mini-tote/": {
      title: "Mini Canvas Tote, Custom Hotel Logo | Hotel Luxury Supply"
    },
    "/products/bags/nomad-drawstring-tote/": {
      title: "Canvas Drawstring Bag, Custom Hotel Logo | HL Supply"
    },
    "/products/slippers/cloud-fleece-slipper/": {
      title: "Terry Fleece Hotel Slippers, Custom Embroidered | HL Supply"
    },
    "/products/slippers/lattice-waffle-slipper/": {
      title: "Waffle-Weave Hotel Slippers, Custom Logo | HL Supply"
    },
    "/products/slippers/linear-ribbed-slipper/": {
      title: "Ribbed Knit Hotel Slippers, Custom Logo | HL Supply"
    },
    "/products/slippers/verdant-eco-friendly-slipper/": {
      title: "Natural-Fiber Hotel Slippers, Custom Logo | HL Supply"
    },
    "/products/flip-flops/impression-sand-print-flip-flop/": {
      title: "Sand-Print Logo Flip-Flops for Resorts | Hotel Luxury Supply"
    },
    "/products/leather-goods/concierge-valet-tray/": {
      title: "Vegan Leather Valet Tray, Custom Debossed | HL Supply"
    },
    "/products/leather-goods/estate-leather-tray/": {
      title: "Vegan Leather Serving Tray for Hotel Suites | HL Supply"
    },
    "/products/bottles/marquis-bottle/": {
      title: "Insulated Hotel Water Bottle, Laser-Etched Logo | HL Supply"
    },
    "/products/hats/riviera-bucket-hat/": {
      title: "Bucket Hat for Resorts, Custom Embroidered | HL Supply"
    },
    "/products/hats/fairway-golf-cap/": {
      title: "Golf Cap for Resorts & Clubs, Custom Logo | HL Supply"
    },
    "/products/hats/regent-classic-cap/": {
      title: "Structured Cotton Twill Cap, Custom Embroidered | HL Supply"
    },
    "/products/hats/heritage-dad-hat/": {
      title: "Washed Cotton Dad Hat for Resorts, Custom Logo | HL Supply"
    },
    "/products/hats/aero-sports-cap/": {
      title: "Performance Sports Cap for Hotels, Custom Logo | HL Supply"
    },
    "/products/hats/summit-trucker-hat/": {
      title: "Mesh-Back Trucker Hat for Resorts, Custom Logo | HL Supply"
    },
    "/products/bottles/aura-bottle/": {
      title: "Insulated Stainless Steel Bottle with Flush Lid | HL Supply"
    },
    "/products/bottles/vanguard-bottle/": {
      title: "Rugged Insulated Hotel Bottle with Swing Handle | HL Supply"
    },
    "/products/bottles/lumiere-bottle/": {
      title: "Slim Insulated Travel Bottle with Wrist Strap | HL Supply"
    },
    "/products/flip-flops/essential-flip-flop/": {
      title: "High-Density Foam Hotel Flip-Flops, Footbed Logo | HL Supply"
    },
    "/products/flip-flops/signature-flip-flop/": {
      title: "Soft-Strap Flip-Flops, Dual Logo Placement | HL Supply"
    },
    "/products/flip-flops/canvas-flip-flop/": {
      title: "Printed Canvas Footbed Flip-Flops for Resorts | HL Supply"
    },
    "/products/leather-goods/wayfarer-luggage-tag/": {
      title: "Vegan Leather Luggage Tag, Custom Debossed | HL Supply"
    },
    "/products/leather-goods/link-cable-snap/": {
      title: "Vegan Leather Cable Organizer, Custom Debossed | HL Supply"
    },
    "/products/leather-goods/hideaway-tissue-box-cover/": {
      title: "Vegan Leather Tissue Box Cover, Custom Debossed | HL Supply"
    },
    "/products/leather-goods/vanity-bathroom-box/": {
      title: "Vegan Leather Bathroom Storage Box for Suites | HL Supply"
    },
    "/products/accessories/pilot-aviator-sunglasses/": {
      title: "Polarized Aviator Sunglasses, Laser-Etched Logo | HL Supply"
    },
    "/products/accessories/icon-classic-sunglasses/": {
      title: "Classic Acetate Sunglasses, Laser-Etched Logo | HL Supply"
    },
    "/products/accessories/avant-modern-sunglasses/": {
      title: "Matte Acetate Sunglasses, Laser-Etched Logo | HL Supply"
    },
    "/products/accessories/canopy-premium-umbrella/": {
      title: "Windproof Hotel Umbrella with Wood Grip | HL Supply"
    },
    "/products/accessories/clarity-lens-cloth/": {
      title: "Microfiber Lens Cloth with Travel Pouch | HL Supply"
    },
    "/products/accessories/solace-sleeping-mask/": {
      title: "Light-Blocking Sleep Mask, Custom Embroidered | HL Supply"
    },
    "/products/accessories/zenith-yoga-mat/": {
      title: "Extra-Thick Non-Slip Yoga Mat, Laser-Etched Logo | HL Supply"
    }
  };

  function categoryCountHeading(n) {
    var word = COUNT_WORDS[n] || String(n);
    var noun = n === 1 ? "category" : "categories";
    return word + " " + noun + " of starting points. Nothing here is finished until it is yours.";
  }

  function escapeText(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function routeFor(kind, slug) {
    if (kind === "category") return "#/products/" + slug;
    if (kind === "guide") return "#/guides/" + slug;
    if (kind === "collection") return "#/collections/" + slug;
    return "#/" + slug;
  }

  // Turn {kind:slug|anchor} tokens into anchors. Uses HLRoutes when the page
  // has loaded it, so static builds emit clean URLs and the SPA emits hash routes.
  function expand(template) {
    var routes = root && root.HLRoutes;
    return String(template || "").replace(/\{(category|guide|collection|page):([a-z0-9-]+)\|([^}]+)\}/g, function (_, kind, slug, text) {
      var route = routeFor(kind, slug);
      var href = routes ? routes.href(route) : ("products.html" + route);
      return '<a href="' + escapeText(href) + '">' + escapeText(text) + "</a>";
    });
  }

  function applyToCatalog(cats, prods, cols) {
    (cats || []).forEach(function (c) {
      var page = pages["/products/" + c.slug + "/"];
      if (!page) return;
      if (page.title) c.metaTitle = page.title;
      if (page.description) c.metaDescription = page.description;
      if (page.h1) c.h1 = page.h1;
    });
    (prods || []).forEach(function (p) {
      var page = pages["/products/" + p.category + "/" + p.slug + "/"];
      if (!page) return;
      if (page.title) p.metaTitle = page.title;
      if (page.description) p.metaDescription = page.description;
      if (page.h1) p.h1 = page.h1;
    });
    (cols || []).forEach(function (c) {
      var page = pages["/collections/" + c.slug + "/"];
      if (!page) return;
      if (page.title) c.metaTitle = page.title;
      if (page.description) c.metaDescription = page.description;
      if (page.h1) c.h1 = page.h1;
    });
  }

  function applyHome(doc) {
    var page = pages["/"];
    if (!page || !doc || !doc.querySelector) return;
    var h1 = doc.querySelector(".hero h1");
    if (h1 && page.h1Html) h1.innerHTML = page.h1Html;
    else if (h1 && page.h1) h1.textContent = page.h1;
    var staleTagline = doc.querySelector(".hero__tagline");
    if (staleTagline) staleTagline.remove();
    var host = doc.querySelector(".statement__copy");
    if (host && page.inCopy && !host.querySelector("[data-seo-links]")) {
      host.insertAdjacentHTML("beforeend", ' <span data-seo-links>' + expand(page.inCopy) + "</span>");
    }
  }

  var api = {
    pages: pages,
    limits: LIMITS,
    categoryCountHeading: categoryCountHeading,
    expand: expand,
    applyToCatalog: applyToCatalog,
    applyHome: applyHome
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (!root || !root.document) return;
  root.HL_SEO_COPY = api;
  api.applyToCatalog(root.HL_CATEGORIES, root.HL_PRODUCTS, root.HL_COLLECTIONS);
  api.applyHome(root.document);
})(typeof window !== "undefined" ? window : null);
