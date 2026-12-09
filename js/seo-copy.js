// Hotel Luxury Supply — titles, H1s, and meta descriptions.
//
// One place for the copy team. build.js reads this file, and the pages
// apply it at render time, so a wording change here is the change that ships.
//
// Titles must be 60 characters or fewer. Meta descriptions must be 155 or fewer.
// Every title ends with " | Hotel Luxury Supply". Shorten the wording in front of
// that suffix so the full title stays within 60 characters.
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
      title: "Custom Hotel Supplies: Totes & More | Hotel Luxury Supply",
      description: "Custom hotel supplies: totes and beach bags, hats, bottles, flip-flops, slippers, leather goods and accessories. MOQs and tiers shown.",
      h1: "Custom Hotel Supplies Catalog for Hotels and Resorts",
      inCopy: "It runs from {category:flip-flops|custom hotel flip-flops} and {category:accessories|hotel guest accessories} to the {collection:beach-club|beach club collection}, and the {guide:custom-hotel-tote-bags|custom hotel tote bags buyer's guide} is there when a tote program is the brief."
    },
    "/products/bags/": {
      title: "Custom Hotel Tote Bags & Beach Bags | Hotel Luxury Supply",
      description: "Custom hotel tote bags and resort beach bags in cotton canvas, hand-woven vegan leather and stripes, with your logo. Starts at 200 units.",
      h1: "Custom Hotel Tote Bags and Resort Beach Bags",
      inCopy: "Beach clubs usually order these beside {category:flip-flops|custom hotel flip-flops} from the {collection:beach-club|beach club collection}, with {category:accessories|hotel guest accessories} in the same colors. The {guide:custom-hotel-tote-bags|custom hotel tote bags buyer's guide} covers materials, minimums, and how the logo is applied. They are used as hotel beach bags, resort tote bags, boutique retail pieces and VIP gifts."
    },
    "/products/slippers/": {
      title: "Custom Hotel Slippers with Logo | Hotel Luxury Supply",
      description: "Custom hotel and spa slippers with an embroidered logo: terry, waffle, ribbed knit and linen on a cork sole in your colors. From 1,000 pairs, quote-based.",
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
      title: "Custom Hotel Water Bottles with Logo | Hotel Luxury Supply",
      description: "Custom insulated hotel water bottles, triple-wall vacuum stainless steel, 350 or 500 ml, laser-etched with your logo in your colors. MOQ 200 units.",
      h1: "Custom Insulated Hotel Water Bottles with Logo"
    },
    "/products/leather-goods/": {
      title: "Custom Hotel Leather Goods | Hotel Luxury Supply",
      description: "Debossed vegan leather valet trays, luggage tags, tissue box covers and bathroom boxes for luxury hotel suites, in your colors. MOQ 100 units, quote-based.",
      h1: "Custom Leather Valet Trays and Suite Goods for Hotels"
    },
    "/products/accessories/": {
      h1: "Custom Hotel Guest Accessories with Logo"
    },
    "/bespoke/": {
      title: "Bespoke Hotel Products & Supplies | Hotel Luxury Supply",
      description: "Bespoke hotel products developed from your brief: custom dimensions, materials, colors, trims, packaging and logo treatments. Start a bespoke project.",
      h1: "Bespoke Hotel Products and Custom Hotel Supplies"
    },
    "/collections/beach-club/": {
      title: "Beach Club Amenities for Resorts | Hotel Luxury Supply",
      description: "Coordinated beach club amenities for resorts and private clubs: sand-print flip-flops, trucker hats, totes and mini totes in your club\u2019s colors.",
      h1: "Beach Club Amenities and Merchandise in Your Club\u2019s Colors",
      bagsCaption: "The drawstring tote and the mini tote are resort beach bags."
    },
    "/collections/spa-suite/": {
      h1: "Spa Suite Collection: Custom Hotel Spa Amenities and Retail"
    },

    "/products/bags/atelier-woven-tote/": {
      title: "Atelier Hand-Woven Vegan Leather Tote | Hotel Luxury Supply",
      description: "The Atelier: a 20-inch hand-woven vegan leather tote, custom-colored, with a screen-printed logo patch, for boutique retail and VIP gifts. MOQ 200.",
      h1: "The Atelier Hand-Woven Vegan Leather Tote",
      inCopy: "The {guide:custom-hotel-tote-bags|custom hotel tote bags buyer's guide} places this woven piece beside the canvas styles. The {collection:beach-club|beach club collection} is the canvas side of that brief, with {category:flip-flops|custom hotel flip-flops} for the sand and {category:accessories|hotel guest accessories} for the deck."
    },
    "/products/bags/signature-tote/": {
      title: "Custom Canvas Tote Bags for Hotels | Hotel Luxury Supply",
      description: "The Signature is the tote in its plainest form: classic cotton canvas, your color and your logo. It is the bag a property hands over at arrival."
    },
    "/products/bags/nautical-striped-tote/": {
      title: "Striped Resort Beach Tote, Custom Logo | Hotel Luxury Supply",
      description: "The Nautical takes the stripe from the umbrellas and the cabana curtains and puts it on sturdy cotton canvas. From 200 units."
    },
    "/products/bags/sovereign-leather-strap-tote/": {
      title: "Canvas Tote with Leather Straps | Hotel Luxury Supply",
      description: "The Sovereign pairs a 100% cotton canvas body with genuine leather straps that darken and soften with use. From 200 units."
    },
    "/products/bags/pavilion-squared-tote/": {
      title: "Structured Square Canvas Tote | Hotel Luxury Supply"
    },
    "/products/bags/envoy-accent-tote/": {
      title: "Two-Tone Accent Canvas Tote | Hotel Luxury Supply",
      description: "The Envoy is a clean cotton canvas tote drawn in two colors: the body in one, the straps and trim in another. From 200 units."
    },
    "/products/bags/petite-mini-tote/": {
      title: "Mini Canvas Tote, Custom Hotel Logo | Hotel Luxury Supply",
      description: "The Petite is the small canvas tote for the things a guest actually carries: a phone, sunglasses, a room key. From 200 units."
    },
    "/products/bags/nomad-drawstring-tote/": {
      title: "Custom Canvas Drawstring Bag | Hotel Luxury Supply",
      description: "The Nomad is a soft, breathable canvas drawstring bag. In your color, for the gym, the spa, and the trail. From 200 units."
    },
    "/products/slippers/cloud-fleece-slipper/": {
      title: "Terry Fleece Hotel Slippers | Hotel Luxury Supply"
    },
    "/products/slippers/lattice-waffle-slipper/": {
      title: "Waffle-Weave Hotel Slippers | Hotel Luxury Supply"
    },
    "/products/slippers/linear-ribbed-slipper/": {
      title: "Ribbed Knit Hotel Slippers | Hotel Luxury Supply",
      description: "The Linear is a ribbed knit slipper with a cushioned footbed and a more tailored line than terry. Embroidered, from 1,000 pairs."
    },
    "/products/slippers/verdant-eco-friendly-slipper/": {
      title: "Linen and Cork Hotel Slippers | Hotel Luxury Supply",
      description: "The Verdant is a closed-toe slipper with a linen upper on a cork sole. In your color, with your hotel's name embroidered, from 1,000 pairs."
    },
    "/products/flip-flops/impression-sand-print-flip-flop/": {
      title: "Sand-Print Logo Flip-Flops for Resorts | Hotel Luxury Supply",
      description: "The Impression carries your mark in reverse on a custom-molded outsole, so every step leaves it in the sand. A high-rebound sole, from 500 units."
    },
    "/products/leather-goods/concierge-valet-tray/": {
      title: "Debossed Vegan Leather Valet Tray | Hotel Luxury Supply",
      description: "The Concierge is a collapsible valet tray in premium vegan leather, with hand-finished edges and snap corners. From 100 units."
    },
    "/products/leather-goods/estate-leather-tray/": {
      title: "Vegan Leather Serving Tray | Hotel Luxury Supply"
    },
    "/products/bottles/marquis-bottle/": {
      title: "Laser-Etched Hotel Water Bottle | Hotel Luxury Supply"
    },
    "/products/hats/riviera-bucket-hat/": {
      title: "Embroidered Resort Bucket Hat | Hotel Luxury Supply",
      description: "The Riviera is a relaxed-crown bucket hat in premium cotton twill with a wide brim. Embroidered in the club\u2019s color. From 100 units."
    },
    "/products/hats/fairway-golf-cap/": {
      title: "Custom Golf Cap for Resorts | Hotel Luxury Supply"
    },
    "/products/hats/regent-classic-cap/": {
      title: "Structured Cotton Twill Cap | Hotel Luxury Supply",
      description: "The Regent is a structured six-panel cap in cotton twill with a brass buckle closure. Any color, with an embroidered mark. From 100 units."
    },
    "/products/hats/heritage-dad-hat/": {
      title: "Custom Washed Cotton Dad Hat | Hotel Luxury Supply",
      description: "The Heritage is an unstructured cap in washed cotton twill with a curved brim and an antique metal clasp. Embroidered, from 100 units."
    },
    "/products/hats/aero-sports-cap/": {
      title: "Custom Performance Sports Cap | Hotel Luxury Supply",
      description: "The Aero is a lightweight cap in moisture-wicking performance fabric with a flexible fit. For the court, the run, and the morning class. From 100 units."
    },
    "/products/hats/summit-trucker-hat/": {
      title: "Custom Mesh-Back Trucker Hat | Hotel Luxury Supply",
      description: "The Summit pairs a structured cotton front crown with breathable mesh backing and an adjustable snap. Embroidered, in any color pairing. From 100 units."
    },
    "/products/bottles/aura-bottle/": {
      title: "Stainless Bottle with Flush Lid | Hotel Luxury Supply"
    },
    "/products/bottles/vanguard-bottle/": {
      title: "Hotel Bottle with Swing Handle | Hotel Luxury Supply"
    },
    "/products/bottles/lumiere-bottle/": {
      title: "Travel Bottle with Wrist Strap | Hotel Luxury Supply",
      description: "The Lumi\u00e8re is a slim travel bottle in vacuum-insulated stainless steel with an accent wrist strap, in 350 ml or 500 ml. Laser-etched. From 200 units."
    },
    "/products/flip-flops/essential-flip-flop/": {
      title: "Hotel Flip-Flops with Footbed Logo | Hotel Luxury Supply"
    },
    "/products/flip-flops/signature-flip-flop/": {
      title: "Soft-Strap Flip-Flops, Dual Logo | Hotel Luxury Supply"
    },
    "/products/flip-flops/canvas-flip-flop/": {
      title: "Printed Canvas Footbed Flip-Flops | Hotel Luxury Supply",
      description: "The Canvas has a printed canvas footbed on a premium sole, for a stripe, a tile, or a drawing of the property. Fade-resistant. From 500 units."
    },
    "/products/leather-goods/wayfarer-luggage-tag/": {
      title: "Debossed Vegan Leather Luggage Tag | Hotel Luxury Supply",
      description: "The Wayfarer is a vegan leather luggage tag with a privacy flap, a stainless buckle, and reinforced stitching. Debossed in your color. From 100 units."
    },
    "/products/leather-goods/link-cable-snap/": {
      title: "Debossed Vegan Leather Cable Snap | Hotel Luxury Supply",
      description: "The Link is a folded vegan leather snap with a soft-touch interior that keeps a charging cable coiled on the desk. Debossed in your color. From 100 units."
    },
    "/products/leather-goods/hideaway-tissue-box-cover/": {
      title: "Vegan Leather Tissue Box Cover | Hotel Luxury Supply"
    },
    "/products/leather-goods/vanity-bathroom-box/": {
      title: "Vegan Leather Bathroom Storage Box | Hotel Luxury Supply",
      description: "The Vanity is a lidded box in moisture-resistant vegan leather with a plush lining, for a bathroom counter or a treatment ledge. Debossed. From 100 units."
    },
    "/products/accessories/pilot-aviator-sunglasses/": {
      title: "Polarized Aviator Sunglasses | Hotel Luxury Supply"
    },
    "/products/accessories/icon-classic-sunglasses/": {
      title: "Classic Acetate Sunglasses | Hotel Luxury Supply",
      description: "The Icon is the classic acetate frame with integrated nose pads, the shape that suits almost everyone. Laser-etched, from 250 units."
    },
    "/products/accessories/avant-modern-sunglasses/": {
      title: "Matte Acetate Sunglasses | Hotel Luxury Supply",
      description: "The Avant is a matte acetate frame with scratch-resistant lenses and a sharper, more contemporary profile. Laser-etched, from 250 units."
    },
    "/products/accessories/canopy-premium-umbrella/": {
      title: "Hotel Umbrella with Wood Grip | Hotel Luxury Supply"
    },
    "/products/accessories/clarity-lens-cloth/": {
      title: "Microfiber Lens Cloth & Pouch | Hotel Luxury Supply"
    },
    "/products/accessories/solace-sleeping-mask/": {
      title: "Embroidered Light-Blocking Sleep Mask | Hotel Luxury Supply",
      description: "The Solace is a plush, light-blocking sleep mask with an adjustable silk strap, embroidered in the suite\u2019s color. From 250 units."
    },
    "/products/accessories/zenith-yoga-mat/": {
      title: "Extra-Thick Non-Slip Yoga Mat | Hotel Luxury Supply",
      description: "The Zenith is an extra-thick, non-slip yoga mat, laser-etched with your mark. It unrolls in the suite, the studio, and on the terrace. From 100 units."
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
      if (page.bagsCaption) c.bagsCaption = page.bagsCaption;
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
