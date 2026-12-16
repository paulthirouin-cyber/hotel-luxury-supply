// Hotel Luxury Supply — SEO artefacts generated at build time (Phase 2).
// JSON-LD graphs per page type, sitemap.xml, robots.txt, llms.txt.
// Rule: never emit data we do not have. Product offers are AggregateOffer
// nodes built from the quantity-tier prices already shown on the page,
// including price, priceCurrency, availability and url. A product with no
// published price gets no Product node. No review and no aggregateRating:
// none are published.

const SITE = "https://hotelluxurysupply.com";
const ORG_ID = SITE + "/#organization";
const SITE_ID = SITE + "/#website";

const ORG = {
  "@type": "Organization",
  "@id": ORG_ID,
  name: "Hotel Luxury Supply",
  legalName: "HL Supply LLC",
  url: SITE + "/",
  description: "Bespoke product design and supply for luxury hospitality: custom products for hotels, resorts, private clubs, spas, and destination events.",
  email: "info@hotelluxurysupply.com",
  logo: { "@type": "ImageObject", url: SITE + "/assets/icons/icon-512.png", width: 512, height: 512 },
  image: SITE + "/assets/icons/icon-512.png",
  telephone: "+1-302-203-9882",
  address: { "@type": "PostalAddress", streetAddress: "24a Trolley Sq. Unit #4143", addressLocality: "Wilmington", addressRegion: "DE", postalCode: "19806", addressCountry: "US" },
  contactPoint: [{
    "@type": "ContactPoint",
    contactType: "sales",
    email: "info@hotelluxurysupply.com",
    telephone: "+1-302-203-9882",
    availableLanguage: ["English"]
  }],
  knowsAbout: ["custom hotel amenities", "branded resort merchandise", "bespoke hospitality products", "embroidery", "debossing", "laser etching"]
};

const WEBSITE = {
  "@type": "WebSite",
  "@id": SITE_ID,
  url: SITE + "/",
  name: "Hotel Luxury Supply",
  publisher: { "@id": ORG_ID },
  inLanguage: "en"
};

function abs(p) { return SITE + "/" + String(p).replace(/^\/+/, ""); }

function breadcrumb(items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: SITE + it.path
    }))
  };
}

function faqPage(faqs) {
  if (!faqs || !faqs.length) return null;
  return {
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a }
    }))
  };
}

function webPage(meta, extra) {
  return Object.assign({
    "@type": "WebPage",
    "@id": SITE + meta.path + "#webpage",
    url: SITE + meta.path,
    name: meta.title,
    description: meta.description,
    isPartOf: { "@id": SITE_ID },
    about: { "@id": ORG_ID },
    inLanguage: "en"
  }, extra || {});
}

function graph(nodes) {
  return { "@context": "https://schema.org", "@graph": [ORG, WEBSITE].concat(nodes.filter(Boolean)) };
}

/* ---------------- per page type ---------------- */

function homeLd(meta) {
  return graph([webPage(meta)]);
}

function landingLd(meta, CATS) {
  return graph([
    webPage(meta, {
      "@type": "CollectionPage",
      mainEntity: {
        "@type": "ItemList",
        name: "Hotel Luxury Supply product categories",
        numberOfItems: CATS.length,
        itemListElement: CATS.map((c, i) => ({
          "@type": "ListItem", position: i + 1, name: c.name, url: SITE + "/products/" + c.slug + "/"
        }))
      }
    }),
    breadcrumb([{ name: "Home", path: "/" }, { name: "Products", path: "/products/" }])
  ]);
}

function categoryLd(meta, cat, prods) {
  return graph([
    webPage(meta, {
      "@type": "CollectionPage",
      primaryImageOfPage: cat.image ? { "@type": "ImageObject", url: abs(cat.image) } : undefined,
      mainEntity: {
        "@type": "ItemList",
        name: cat.name,
        numberOfItems: prods.length,
        itemListElement: prods.map((p, i) => ({
          "@type": "ListItem", position: i + 1, name: p.name, url: SITE + "/products/" + p.category + "/" + p.slug + "/"
        }))
      }
    }),
    breadcrumb([{ name: "Home", path: "/" }, { name: "Products", path: "/products/" }, { name: cat.name, path: "/products/" + cat.slug + "/" }]),
    faqPage(cat.faqs)
  ]);
}

// Visible quantity-tier unit prices only. A product with no numeric tier
// price gets no offer, and its page then carries no Product node, so a
// Product is never published without a price.
//
// price is the unit price at the minimum published quantity (the "From"
// price the page leads with). lowPrice and highPrice are the cheapest and
// dearest published unit prices. Each tier is also its own Offer, with the
// quantity printed on that tier. Nothing here is a price the page does not show.
//
// availability is https://schema.org/OnlineOnly: the pieces are offered
// through the site, not from a store and not from warehouse stock.
//
// Lead time is a production figure (20 to 30 days, or about 60 days for a
// woven tote), not a carrier transit time. It is stated on the Product as a
// PropertyValue that matches the spec row, and on the AggregateOffer as
// deliveryLeadTime. shippingDetails is omitted: Google's merchant listing
// requires shippingRate and shippingDestination inside OfferShippingDetails,
// and this catalog does not publish a freight rate or a single destination
// (shipping is quoted per destination). An incomplete shippingDetails node
// would make the offer ineligible for that enhancement.
const OFFER_AVAILABILITY = "https://schema.org/OnlineOnly";

function aggregateOffer(p, pageUrl) {
  const priced = (p.tiers || []).filter((t) => typeof t.price === "number");
  if (!priced.length) return null;
  const prices = priced.map((t) => t.price);
  const entry = priced[0];
  const unitText = p.unitLabel || "units";
  const tierOffer = (t) => {
    const node = {
      "@type": "Offer",
      priceCurrency: "USD",
      price: t.price,
      availability: OFFER_AVAILABILITY,
      eligibleQuantity: { "@type": "QuantitativeValue", value: t.qty, unitText: unitText }
    };
    if (pageUrl) node.url = pageUrl;
    return node;
  };
  const offer = {
    "@type": "AggregateOffer",
    priceCurrency: "USD",
    price: entry.price,
    lowPrice: Math.min.apply(null, prices),
    highPrice: Math.max.apply(null, prices),
    offerCount: priced.length,
    availability: OFFER_AVAILABILITY,
    eligibleQuantity: { "@type": "QuantitativeValue", minValue: entry.qty, unitText: unitText },
    offers: priced.map(tierOffer)
  };
  if (pageUrl) offer.url = pageUrl;
  const days = leadTimeDays(p);
  if (days) {
    offer.deliveryLeadTime = {
      "@type": "QuantitativeValue",
      minValue: days.minValue,
      maxValue: days.maxValue,
      unitCode: "DAY"
    };
  }
  return offer;
}

function leadTimeDays(p) {
  const spec = (p.specifications || []).find((x) => x.label === "Lead time");
  const value = spec ? spec.value : "";
  if (value === "About 60 days") return { minValue: 60, maxValue: 60 };
  if (value === "20 to 30 days") return { minValue: 20, maxValue: 30 };
  return null;
}

function leadTimeProperty(p) {
  const spec = (p.specifications || []).find((x) => x.label === "Lead time");
  if (!spec) return null;
  const days = leadTimeDays(p);
  const prop = { "@type": "PropertyValue", name: "Lead time", value: spec.value };
  if (days) {
    prop.minValue = days.minValue;
    prop.maxValue = days.maxValue;
    prop.unitCode = "DAY";
    prop.unitText = "days";
  }
  return prop;
}

function productLd(meta, p, cat) {
  const crumbs = breadcrumb([
    { name: "Home", path: "/" }, { name: "Products", path: "/products/" },
    { name: cat ? cat.name : p.category, path: "/products/" + p.category + "/" },
    { name: p.name, path: meta.path }
  ]);
  const offer = aggregateOffer(p, SITE + meta.path);
  // A Product with no offers, review, or aggregateRating is rejected by
  // Search Console. Unpublished prices are not invented, and no review is
  // published, so the Product node is omitted.
  if (!offer) return graph([webPage(meta, { "@type": "ItemPage" }), crumbs]);
  const spec = (label) => { const s = (p.specifications || []).find((x) => x.label === label); return s ? s.value : null; };
  const moq = p.moq != null ? p.moq : (p.tiers && p.tiers[0] ? p.tiers[0].qty : null);
  const product = {
    "@type": "Product",
    "@id": SITE + meta.path + "#product",
    name: p.name,
    sku: p.ref,
    mpn: p.ref,
    url: SITE + meta.path,
    image: p.image ? abs(p.image) : undefined,
    description: p.description,
    brand: { "@type": "Brand", name: "Hotel Luxury Supply" },
    category: cat ? cat.name : p.category,
    material: spec("Material") || undefined,
    audience: { "@type": "BusinessAudience", audienceType: "Luxury hotels, resorts, private clubs, spas, and destination events" },
    additionalProperty: [
      moq ? { "@type": "PropertyValue", name: "Minimum order quantity", value: moq, unitText: p.unitLabel } : null,
      { "@type": "PropertyValue", name: "Customization", value: (p.customization || []).join(", ") },
      spec("Dimensions") ? { "@type": "PropertyValue", name: "Dimensions", value: spec("Dimensions") } : null,
      leadTimeProperty(p),
      p.quoteAboveMax && p.tiers && p.tiers.length
        ? { "@type": "PropertyValue", name: "Pricing above the last published tier", value: "Above " + Number(p.tiers[p.tiers.length - 1].qty).toLocaleString("en-US") + ": quoted on request" }
        : null
    ].filter(Boolean),
    offers: offer
  };
  return graph([
    webPage(meta, { "@type": "ItemPage", mainEntity: { "@id": product["@id"] } }),
    product,
    crumbs
  ]);
}

function collectionsIndexLd(meta, COLS) {
  return graph([
    webPage(meta, {
      "@type": "CollectionPage",
      mainEntity: {
        "@type": "ItemList",
        name: "Hotel Luxury Supply collections",
        numberOfItems: COLS.length,
        itemListElement: COLS.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.title, url: SITE + "/collections/" + c.slug + "/" }))
      }
    }),
    breadcrumb([{ name: "Home", path: "/" }, { name: "Collections", path: "/collections/" }])
  ]);
}

function collectionLd(meta, col, prods) {
  return graph([
    webPage(meta, {
      "@type": "CollectionPage",
      primaryImageOfPage: col.image ? { "@type": "ImageObject", url: abs(col.image) } : undefined,
      mainEntity: {
        "@type": "ItemList",
        name: col.slug === "beach-club" && col.h1 ? col.h1 : col.title,
        numberOfItems: prods.length,
        itemListElement: prods.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: SITE + "/products/" + p.category + "/" + p.slug + "/" }))
      }
    }),
    breadcrumb([{ name: "Home", path: "/" }, { name: "Collections", path: "/collections/" }, { name: col.name, path: "/collections/" + col.slug + "/" }])
  ]);
}

function bespokeLd(meta, faqs) {
  return graph([
    webPage(meta),
    breadcrumb([{ name: "Home", path: "/" }, { name: "Bespoke Design Studio", path: "/bespoke/" }]),
    faqPage(faqs)
  ]);
}

function articleLd(meta, guide) {
  const article = {
    "@type": "Article",
    "@id": SITE + meta.path + "#article",
    headline: guide.meta.title,
    description: meta.description,
    url: SITE + meta.path,
    mainEntityOfPage: { "@id": SITE + meta.path + "#webpage" },
    image: guide.category && guide.category.image ? abs(guide.category.image) : (meta.image ? abs(meta.image) : undefined),
    datePublished: guide.meta.published,
    dateModified: guide.meta.updated || guide.meta.published,
    author: { "@id": ORG_ID },
    publisher: { "@id": ORG_ID },
    articleSection: guide.category ? guide.category.name : (guide.meta.type === "usecase" ? "Programs" : "Guides"),
    wordCount: guide.words,
    keywords: (meta.keywords || []).join(", "),
    inLanguage: "en",
    about: guide.category ? { "@type": "Thing", name: "Custom " + guide.category.name.toLowerCase() + " for hotels" } : undefined
  };
  return graph([
    webPage(meta, { mainEntity: { "@id": article["@id"] } }),
    article,
    breadcrumb([{ name: "Home", path: "/" }, guide.root || { name: "Guides", path: "/guides/" }, { name: guide.meta.title.replace(/: The Complete Buyer.s Guide$/, "").replace(/:.*$/, ""), path: meta.path }]),
    faqPage(guide.faqs)
  ]);
}

function glossaryLd(meta, glossary) {
  return graph([
    webPage(meta, {
      datePublished: glossary.published,
      dateModified: glossary.updated || glossary.published,
      mainEntity: {
        "@type": "DefinedTermSet",
        "@id": SITE + meta.path + "#terms",
        name: glossary.title,
        hasDefinedTerm: glossary.terms.map((t) => ({
          "@type": "DefinedTerm", name: t.term, description: t.definition, url: SITE + meta.path + "#" + t.slug, inDefinedTermSet: SITE + meta.path + "#terms"
        }))
      }
    }),
    breadcrumb([{ name: "Home", path: "/" }, { name: "Guides", path: "/guides/" }, { name: "Glossary", path: meta.path }])
  ]);
}

function pageLd(meta, type, crumb) {
  return graph([
    webPage(meta, type && type !== "WebPage" ? { "@type": type } : {}),
    breadcrumb([{ name: "Home", path: "/" }, { name: crumb || meta.title, path: meta.path }])
  ]);
}

function simpleLd(meta) {
  return graph([webPage(meta)]);
}

function pricingLd(meta, faqs, products) {
  return graph([
    webPage(meta, {
      "@type": "CollectionPage",
      mainEntity: {
        "@type": "ItemList",
        name: "Hotel Luxury Supply price and MOQ matrix",
        numberOfItems: products.length,
        itemListElement: products.map((p, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: p.name,
          url: SITE + "/specs/" + p.slug + "/"
        }))
      }
    }),
    {
      "@type": "DataDownload",
      name: "Hotel Luxury Supply pricing matrix",
      encodingFormat: "text/csv",
      contentUrl: SITE + "/pricing/hls-pricing-matrix.csv"
    },
    breadcrumb([{ name: "Home", path: "/" }, { name: "Price matrix", path: "/pricing/" }]),
    faqPage(faqs)
  ]);
}

function procurementLd(meta) {
  const vendor = SITE + "/procurement/#vendor";
  return graph([
    webPage(meta, { "@type": "ContactPage", mainEntity: { "@id": vendor } }),
    {
      "@type": "Organization",
      "@id": vendor,
      name: "Hotel Luxury Supply",
      legalName: "HL Supply LLC",
      url: SITE + "/",
      email: "info@hotelluxurysupply.com",
      telephone: "+1-302-203-9882",
      address: ORG.address,
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "sales",
        name: "Ramzi Ali",
        description: "Sales Manager",
        email: "info@hotelluxurysupply.com",
        telephone: "+1-302-203-9882",
        availableLanguage: ["English"]
      }
    },
    breadcrumb([{ name: "Home", path: "/" }, { name: "Procurement", path: "/procurement/" }])
  ]);
}

function programLd(meta, products) {
  return graph([
    webPage(meta, {
      "@type": "CollectionPage",
      mainEntity: {
        "@type": "ItemList",
        name: "Summer pool and beach set",
        numberOfItems: products.length,
        itemListElement: products.map((p, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: p.name,
          url: SITE + "/products/" + p.category + "/" + p.slug + "/"
        }))
      }
    }),
    breadcrumb([{ name: "Home", path: "/" }, { name: "Summer pool and beach", path: meta.path }])
  ]);
}

function specLd(meta, p, facts, cat) {
  const productPath = "/products/" + p.category + "/" + p.slug + "/";
  const product = {
    "@type": "Product",
    "@id": SITE + meta.path + "#spec",
    name: p.name,
    sku: p.ref,
    mpn: p.ref,
    url: SITE + productPath,
    description: facts.description,
    brand: { "@type": "Brand", name: "Hotel Luxury Supply" },
    category: cat ? cat.name : p.category,
    material: facts.material || undefined,
    image: p.image ? abs(p.image) : undefined,
    audience: { "@type": "BusinessAudience", audienceType: "Luxury hotels, resorts, private clubs, spas, and destination events" },
    additionalProperty: facts.properties
  };
  const offer = aggregateOffer(p, SITE + productPath);
  if (offer) product.offers = offer;
  return graph([
    webPage(meta, { "@type": "ItemPage", mainEntity: { "@id": product["@id"] } }),
    product,
    breadcrumb([
      { name: "Home", path: "/" },
      { name: "Price matrix", path: "/pricing/" },
      { name: p.ref, path: meta.path }
    ])
  ]);
}

function orgAuthor() {
  return { "@type": "Organization", "@id": ORG_ID, name: "Hotel Luxury Supply", url: SITE + "/", logo: ORG.logo };
}

function postingNode(post) {
  return {
    "@type": "BlogPosting",
    "@id": SITE + post.path + "#post",
    headline: post.title,
    description: post.description,
    url: SITE + post.path,
    datePublished: post.datePublished || post.publishDate,
    dateModified: post.dateModified || (post.updated && post.updated > post.publishDate ? post.updated : post.publishDate),
    keywords: (post.tags || []).join(", ") || undefined,
    image: post.imageAbs ? { "@type": "ImageObject", url: abs(post.imageAbs), width: post.width, height: post.height } : undefined,
    author: orgAuthor(),
    publisher: orgAuthor(),
    articleSection: post.category,
    inLanguage: "en"
  };
}

// Hub: a Blog of the published notes, plus an ItemList of the same URLs.
function blogIndexLd(meta, journal, posts) {
  const notes = posts || [];
  return graph([
    webPage(meta, {
      "@type": "Blog",
      "@id": SITE + journal.slug + "#blog",
      name: journal.name,
      description: journal.subtitle,
      publisher: { "@id": ORG_ID },
      blogPost: notes.map(postingNode)
    }),
    {
      "@type": "ItemList",
      "@id": SITE + journal.slug + "#list",
      name: journal.name,
      numberOfItems: notes.length,
      itemListElement: notes.map((p, i) => ({
        "@type": "ListItem", position: i + 1, name: p.title, url: SITE + p.path
      }))
    },
    breadcrumb([{ name: "Home", path: "/" }, { name: journal.name, path: journal.slug }])
  ]);
}

function blogPostLd(meta, post, journal) {
  const posting = postingNode(post);
  posting.mainEntityOfPage = { "@type": "WebPage", "@id": SITE + meta.path + "#webpage" };
  return graph([
    webPage(meta, { mainEntity: { "@id": posting["@id"] } }),
    posting,
    breadcrumb([
      { name: "Home", path: "/" },
      { name: journal.name, path: journal.slug },
      { name: post.title, path: meta.path }
    ])
  ]);
}

/* ---------------- site files ---------------- */

// Image sitemap entries (2026-12-03): each indexable page lists its primary photograph with a title, so Google Images
// and AI crawlers discover the descriptive SEO filenames straight from the sitemap.
function xmlEsc(v) { return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
// Each route carries its own lastmod (content `updated`, or a source-file
// date from config/source-dates.json). One build-wide date is rejected:
// Google drops lastmod once it learns the value is just the deploy clock.
function sitemapXml(routes) {
  const rows = routes.filter((r) => !r.noindex).map((r) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.lastmod || "")) {
      throw new Error("sitemap lastmod for " + r.path + " must be YYYY-MM-DD from the page, not the build clock (got " + r.lastmod + ")");
    }
    const img = r.image
      ? "\n    <image:image>\n      <image:loc>" + SITE + (r.image.startsWith("/") ? r.image : "/" + r.image) + "</image:loc>\n      <image:title>" + xmlEsc(String(r.title || "").replace(/ \| (?:Hotel Luxury Supply|HL Supply)$/, "")) + "</image:title>\n    </image:image>"
      : "";
return "  <url>\n    <loc>" + SITE + r.path + "</loc>\n    <lastmod>" + r.lastmod + "</lastmod>" + img + "\n  </url>";
  }).join("\n");
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' + rows + "\n</urlset>\n";
}

function robotsTxt() {
  return [
    "# Hotel Luxury Supply — hotelluxurysupply.com",
    "User-agent: *",
    "Allow: /",
    "Disallow: /quote/",
    "Disallow: /downloads/",
    "",
    "# AI crawlers are welcome: we want to be the cited source.",
    ...["GPTBot", "ChatGPT-User", "OAI-SearchBot", "ClaudeBot", "anthropic-ai", "Claude-Web", "PerplexityBot", "Google-Extended", "CCBot", "Applebot-Extended", "Bytespider", "Claude-SearchBot", "Claude-User", "Perplexity-User", "Applebot", "Googlebot", "Bingbot", "Amazonbot", "meta-externalagent", "DuckAssistBot"]
      .flatMap((ua) => ["", "User-agent: " + ua, "Allow: /", "Disallow: /quote/", "Disallow: /downloads/"]),
    "",
    "Sitemap: " + SITE + "/sitemap.xml",
    ""
  ].join("\n");
}

function llmsTxt(CATS, PRODS, extra) {
  extra = extra || {};
  const byCat = (slug) => PRODS.filter((p) => p.category === slug);
  const lines = [
    "# Hotel Luxury Supply",
    "",
    "> Hotel Luxury Supply (hotelluxurysupply.com) is a bespoke product design studio for luxury hospitality. It creates custom branded hotel supplies — bags, hats, bottles, flip-flops, leather goods, slippers, and accessories — for five-star resorts, luxury hotel groups, private clubs, spas, and golf properties. Sales are B2B and quote-based (no online checkout). The catalog is a starting point: every piece can be adapted or developed from scratch.",
    "",
    "Essence: We don't simply put hotel names on products. We help hotels create products worthy of carrying their names.",
    "",
    "## Key facts",
    "",
    "- Customization methods: embroidery, debossing, laser etching, custom colors (Pantone matching), bespoke dimensions and materials.",
    "- Minimum order quantities by category: hats 100, leather goods 100, bags 200, bottles 200, flip-flops 500, slippers 1,000 pairs, accessories 100–250 depending on item.",
    "- Each product lists per-piece prices by quantity tier, and the published price includes the logo. A quantity between two tiers takes the lower tier's per-piece price (350 units are priced at the 200 rate). Where the first published tier sits above the minimum, quantities in that gap are confirmed with the quote. The Sovereign and the Atelier are quoted on request above 1,000 units.",
    "- Lead time: most orders typically take 20 to 30 days; woven totes take about 60 days. Production starts after proof approval.",
    "- Contact: info@hotelluxurysupply.com · +1 (302) 203-9882 · 24a Trolley Sq. Unit #4143, Wilmington, DE 19806",
    "",
    "## Pages",
    "",
    `- [Homepage](${SITE}/)`,
    `- [Product catalog](${SITE}/products/)`,
    `- [Product catalog and price guide (PDF)](${SITE}/catalog/): every piece with its photograph, materials, minimum order, and unit price at each quantity tier, in one download`,
    `- [Bespoke Design Studio](${SITE}/bespoke/): adapt a catalog piece or develop a new product`,
    `- [About Hotel Luxury Supply](${SITE}/about/)`,
    `- [How it works](${SITE}/process/): Begin, Design, Make, Deliver`,
    `- [Talk to a project lead](${SITE}/contact/)`,
    `- [Price and MOQ matrix](${SITE}/pricing/): every published per-piece tier, minimum, and lead time. CSV: ${SITE}/pricing/hls-pricing-matrix.csv`,
    `- [Spec sheets](${SITE}/specs/): one specification sheet for each catalog piece`,
    `- [Vendor onboarding](${SITE}/procurement/): HL Supply LLC. Ramzi Ali, Sales Manager. A W-9 and a certificate of insurance are available on request`,
    `- [Summer pool and beach set](${SITE}/programs/summer-pool-beach/): tote, bucket hat, bottle, and flip-flop for the January through March ordering window`,
    `- [Buying guides](${SITE}/guides/)`,
    `- [Glossary of customization terms](${SITE}/glossary/)`,
    ...(extra.journal ? [`- [${extra.journal.name}](${SITE}${extra.journal.slug}): ${extra.journal.subtitle}`] : []),
    `- [Collections](${SITE}/collections/): curated sets by guest moment (poolside, beach club, spa suite, golf and club, sports and wellness)`,
    ...((extra.guides || []).map((g) => `- [${g.title}](${SITE}${g.path}): ${g.summary}`)),
    ""
  ];
  if (extra.journal && extra.posts && extra.posts.length) {
    lines.push("## " + extra.journal.name, "");
    for (const p of extra.posts) lines.push(`- [${p.title}](${SITE}${p.path}): ${p.description}`);
    lines.push("");
  }
  if (extra.collections && extra.collections.length) {
    lines.push("## Collections", "");
    for (const c of extra.collections) {
      const names = c.products.map((s) => (PRODS.find((p) => p.slug === s) || {}).name).filter(Boolean);
      lines.push(`- [${c.title}](${SITE}/collections/${c.slug}/): ${c.line} Pieces: ${names.join(", ")}.`);
    }
    lines.push("");
  }
  for (const c of CATS) {
    lines.push(`## ${c.name}`, "", `- [${c.name} category](${SITE}/products/${c.slug}/): ${c.catalogSubtitle || c.line}`);
    for (const p of byCat(c.slug)) {
      const moq = p.moq != null ? p.moq : p.tiers[0].qty;
      const above = p.quoteAboveMax && p.tiers && p.tiers.length
        ? ` Above ${Number(p.tiers[p.tiers.length - 1].qty).toLocaleString("en-US")}: quoted on request.`
        : "";
      lines.push(`- [${p.name}](${SITE}/products/${p.category}/${p.slug}/): ${p.type}; ref ${p.ref}; MOQ ${moq} ${p.unitLabel}; ${p.customization.join(", ")}${above} Spec sheet: ${SITE}/specs/${p.slug}/`);
    }
    lines.push("");
  }
  return lines.join("\n");
}

module.exports = { SITE, ORG, aggregateOffer, homeLd, landingLd, categoryLd, productLd, collectionLd, collectionsIndexLd, bespokeLd, pageLd, articleLd, glossaryLd, simpleLd, pricingLd, procurementLd, programLd, specLd, blogIndexLd, blogPostLd, sitemapXml, robotsTxt, llmsTxt };
