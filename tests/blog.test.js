// The Turndown: hub, scheduled notes, feeds, and the IndexNow key file
// that already ships from config/indexnow.key (unchanged).
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const { ROOT, harness, data } = require("./helpers");
const blog = require("../scripts/blog");
const content = require("../scripts/content");
const { JOURNAL } = require("../js/journal");

const t = harness("BLOG SUITE");
(async () => {
  const DIST = path.join(ROOT, "dist");
  const FIX = path.join(ROOT, "tests", "fixtures", "blog");
  const readDist = (rel) => fs.readFileSync(path.join(DIST, rel), "utf8");
  const distFile = (url) => {
    let p = url.split("#")[0].split("?")[0];
    if (p.endsWith("/")) p += "index.html";
    return path.join(DIST, p.replace(/^\//, ""));
  };

  /* ---------- the config is the only name ---------- */
  t.ok(JOURNAL.name === "The Turndown" && JOURNAL.navLabel === "The Turndown", "hub name and nav label");
  t.ok(JOURNAL.subtitle === "The Hotel Luxury Supply Journal" && JOURNAL.slug === "/journal/", "subtitle and slug");
  t.ok(JOURNAL.rssTitle === "The Turndown \u2014 The Hotel Luxury Supply Journal", "RSS channel title in the config");
  t.ok(JOURNAL.title.length >= 44 && JOURNAL.title.length <= 60 && JOURNAL.title.endsWith(JOURNAL.brandSuffix), "hub document title is 44–60 with the brand suffix (" + JOURNAL.title.length + ")");
  t.ok(JOURNAL.description.length >= 120 && JOURNAL.description.length <= 155, "hub description length");
  const templates = fs.readFileSync(path.join(ROOT, "index.html"), "utf8") + fs.readFileSync(path.join(ROOT, "products.html"), "utf8");
  const footerMarkup = '<li><a href="products.html#/journal">The Turndown</a></li>';
  t.ok((templates.split(footerMarkup).length - 1) === 2, "each shell footer has one Turndown link, in the same markup as its neighbours");
  t.ok((templates.match(/The Turndown/g) || []).length === 2, "the hub name is hard-coded only on those two footer links");
  t.ok(!templates.includes("/journal/") && !templates.includes("data-journal-nav"), "templates use the shared hash route and have no header journal hook");
  t.ok(templates.includes('src="js/journal.js"'), "pages load the journal config");
  const NOTES = [
    "2027-hotel-openings-what-to-brand-and-when-to-order",
    "summer-2027-resort-tote-orders-january-window",
    "hotel-sales-new-year-gift-totes-for-corporate-accounts",
    "hotel-spa-amenities-to-hand-every-guest-in-2027",
    "2027-hotel-budgets-amenity-and-merchandise-planning",
    "spring-break-2027-order-beach-club-totes-by-january",
    "woven-totes-summer-2027-resort-retail-run",
    "ski-mountain-resort-boutiques-totes-and-hats",
    "micro-trips-and-calm-stays-hilton-2027-trends",
    "eco-friendly-tote-claims-what-suppliers-must-prove",
    "golf-participation-record-2026-pro-shop-stock",
    "boat-totes-marina-waterfront-resorts-summer-2027",
    "q1-2027-quote-checklist-hotel-orders",
    "washington-mini-toiletry-law-2027-refill-first-rooms",
    "personalized-beach-bags-resort-shop-summer",
    "reorder-points-resort-shop-totes-lead-time-math",
    "new-year-thank-you-totes-hotel-team",
    "order-by-dates-valentines-easter-mothers-day-memorial-day-2027",
    "valentines-weekend-2027-slipper-sleep-mask-deadline",
    "soft-opening-vs-full-opening-branded-goods-timing",
    "canvas-beach-totes-pool-season-2027",
    "spa-flip-flops-thermal-circuit-par-levels",
    "executive-floor-welcome-cable-snap-tote",
    "loyalty-tier-welcome-gifts-tote-top-tier",
    "fitness-center-spa-water-bottle-program",
    "mens-spa-slippers-what-to-check-before-ordering",
    "custom-large-tote-bags-resort-shops-may",
    "mothers-day-2027-resort-shop-totes-order-by-march-10",
    "large-woven-totes-gift-shop-memorial-day",
    "small-custom-tote-bags-spa-shop-in-room",
    "in-room-pieces-by-room-category-standard-suite-villa",
    "in-room-dining-leather-tray-par-levels-and-price",
    "pga-show-2027-questions-before-ordering-pro-shop-caps",
    "small-first-order-what-100-to-250-pieces-can-brand",
    "spa-treatment-room-leather-tissue-cover-vanity-box",
    "seasonal-resort-reopening-shop-stocking-countdown",
    "sales-team-small-leather-gifts-under-15-per-piece",
    "resort-shop-margin-worksheet-per-piece-costs",
    "in-suite-wellness-set-yoga-mat-bottle-tote",
    "spring-break-2027-last-open-proof-dates",
    "screen-printed-tote-bags-for-hotels",
    "canvas-totes-with-leather-handles-resort-shop-spec",
    "hotel-gift-shop-suppliers-sundries-souvenirs-custom-branded",
    "hotel-merchandise-ideas-ten-branded-pieces-guests-take-home",
    "custom-bucket-hats-resort-shop-fit-fabric-embroidery",
    "custom-insulated-water-bottles-resorts-outdoor-retail-in-room",
    "luxury-valet-trays-for-hotels-suite-placement-branding",
    "hotel-luggage-tags-custom-vegan-leather-arrival-bell-desk",
    "hotel-branded-umbrellas-entrance-pool-deck-resort-shop"
  ];
  const blogDir = fs.readdirSync(path.join(ROOT, "content", "blog")).filter((f) => f.endsWith(".md") && f !== "README.md").map((f) => f.replace(/\.md$/, "")).sort();
  t.ok(blogDir.join() === NOTES.slice().sort().join(), "content/blog has the forty-nine notes and the README");
  t.ok(!fs.readFileSync(path.join(ROOT, "content", "blog", NOTES[0] + ".md"), "utf8").includes("Do not publish this comment"), "draft comment is not in the note source");
  const fixtures = fs.readdirSync(FIX).filter((f) => f.endsWith(".md")).sort();
  t.ok(fixtures.join() === "a-cap-for-the-pro-shop.md,specifying-a-hotel-slipper.md", "two fixture notes, not in content/blog");

  /* ---------- IndexNow key file, unchanged from dev ---------- */
  {
    const key = "2d20fce445589e76c706ac1c96aee897";
    const fromConfig = fs.readFileSync(path.join(ROOT, "config", "indexnow.key"), "utf8").trim();
    t.ok(fromConfig === key, "config/indexnow.key is the dev key");
    const keyBody = fs.readFileSync(path.join(DIST, key + ".txt"));
    t.ok(Buffer.compare(keyBody, Buffer.from(key, "utf8")) === 0, "dist/" + key + ".txt is still emitted with the same contents");
    const buildSrc = fs.readFileSync(path.join(ROOT, "build.js"), "utf8");
    t.ok(buildSrc.includes('path.join(ROOT, "config", "indexnow.key")') && !buildSrc.includes("INDEXNOW_KEY"), "build still reads config/indexnow.key and does not add an env-var key");
    t.ok(!fs.existsSync(path.join(ROOT, ".github", "workflows", "daily-rebuild.yml")), "no GitHub Actions daily rebuild");
  }

  /* ---------- America/New_York, injectable now ---------- */
  t.ok(blog.nyToday(new Date("2026-01-15T04:30:00Z")) === "2026-01-14", "04:30Z in January is still the previous evening in New York");
  t.ok(blog.nyToday(new Date("2026-01-15T05:30:00Z")) === "2026-01-15", "05:30Z in January is midnight in New York");
  t.ok(blog.nyToday(new Date("2026-06-16T03:30:00Z")) === "2026-06-15", "03:30Z in June is still the previous evening in New York");
  t.ok(blog.nyToday(new Date("2026-06-16T04:30:00Z")) === "2026-06-16", "04:30Z in June is after midnight in New York");
  const before = blog.loadPosts({ dir: FIX, now: new Date("2026-01-15T04:30:00Z") });
  const beforeSeven = blog.loadPosts({ dir: FIX, now: new Date("2026-01-15T11:59:00Z") });
  const onDay = blog.loadPosts({ dir: FIX, now: new Date("2026-01-15T12:00:00Z") });
  const mid = blog.loadPosts({ dir: FIX, now: new Date("2026-06-15T15:00:00Z") });
  const later = blog.loadPosts({ dir: FIX, now: new Date("2027-06-02T16:00:00Z") });
  t.ok(before.length === 0, "a note dated today in New York is not included the evening before");
  t.ok(beforeSeven.length === 0, "06:59 America/New_York on the publish date is still unpublished");
  t.ok(onDay.length === 1 && onDay[0].slug === "specifying-a-hotel-slipper" && onDay[0].datePublished === "2026-01-15T07:00:00-05:00", "07:00 America/New_York publishes the note");
  t.ok(blog.publishedAt("2026-06-15") === "2026-06-15T07:00:00-04:00" && blog.publishedAt("2026-12-08") === "2026-12-08T07:00:00-05:00", "7:00 a.m. uses EST in December and EDT in June");
  t.ok(blog.loadPosts({ dir: FIX, now: new Date("2027-06-01T10:30:00Z") }).length === 1 && blog.loadPosts({ dir: FIX, now: new Date("2027-06-01T11:00:00Z") }).length === 2, "a June note waits until 07:00 Eastern Daylight Time");
  t.ok(mid.length === 1 && mid[0].path === "/journal/specifying-a-hotel-slipper/", "June 2026 publishes the past note only, at a stable URL");
  t.ok(later.map((p) => p.slug).join() === "a-cap-for-the-pro-shop,specifying-a-hotel-slipper", "newest publishDate first once both dates have arrived");
  t.ok(mid[0].lastmod === "2026-03-02" && blog.effectiveDate(mid[0]) === "2026-03-02", "lastmod is updated when that date is later");
  t.ok(later[0].updated === null && later[0].lastmod === "2027-06-01", "without updated, lastmod is the publish date");

  const rows = JSON.parse(blog.indexJson(later));
  t.ok(rows.length === 2 && rows[0].url === "https://hotelluxurysupply.com/journal/a-cap-for-the-pro-shop/" && rows[0].updated === null && rows[0].category === "Hats", "index.json is absolute, newest first, updated null when absent");
  t.ok(rows[1].publishDate === "2026-01-15" && rows[1].updated === "2026-03-02" && rows[1].title === "Specifying a hotel slipper", "index.json keeps the revised date beside the publish date");
  const midJson = JSON.parse(blog.indexJson(mid));
  t.ok(midJson.length === 1 && midJson[0].slug === "specifying-a-hotel-slipper", "index.json omits a future note");
  const midRss = blog.rssXml(mid);
  t.ok(midRss.includes("<title>The Turndown \u2014 The Hotel Luxury Supply Journal</title>") && midRss.includes("/journal/specifying-a-hotel-slipper/") && !midRss.includes("a-cap-for-the-pro-shop"), "RSS names the channel and skips the future note");

  /* ---------- bad front matter fails the build ---------- */
  {
    const badDir = fs.mkdtempSync(path.join(require("os").tmpdir(), "hl-blog-"));
    const base = fs.readFileSync(path.join(FIX, "specifying-a-hotel-slipper.md"), "utf8");
    const cases = [
      ["short.md", base.replace(/description: .+/, "description: Too short to be a search snippet.")],
      ["nodate.md", base.replace("publishDate: 2026-01-15", "publishDate: 2026-02-31")],
      ["noimg.md", base.replace("assets/catalog/custom-waffle-knit-spa-slippers.webp", "assets/catalog/not-a-real-photo.webp")],
      ["extra.md", base.replace("category: Slippers", "category: Slippers\norigin: nowhere")]
    ];
    try {
      for (const [name, src] of cases) {
        fs.writeFileSync(path.join(badDir, name), src);
        let threw = false;
        try { blog.loadPosts({ dir: badDir, now: new Date("2026-06-15T15:00:00Z") }); } catch (e) { threw = true; }
        t.ok(threw, name + " fails validation");
        fs.unlinkSync(path.join(badDir, name));
      }
    } finally {
      fs.rmSync(badDir, { recursive: true, force: true });
    }
  }

  /* ---------- related notes: same category first, published only ---------- */
  {
    const posts = [
      { slug: "new-hat", categorySlug: "hats", publishDate: "2026-05-01", related: [] },
      { slug: "old-hat", categorySlug: "hats", publishDate: "2026-02-01", related: [] },
      { slug: "slip", categorySlug: "slippers", publishDate: "2026-04-01", related: ["old-hat"] },
      { slug: "bag", categorySlug: "bags", publishDate: "2026-03-01", related: [] },
      { slug: "bottle", categorySlug: "bottles", publishDate: "2026-01-01", related: [] }
    ];
    const rel = blog.selectRelated(posts[0], posts);
    t.ok(rel.map((p) => p.slug).join() === "old-hat,slip,bag", "same category fills first, then other published notes, capped at 3");
    const fromSlip = blog.selectRelated(posts[2], posts);
    t.ok(fromSlip[0].slug === "old-hat" && fromSlip.length === 3 && !fromSlip.some((p) => p.slug === "slip"), "an explicit related slug leads its group and the note itself is excluded");
  }

  /* ---------- resolver refuses a future note ---------- */
  {
    const { CATS, PRODS, COLS } = data();
    const resolver = content.makeResolver({
      CATS, PRODS, COLS, GUIDES: content.loadGuides(), USECASES: content.loadUseCases(), WORK: [],
      PAGES: {}, GLOSSARY: content.loadGlossary(), POSTS: mid, JOURNAL
    });
    let threw = false;
    try { resolver("blog", "a-cap-for-the-pro-shop"); } catch (e) { threw = /unknown blog link/.test(e.message); }
    t.ok(threw, "a blog: link to an unpublished note fails");
    t.ok(resolver("blog", "specifying-a-hotel-slipper") === "/journal/specifying-a-hotel-slipper/", "a published note resolves");
    const cap = later.find((p) => p.slug === "a-cap-for-the-pro-shop");
    const bothResolver = content.makeResolver({
      CATS, PRODS, COLS, GUIDES: content.loadGuides(), USECASES: content.loadUseCases(), WORK: [],
      PAGES: {}, GLOSSARY: content.loadGlossary(), POSTS: later, JOURNAL
    });
    const capHtml = blog.renderPost(cap, { published: later, resolver: bothResolver, terms: [] });
    t.ok(capHtml.includes('href="/journal/specifying-a-hotel-slipper/"') && capHtml.includes("/products/hats/riviera-bucket-hat/"), "a published note renders blog: and product: links");
  }

  /* ---------- filter: links without JS, script honors ?category= ---------- */
  {
    const html = "<!DOCTYPE html><html><body>" + blog.renderHub(later) + "<script>" + blog.FILTER_SCRIPT + "</script></body></html>";
    const plain = new JSDOM(html, { url: "https://hotelluxurysupply.com/journal/?category=hats", runScripts: "outside-only" });
    const doc = plain.window.document;
    const all = doc.querySelector('[data-journal-filter=""]');
    const hats = doc.querySelector('[data-journal-filter="hats"]');
    const slips = doc.querySelector('[data-journal-filter="slippers"]');
    t.ok(all && all.tagName === "A" && all.getAttribute("role") === "button" && all.getAttribute("aria-pressed") === "true" && all.getAttribute("href") === "/journal/", "show-all is a pressed link to the hub");
    t.ok(hats && hats.getAttribute("aria-pressed") === "false" && hats.getAttribute("href") === "/journal/?category=hats", "category filter is a ?category= link");
    t.ok(slips && doc.querySelector("nav.jfilters").getAttribute("aria-label") === "Categories", "filter group has an accessible name");
    t.ok(doc.querySelector("nav.jfilters").hasAttribute("hidden"), "the filter stays hidden until JavaScript runs");
    t.ok(doc.querySelectorAll("[data-journal-card]").length === 2 && ![...doc.querySelectorAll("[data-journal-card]")].some((c) => c.hasAttribute("hidden")), "without JS every published card is shown");
    const live = new JSDOM(html, { url: "https://hotelluxurysupply.com/journal/?category=hats", runScripts: "dangerously" });
    const liveDoc = live.window.document;
    const cards = [...liveDoc.querySelectorAll("[data-journal-card]")];
    t.ok(cards.find((c) => c.getAttribute("data-category") === "hats") && !cards.find((c) => c.getAttribute("data-category") === "hats").hasAttribute("hidden"), "query shows the matching card");
    t.ok(cards.find((c) => c.getAttribute("data-category") === "slippers").hasAttribute("hidden"), "query hides the other category");
    t.ok(liveDoc.querySelector('[data-journal-filter="hats"]').getAttribute("aria-pressed") === "true" && liveDoc.querySelector('[data-journal-filter=""]').getAttribute("aria-pressed") === "false", "aria-pressed follows the query");
    t.ok(!liveDoc.querySelector("nav.jfilters").hasAttribute("hidden"), "JavaScript reveals the filter");
  }

  function assertJournalInFooterNotHeader(page, label) {
    const headerLinks = [...page.querySelectorAll("nav.nav a, nav.mobile-menu__nav a")];
    t.ok(!page.querySelector("[data-journal-nav]"), label + ": no data-journal-nav");
    t.ok(!headerLinks.some((a) => (a.textContent || "").trim() === "The Turndown" || (a.getAttribute("href") || "").split("?")[0].replace(/\/$/, "") === "/journal"), label + ": header nav has no Turndown link");
    const foot = [...page.querySelectorAll("footer.footer a")].filter((a) => a.getAttribute("href") === "/journal/" && (a.textContent || "").trim() === JOURNAL.navLabel);
    t.ok(foot.length === 1 && foot[0].parentElement && foot[0].parentElement.tagName === "LI" && !foot[0].getAttribute("class"), label + ": one plain footer list link to /journal/");
  }

  /* ---------- shipped hub ---------- */
  {
    const doc = new JSDOM(readDist("journal/index.html"), { url: "https://hotelluxurysupply.com/journal/" }).window.document;
    t.ok(doc.querySelector("h1").textContent === "The Turndown", "hub H1");
    t.ok(doc.querySelector(".page-intro__lede").textContent === JOURNAL.subtitle, "hub subtitle");
    t.ok(doc.title === JOURNAL.title, "hub document title");
    t.ok(doc.querySelector('link[rel="canonical"]').getAttribute("href") === "https://hotelluxurysupply.com/journal/", "hub canonical");
    t.ok(doc.querySelector('meta[property="og:title"]').getAttribute("content") === JOURNAL.title && doc.querySelector('meta[name="twitter:title"]').getAttribute("content") === JOURNAL.title, "hub og and twitter titles");
    t.ok(doc.querySelector('link[rel="alternate"][type="application/rss+xml"]').getAttribute("href") === "/journal/rss.xml", "hub points at the feed");
    const graph = JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent)["@graph"];
    const types = graph.map((n) => n["@type"]);
    t.ok(types.includes("Blog") && types.includes("ItemList") && !types.includes("CollectionPage"), "hub JSON-LD is a Blog plus an ItemList");
    const home = new JSDOM(readDist("index.html")).window.document;
    const product = new JSDOM(readDist("products/bags/petite-mini-tote/index.html")).window.document;
    assertJournalInFooterNotHeader(home, "home");
    assertJournalInFooterNotHeader(product, "product");
    assertJournalInFooterNotHeader(doc, "hub");
    const shipped = blog.loadPosts({ dir: path.join(ROOT, "content", "blog"), now: new Date() });
    shipped.forEach((p) => assertJournalInFooterNotHeader(new JSDOM(readDist("journal/" + p.slug + "/index.html")).window.document, p.slug));
    const index = JSON.parse(readDist("journal/index.json"));
    t.ok(index.length === shipped.length && shipped.every((p) => index.some((row) => row.slug === p.slug)), "shipped index.json is the released notes only (" + shipped.length + ")");
    const rss = readDist("journal/rss.xml");
    t.ok(rss.includes("<title>" + JOURNAL.rssTitle + "</title>") && shipped.every((p) => rss.includes(p.path)) && (shipped.length === 0) === !rss.includes("<item>"), "shipped feed names the channel and lists only released notes");
    t.ok(readDist("llms.txt").includes("[" + JOURNAL.name + "](https://hotelluxurysupply.com/journal/)"), "llms.txt lists the hub");
    t.ok(!readDist("sitemap.xml").includes("/journal/a-cap") && readDist("sitemap.xml").includes("https://hotelluxurysupply.com/journal/</loc>"), "sitemap lists the hub and no fixture note");
    const quiet = readDist("sitemap.xml") + readDist("llms.txt") + readDist("journal/rss.xml") + readDist("journal/index.json") + readDist("journal/index.html");
    const future = NOTES.filter((slug) => !shipped.some((p) => p.slug === slug));
    t.ok(future.every((slug) => !quiet.includes(slug)) && shipped.every((p) => quiet.includes(p.slug)), "the default build includes released notes and omits the rest");
    t.ok(!quiet.includes("Do not publish this comment"), "draft comment is not in the built hub");
    await axeClean(readDist("journal/index.html"), "https://hotelluxurysupply.com/journal/", "shipped hub");
  }

  /* ---------- fixture build: past note live, future note absent everywhere ---------- */
  const outDir = path.join(ROOT, "dist-blogtest");
  try {
    require("child_process").execFileSync(process.execPath, ["build.js", "--out", "dist-blogtest"], {
      cwd: ROOT,
      env: { ...process.env, HL_BLOG_DIR: "tests/fixtures/blog", HL_NOW: "2026-06-15T15:00:00Z" },
      stdio: "pipe"
    });
    const readOut = (rel) => fs.readFileSync(path.join(outDir, rel), "utf8");
    t.ok(fs.existsSync(path.join(outDir, "journal", "specifying-a-hotel-slipper", "index.html")), "fixture note page built");
    t.ok(!fs.existsSync(path.join(outDir, "journal", "a-cap-for-the-pro-shop", "index.html")), "future note has no page");
    const hub = new JSDOM(readOut("journal/index.html"), { url: "https://hotelluxurysupply.com/journal/" }).window.document;
    t.ok(hub.querySelectorAll("[data-journal-card]").length === 1, "hub card list is the published note only");
    t.ok(hub.querySelector('[data-journal-filter="slippers"]') && !hub.querySelector('[data-journal-filter="hats"]'), "filter offers only categories that have a published note");
    t.ok(![...hub.querySelectorAll("footer a")].some((a) => /\/journal\/[^/?#]/.test(a.getAttribute("href") || "")), "fixture hub footer has no note links");
    assertJournalInFooterNotHeader(hub, "fixture hub");
    const article = new JSDOM(readOut("journal/specifying-a-hotel-slipper/index.html"), { url: "https://hotelluxurysupply.com/journal/specifying-a-hotel-slipper/" }).window.document;
    t.ok(article.querySelectorAll("h1").length === 1 && article.querySelector("h1").textContent === "Specifying a hotel slipper", "article H1");
    t.ok(article.title === "Specifying a hotel slipper | Hotel Luxury Supply" && article.title.length >= 44 && article.title.length <= 60, "article title is 44–60 with the brand suffix");
    t.ok(article.querySelector('link[rel="canonical"]').getAttribute("href") === "https://hotelluxurysupply.com/journal/specifying-a-hotel-slipper/", "article canonical is itself");
    t.ok(article.querySelector('meta[property="og:type"]').getAttribute("content") === "article" && article.querySelector('meta[name="twitter:card"]').getAttribute("content") === "summary_large_image", "og and twitter follow the article convention");
    t.ok(article.querySelector('meta[property="og:title"]').getAttribute("content") === article.title && article.querySelector('meta[name="twitter:title"]').getAttribute("content") === article.title, "og and twitter titles match the document title");
    const hero = article.querySelector(".journal-hero img");
    t.ok(hero && hero.getAttribute("width") === "1600" && hero.getAttribute("height") === "1200" && (hero.getAttribute("alt") || "").length > 5, "hero image has dimensions and alt");
    const crumbs = [...article.querySelectorAll(".pd__crumbs a")].map((a) => a.getAttribute("href"));
    t.ok(crumbs[0] === "/" && crumbs[1] === "/journal/", "breadcrumbs are Home, then the hub");
    t.ok(article.querySelector(".pd__crumbs [aria-current='page']").textContent === "Specifying a hotel slipper", "breadcrumb current page is the note");
    t.ok(article.querySelector('a[href="/products/slippers/lattice-waffle-slipper/"]'), "markdown product link rendered");
    t.ok(!article.documentElement.outerHTML.includes("a-cap-for-the-pro-shop"), "the published note does not link the future note");
    t.ok(![...article.querySelectorAll("footer a")].some((a) => /\/journal\/[^/?#]/.test(a.getAttribute("href") || "")), "article footer has no note links");
    assertJournalInFooterNotHeader(article, "fixture article");
    const graph = JSON.parse(article.querySelector('script[type="application/ld+json"]').textContent)["@graph"];
    const posting = graph.find((n) => n["@type"] === "BlogPosting");
    const crumbsLd = graph.find((n) => n["@type"] === "BreadcrumbList");
    t.ok(posting && posting.datePublished === "2026-01-15T07:00:00-05:00" && posting.dateModified === "2026-03-02T07:00:00-05:00", "BlogPosting dates are 07:00 America/New_York");
    t.ok(posting.author["@type"] === "Organization" && posting.author.name === "Hotel Luxury Supply" && /icon-512\.png$/.test(posting.author.logo.url), "author is the Organization, with its logo");
    t.ok(posting.publisher["@type"] === "Organization" && posting.publisher.name === "Hotel Luxury Supply" && posting.publisher.logo.url === posting.author.logo.url, "publisher is the same Organization");
    t.ok(!graph.some((n) => n["@type"] === "Person"), "no personal author");
    t.ok(crumbsLd.itemListElement.map((i) => i.name).join(" > ") === "Home > The Turndown > Specifying a hotel slipper", "BreadcrumbList is Home, hub, note");
    const sm = readOut("sitemap.xml");
    t.ok(sm.includes("<loc>https://hotelluxurysupply.com/journal/specifying-a-hotel-slipper/</loc>\n    <lastmod>2026-03-02</lastmod>"), "sitemap lastmod is the later updated date");
    t.ok(!sm.includes("a-cap-for-the-pro-shop"), "sitemap omits the future note");
    const rss = readOut("journal/rss.xml");
    t.ok(rss.includes("/journal/specifying-a-hotel-slipper/") && !rss.includes("a-cap-for-the-pro-shop"), "RSS lists only the published note");
    const llms = readOut("llms.txt");
    t.ok(llms.includes("[Specifying a hotel slipper](https://hotelluxurysupply.com/journal/specifying-a-hotel-slipper/)") && !llms.includes("a-cap-for-the-pro-shop"), "llms.txt has one line for the published note and none for the future note");
    const index = JSON.parse(readOut("journal/index.json"));
    t.ok(index.length === 1 && index[0].url === "https://hotelluxurysupply.com/journal/specifying-a-hotel-slipper/" && index[0].publishDate === "2026-01-15" && index[0].updated === "2026-03-02", "fixture index.json matches the contract");
    const key = fs.readFileSync(path.join(ROOT, "config", "indexnow.key"), "utf8").trim();
    t.ok(Buffer.compare(fs.readFileSync(path.join(outDir, key + ".txt")), Buffer.from(key, "utf8")) === 0, "fixture build still emits the existing IndexNow key file");
    const blob = ["journal/index.html", "journal/specifying-a-hotel-slipper/index.html", "journal/rss.xml", "journal/index.json", "sitemap.xml", "llms.txt"].map(readOut).join("\n");
    t.ok(!blob.includes("a-cap-for-the-pro-shop"), "future slug is absent from pages, feed, index, sitemap, and llms.txt");
    await axeClean(readOut("journal/index.html"), "https://hotelluxurysupply.com/journal/", "fixture hub");
    await axeClean(readOut("journal/specifying-a-hotel-slipper/index.html"), "https://hotelluxurysupply.com/journal/specifying-a-hotel-slipper/", "fixture article");
  } catch (e) {
    t.ok(false, "fixture build failed: " + (e.stderr ? e.stderr.toString().slice(-500) : e.message));
  } finally {
    fs.rmSync(outDir, { recursive: true, force: true });
  }

  /* ---------- unpublished journal links are text, and preview-all renders the forty-nine notes ---------- */
  {
    let threwMain = false, threwMainCase = false, threwMaster = false, threwProduction = false, threwUnset = false, threwProd = false;
    try { blog.previewAllEnabled({ BLOG_PREVIEW_ALL: "1", CF_PAGES_BRANCH: "main" }); } catch (e) { threwMain = /preview branch/.test(e.message); }
    try { blog.previewAllEnabled({ BLOG_PREVIEW_ALL: "1", CF_PAGES_BRANCH: "Main" }); } catch (e) { threwMainCase = /preview branch/.test(e.message); }
    try { blog.previewAllEnabled({ BLOG_PREVIEW_ALL: "1", CF_PAGES_BRANCH: "master" }); } catch (e) { threwMaster = /preview branch/.test(e.message); }
    try { blog.previewAllEnabled({ BLOG_PREVIEW_ALL: "1", CF_PAGES_BRANCH: "production" }); } catch (e) { threwProduction = /preview branch/.test(e.message); }
    try { blog.previewAllEnabled({ BLOG_PREVIEW_ALL: "1" }); } catch (e) { threwUnset = /preview branch/.test(e.message); }
    try { blog.previewAllEnabled({ BLOG_PREVIEW_ALL: "1", CF_PAGES_BRANCH: "dev", NODE_ENV: "production" }); } catch (e) { threwProd = /preview branch/.test(e.message); }
    t.ok(threwMain && threwMainCase && threwMaster && threwProduction && threwUnset && threwProd && blog.previewAllEnabled({ BLOG_PREVIEW_ALL: "1", CF_PAGES_BRANCH: "dev" }) === true && blog.previewAllEnabled({ CF_PAGES_BRANCH: "dev" }) === false, "BLOG_PREVIEW_ALL only runs for a named preview branch");
    const live = blog.loadPosts({ dir: path.join(ROOT, "content", "blog"), now: new Date("2026-12-05T17:00:00Z") });
    const all = blog.loadPosts({ dir: path.join(ROOT, "content", "blog"), now: new Date("2026-12-05T17:00:00Z"), previewAll: true });
    t.ok(live.length === 0, "on December 5 none of the forty-nine notes is released");
    t.ok(all.length === 49 && all[0].publishDate === "2027-02-12" && all[48].publishDate === "2026-12-08", "preview-all returns the forty-nine notes, newest first");
    t.ok(all.every((p) => p.metaTitle.length <= 60 && /\| Hotel Luxury Supply$/.test(p.metaTitle)), "each seoTitle is at most 60 characters and ends with the full brand (" + all.map((p) => p.metaTitle.length).join(",") + ")");
    let longTitle = false;
    try { blog.documentTitle("A long headline", "This written title is far too long for a search result | Hotel Luxury Supply", "note.md"); } catch (e) { longTitle = /over 60/.test(e.message); }
    t.ok(longTitle, "an seoTitle over 60 characters fails the build");
    t.ok(all.every((p) => p.author === "Hotel Luxury Supply" && p.datePublished.endsWith("T07:00:00-05:00") && fs.existsSync(path.join(ROOT, p.image))), "each note is the company, 07:00 Eastern Standard Time, and a real photograph");
    const first = all.find((p) => p.slug === NOTES[0]);
    const releasedDec8 = all.filter((p) => blog.isReleased(p.publishDate, new Date("2026-12-08T17:00:00Z")));
    t.ok(releasedDec8.length === 3 && [NOTES[0], NOTES[1], NOTES[2]].every((slug) => releasedDec8.some((p) => p.slug === slug)), "the first three notes share the December 8 date");
    const onlyFirst = releasedDec8.filter((p) => p.slug === NOTES[0]);
    const { CATS, PRODS, COLS } = data();
    const resolver = content.makeResolver({
      CATS, PRODS, COLS, GUIDES: content.loadGuides(), USECASES: content.loadUseCases(), WORK: [],
      PAGES: {}, GLOSSARY: content.loadGlossary(), POSTS: onlyFirst, JOURNAL
    });
    const early = blog.renderPost(first, { published: onlyFirst, known: all, resolver, terms: [] });
    t.ok(!early.includes("<a ") || ![...early.matchAll(/href="([^"]+)"/g)].some((m) => NOTES.slice(1).some((slug) => m[1].includes(slug))), "the first note does not link a note that is still in the future");
    t.ok(!early.includes("/journal/" + NOTES[4] + "/") && !early.includes("/journal/" + NOTES[6] + "/"), "related cards for unpublished notes are omitted");
    const html = blog.unwrapUnpublished('<p>Read the <a href="/journal/later-note/">later note</a> and the <a href="/products/bags/signature-tote/">tote</a>.</p>', new Set(), new Set(["later-note"]));
    t.ok(html === '<p>Read the later note and the <a href="/products/bags/signature-tote/">tote</a>.</p>', "an unpublished journal link is plain text and other links stay");
    t.ok(blog.unwrapUnpublished('<a href="/journal/later-note">later note</a>', new Set(), new Set(["later-note"])) === "later note", "a future note link without a trailing slash is removed");
    t.ok(blog.unwrapUnpublished('<a href="/Journal/later-note/">later note</a>', new Set(), new Set(["later-note"])) === "later note", "a future note link is matched after the href is lowercased");
    let unknown = false;
    try { blog.unwrapUnpublished('<a href="/journal/not-a-note/">x</a>', new Set(), new Set(["later-note"])); } catch (e) { unknown = /unknown journal link/.test(e.message); }
    t.ok(unknown, "a journal link to a slug that is not a note fails");
    const commentDir = fs.mkdtempSync(path.join(require("os").tmpdir(), "hl-comment-"));
    try {
      const src = fs.readFileSync(path.join(FIX, "specifying-a-hotel-slipper.md"), "utf8").replace("## What the brief decides", "<!-- a private aside for the writer -->\n## What the brief decides");
      fs.writeFileSync(path.join(commentDir, "specifying-a-hotel-slipper.md"), src);
      const commented = blog.loadPosts({ dir: commentDir, previewAll: true, now: new Date("2026-06-15T16:00:00Z") });
      const rendered = blog.renderPost(commented[0], { published: commented, known: commented });
      t.ok(!rendered.includes("private aside") && !rendered.includes("<!--"), "HTML comments in a note body are stripped");
    } finally {
      fs.rmSync(commentDir, { recursive: true, force: true });
    }
  }
  const previewDir = path.join(ROOT, "dist-blogpreview");
  try {
    require("child_process").execFileSync(process.execPath, ["build.js", "--out", "dist-blogpreview"], {
      cwd: ROOT,
      env: { ...process.env, BLOG_PREVIEW_ALL: "1", CF_PAGES_BRANCH: "dev" },
      stdio: "pipe"
    });
    NOTES.forEach((slug) => t.ok(fs.existsSync(path.join(previewDir, "journal", slug, "index.html")), "preview-all builds /journal/" + slug + "/"));
    const openings = new JSDOM(fs.readFileSync(path.join(previewDir, "journal", NOTES[0], "index.html"), "utf8")).window.document;
    const posting = JSON.parse(openings.querySelector('script[type="application/ld+json"]').textContent)["@graph"].find((n) => n["@type"] === "BlogPosting");
    t.ok(posting.datePublished === "2026-12-08T07:00:00-05:00" && posting.author["@type"] === "Organization" && posting.author.name === "Hotel Luxury Supply" && posting.publisher.name === "Hotel Luxury Supply" && !JSON.parse(openings.querySelector('script[type="application/ld+json"]').textContent)["@graph"].some((n) => n["@type"] === "Person"), "preview note schema is the Organization at 07:00");
    t.ok(openings.title.length >= 44 && openings.title.length <= 60 && / \| (Hotel Luxury Supply|HL Supply)$/.test(openings.title), "preview document title is 44–60 with the brand suffix");
    t.ok(!openings.documentElement.outerHTML.includes("Do not publish this comment"), "preview HTML has no draft comment");
    const missing = [];
    const journalHrefs = [];
    NOTES.forEach((slug) => {
      const doc = new JSDOM(fs.readFileSync(path.join(previewDir, "journal", slug, "index.html"), "utf8")).window.document;
      doc.querySelectorAll("a[href]").forEach((a) => {
        const href = a.getAttribute("href");
        if (!href.startsWith("/") || href.startsWith("//")) return;
        if (href.startsWith("/journal/")) journalHrefs.push(href);
        const file = href.split("#")[0].split("?")[0];
        const rel = file.endsWith("/") ? file.slice(1) + "index.html" : file.replace(/^\//, "");
        if (!fs.existsSync(path.join(previewDir, rel))) missing.push(slug + " -> " + href);
      });
      doc.querySelectorAll("img[src]").forEach((img) => {
        const src = img.getAttribute("src").split("?")[0];
        if (src.startsWith("/assets/") && !fs.existsSync(path.join(previewDir, src.slice(1)))) missing.push(slug + " image " + src);
      });
    });
    t.ok(missing.length === 0, "every internal link and image in the forty-nine notes resolves" + (missing.length ? ": " + missing.slice(0, 6).join("; ") : ""));
    t.ok(journalHrefs.length >= NOTES.length && journalHrefs.every((h) => h === "/journal/" || h.startsWith("/journal/?") || /\/journal\/[a-z0-9-]+\/$/.test(h.split("?")[0])), "the link check includes /journal/ links, and each note URL has a trailing slash (" + journalHrefs.length + ")");
    const publishedIndex = ["sitemap.xml", "journal/rss.xml", "journal/index.json", "llms.txt"].map((rel) => fs.readFileSync(path.join(previewDir, rel), "utf8")).join("\n");
    t.ok(publishedIndex.includes("/journal/woven-totes-summer-2027-resort-retail-run/") && !publishedIndex.includes("woven-beach-totes-for-summer-2027-search-interest"), "sitemap, feed, index, and llms.txt use the renamed note only");
  } catch (e) {
    t.ok(false, "preview-all build failed: " + (e.stderr ? e.stderr.toString().slice(-600) : e.message));
  } finally {
    fs.rmSync(previewDir, { recursive: true, force: true });
  }

  async function axeClean(html, url, label) {
    const dom = new JSDOM(html, { url, pretendToBeVisual: true, runScripts: "outside-only" });
    // axe measures text with a canvas. jsdom has no canvas; a width proportional
    // to the string keeps the icon-ligature check from throwing.
    dom.window.HTMLCanvasElement.prototype.getContext = function () {
      return { measureText(text) { return { width: String(text || "").length * 8 }; }, fillRect() {}, getImageData() { return { data: [] }; } };
    };
    const axe = require("axe-core");
    dom.window.eval(axe.source);
    const results = await dom.window.axe.run(dom.window.document, {
      resultTypes: ["violations"],
      rules: { "color-contrast": { enabled: false } }
    });
    const msg = results.violations.map((v) => v.id + " (" + v.nodes.length + ") " + v.nodes.slice(0, 2).map((n) => n.target.join(" ")).join(" | ")).join("; ");
    t.ok(results.violations.length === 0, label + " axe clean" + (msg ? ": " + msg : ""));
  }
})().then(() => t.done()).catch((e) => { console.error(e); process.exit(1); });
