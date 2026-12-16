# HL Supply — Project Instructions for Claude Code

HL Supply is a bespoke product atelier for luxury hospitality (hotels, resorts,
private clubs, beach clubs, golf properties, spas, destination events). It sells
custom branded hotel supplies: bags, hats, bottles, flip-flops, leather goods,
slippers, accessories. B2B quote-based sales — **never** ecommerce checkout.

The owner is non-technical and busy with customers. He drives this repo
with one-line prompts. **When he says "run the roadmap" / "continue the
roadmap" (or similar), open `docs/ROADMAP.md` and execute unchecked phases
continuously, in order, without asking for new input between phases** — each
phase: implement, pass all tests, check off with a dated note, commit, push
`dev`, proceed to the next. Stop ONLY at the roadmap's defined blockers
(ASK THE OWNER items, steps only the owner can click, or an unfixable failing test);
never to ask "shall I continue?". Reversible decisions: decide yourself and
log them in the roadmap's Decision log.

## Mission

Launch fast, then engineer this site to dominate organic search and AI-engine
answers ("the standard on the internet for these products"). The strategy is in
`docs/SEO-MASTER-PLAN.md` — read it before any SEO/content phase. Everything is
reverse-engineered for compounding organic growth, MrBeast-style: every page has
a job, every job is measured, and measurements feed the next content cycle.

## Current state (v1.1.0-dev — catalog expansion + collections, pre-launch)

Zero frameworks. Source files are a hash-routed SPA (`index.html`,
`products.html`, `js/`, `css/`); **`node build.js` pre-renders every route
into `dist/`** (88 pages, 80 indexable) by running the same renderers in
jsdom under `<html data-static>`, and writes the catalog PDF. Cloudflare Pages
builds `dist/` from `main` (production) and `dev` (preview). `npm test` =
build + preview + eight suites (site, flows, dist, catalog-pdf, formspree,
lead, contrast, google-ads); `npm run lighthouse` enforces ≥ 95.

- URLs: `/`, `/products/`, `/products/:cat/` ×7, `/products/:cat/:slug/` ×39,
  `/collections/` + 5 collections, `/bespoke/`, `/quote/` (noindex),
  `/about/`, `/process/`, `/contact/`, `/catalog/` (the catalog PDF download), legal pages `/privacy/`, `/terms/`, `/cookie-policy/`, `/disclaimers/`, `/accessibility/`, `/refund-return-policy/` (noindex, ported from customhotelslippers.com, same company),
  `/guides/` + 12 guides (7 buying guides, 5 comparisons; the pets guide is not built),
  `/for/` + 6 program pages (golf-resorts, beach-clubs, spa-wellness,
  hotel-openings, corporate-retreats, incentive-travel), `/glossary/`,
  `/404.html`, legacy `.html` shims, `sitemap.xml`, `robots.txt`, `llms.txt`,
  `_headers`, `_redirects` (incl. `/for/golf-tournaments/` → golf-resorts),
  IndexNow key file.
- Catalog: 8 categories. **Pets** (`pets`, P-001–P-006) is a DRAFT category:
  specs pending the owner's sourcing confirmation, no photography (`noImage: true`
  → designed tint placeholder; schema omits the image). Games & Leisure
  (G-001–G-006) is parked as the 9th category.
- Collections (`js/collections.js`, Phase 8.4): poolside, beach-club,
  spa-suite, golf-club, sports-wellness. Cross-category curation rendered by
  `catalog.js` (`#/collections`, `#/collections/:slug`); products get a
  `collections` array; product pages show “Featured in”, category pages list
  the collections curating them, homepage cards link them. Categories remain
  the only canonical product URL. Hook CTAs go to `/bespoke/?collection=`.
- Positioning (2026-10-21): hotel/resort supplier first — ROOMS and RETAIL.
  Golf is property surface (pro shop, member gifts, amenity program), never an
  events vertical. Incentive travel is welcome-inbound, no-outbound.
- `js/routes.js` (load first): `HLRoutes.href("#/products/hats")` emits hash
  routes in SPA/preview mode and clean URLs in static mode. Never hard-code
  `products.html#/…` in renderers.
- Pre-rendered views carry `data-prerendered`; client JS hydrates only
  (catalog.js, bespoke-page.js, pages.js). `/quote/` renders client-side.
- Trust pages live in `js/pages.js` (registry: path, meta, schemaType,
  render). Content pages live in `content/guides/*.md`, `content/for/*.md`,
  `content/glossary.json` and are rendered by `scripts/content.js` +
  `scripts/markdown.js` (front matter; link shorthands `product:` `category:`
  `guide:` `for:` `collection:` `glossary:` `page:`; unknown targets fail
  the build).
- SEO: `scripts/seo.js` (JSON-LD graphs, sitemap, robots, llms.txt);
  `scripts/perf.js` (inline minified CSS, self-hosted fonts in `assets/fonts/`,
  deferred JS, image dimensions, eager LCP image). Meta fields: `metaTitle`,
  `metaDescription`, `keywords`, `directAnswer`, `faqs`, `guide` on categories;
  generated defaults on products.
- Leads: every form calls `HLLeads.send(type, payload)` → POST to Formspree
  (`js/leads.js`; form ids live only in `FORM_IDS`). Types: contact, concierge,
  quote, bespoke, mockup, catalog (lookbook and sample-kit are retired; their
  mapping stays for the rollback function). `functions/api/lead.js`
  (Resend) stays in the repo as an unused rollback and is not the live path.
  `HLLeads.track(name, props)` emits Plausible/GA4 custom events (Add to
  Quote, Instant Quote PDF, Quote Submit, Bespoke Submit, Mockup Request,
  Contact/Concierge Submit, Catalog Request/Download);
  a no-op unless the analytics snippet is enabled.
- Catalog PDF (2026-12-04; replaces the parked lookbook): every build writes
  `dist/downloads/hotel-luxury-supply-catalog.pdf` (35 US Letter pages, ~7 MB)
  from the live data, so its prices can never differ from the site.
  `scripts/catalog-pdf.js` is the layout (cover, welcome, contents, a chapter
  opener per category, two pieces to a page with photo, story, specifications
  and the full quantity ladder, a two-page price index, process, collections
  and bespoke, contact). `scripts/pdf.js` is the zero-dependency writer and
  `scripts/pdf-font.js` the TrueType shaper/subsetter (kerning, ligatures, the
  long-tailed Q). Type is the site's own: static Cormorant Garamond and Hanken
  Grotesk instances in `scripts/fonts/` (OFL; not published). Photos are
  `assets/catalog/<file>-print.jpg` (full resolution, q92, from `npm run
  images`, which also refuses a product photo fitted tighter than a 10%
  margin). Copy that does not fit its box throws and fails the build.
  `/catalog/` (js/pages.js) asks for name + email (lead type `catalog`), then
  starts the download; the file's address is not in the page HTML before that.
  Footer link on every page: “Download the Catalog (PDF)”. `/downloads/` is
  noindex + robots-disallowed. `tests/catalog-pdf.test.js` reads the PDF back
  and checks every piece, price, photo, page number and link against the data.
- Case studies (Phase 9.1): `content/work/*.md` (type work; see
  `content/work/_README.md`). The `/work/` section, footer link, and
  “Related projects” blocks on /for/ and collection pages exist only when a
  non-draft entry exists. Files starting with `_` are drafts (never built).
- Contact page CTA (Phase 9.5): call button + `config/site.json` →
  `contact.schedulingUrl` (empty → “Request a Call Back” mailto).
- Favicon (2026-12-04): circular HLS monogram from `assets/icons/` (ico 16/32/48, PNG 16/32/48/96/192/512, `assets/icons/favicon.svg` wrapper with a circle clip (moved off /favicon.svg to dodge the 7-day CDN cache of the old square mark), Apple touch and maskable squares on #11224B); every built page links the full set, including the 48 and 96 PNGs (multiples of 48px for Google Search/Ads); build writes `/favicon.ico`, `/apple-touch-icon.png`, `/site.webmanifest`; Organization schema `logo` points at the 512px icon. Source master: the owner's 6000px PNG.
- Config: `config/site.json` (analytics gate, verification tags),
  `config/indexnow.key`. The owner's click-steps: `docs/LAUNCH-CHECKLIST.md`.
  Keyword map: `docs/KEYWORD-MAP.md`. Decisions: `docs/ROADMAP.md` log.
- Images: `assets/catalog/` holds 39 product cutouts (opaque 1200×900 or 1600×1200 WebP, item fitted with an 11% margin on a neutral beige #F1ECE6; the baked files ARE the photography the owner supplied, never rebuild them from older git versions) and the lifestyle photography (JPEG masters with -<w>.webp variants). **Every file carries a descriptive, keyword-led SEO filename** (2026-12-03; map in `docs/IMAGE-FILENAMES.md`): products via `imageFile` in `js/products.js` (the slug stays the URL), categories via `image`/`imageSquare`. New photography: name it the same way, then `npm run images`. The Pets
  category, Guest Journey, and homepage collection cards use tint
  placeholders until photography day (`npm run images` after adding files). Product copy
  source of truth: HL Supply Product Catalog 2025-2026 + `docs/BRAND-BRIEF.md`
  (essence line: "We don't simply put hotel names on products. We help
  hotels create products worthy of carrying their names.").
- **Homepage is lifestyle-only: no pricing, MOQs, SKUs, or quote UI. Ever.**
- Published tier prices live in `js/products.js`. The product page, the quote
  line, and the quote summary calculate the active tier. A catalog card
  (category grid, collection grid, or any other `cardHTML` card) shows the
  ladder as "From $14.99 at 200 units", plus a smaller second line
  "As low as $7.50 at 5,000+" when the product has more than one tier. A
  single tier shows only the From line. Prices use two decimals and quantities
  use thousands separators. The MOQ row stays as it is and is not repeated in
  the price lines. A product with no tiers, or a null first price, shows
  "Request a quote". Every live product has a ladder, including the three
  sunglasses and the Wayfarer tag, Estate tray, and Link cable snap. Product
  JSON-LD `offers` repeats those published USD tiers: an AggregateOffer with
  `price` at the minimum quantity, `lowPrice`/`highPrice`, `offerCount`,
  `priceCurrency`, `availability` (`https://schema.org/OnlineOnly`), `url`,
  and one Offer per tier. A product with no numeric tier price gets no
  Product node. No `review` and no `aggregateRating`. The number on the page
  is a preliminary tier, confirmed on the quote.

## Brand system (non-negotiable)

- Palette (2026-11-23): sun white `#FCF8EE` (page), chalk `#FFFDF8` (cards,
  brighter sections), deep navy `#11224B` (brand: logo, text, dark sections,
  footer), navy-soft `#2A3A66`, ink `#222B45`, Mediterranean blue `#1D4E9E`
  (secondary; also focus rings and active states), sage `#A9C2AE` (decorative
  fills only, never text), clementine `#EE5E22` (highlight: fills and rules
  only, never text or 1px lines on light; primary solid button with `#0A1020`
  label, hover `#D9521A`), deep clementine `#B5410F` (text-safe warm text and
  invalid states), canvas `#F1E9D8` / `#E4D9C2` (borders and hovers only),
  chrome `#9AA3B5` / chrome-text `#56617A`. Text on navy is sun white; blue is
  never text on navy. CSS vars in `css/styles.css` keep their historical
  names (`--ivory`, `--cream`, `--navy`, `--green`, `--pool`, `--terracotta`…).
  No gold, no black-and-gold, no bright gradients, no cartoons.
- Type: Cormorant Garamond (display serif; 500 at display sizes, 600 below
  ~24px, never under 16px, true italic as a sparing accent) + Hanken Grotesk
  (body sans; 300 body, 400–500 buttons/nav/small UI). Self-hosted latin
  woff2 in `assets/fonts/`. Letterspaced-uppercase labels, CTAs and chips
  stay as they are. No weight 700 exists: bold resolves to 500.
- Voice: French Riviera, yacht club, hotel stationery. Editorial, calm.
- Language: Quote Cart, Project Selections, Add to Quote, Submit to Concierge,
  Request Mockup, Bespoke. **Never:** Buy Now, Add to Cart, Checkout, Payment,
  sale/discount language, swag, merch, fake reviews, fake client names.
- Published numbers in `js/products.js` calculate automatically. A null price
  on a future product shows "Request a quote", not a dollar placeholder.

## Hard-won engineering rules (bugs we already paid for)

1. `[hidden] { display:none !important; }` global guard exists in styles.css —
   never create a fixed full-screen layer hidden only by the `hidden` attribute.
2. Interactive state updates must be **scoped to their container** (see
   `scopeFor()` in catalog.js) — duplicate slugs must never coexist in the DOM
   (views are cleared on route change).
3. Navigation never depends on `location.hash` being writable (sandboxed
   iframes reject it) — the router accepts explicit route strings.
4. Every suite must pass before any commit: routing, links (validates every
   href on every rendered view), overlay regression (hit-test class of bugs),
   preview click-through, user flow, quote E2E, bespoke E2E.

## Testing

`npm test` builds `dist/` and the single-file preview, then runs the jsdom
suites in `tests/`: `site.test.js` (data integrity, every SPA view, 1,500+
link audit, pricing/tier interactions, info pages), `flows.test.js` (quote,
bespoke, drawer and preview click-throughs, lead POST payloads) and
`dist.test.js` (every URL exists, per-page SEO head, JSON-LD, sitemap/robots/
llms, performance invariants, hydration without re-render, content pages,
inbound-link mesh, orphan crawl, catalog download page, case-study fixture build),
`catalog-pdf.test.js` (the PDF read back: every piece, tier price, photograph,
page number, link, embedded font; the shaper against frozen values) and
`lead.test.js` (the Pages Function: validation, honeypot, delivery,
auto-reply). `npm run lighthouse` audits dist/ with a
≥ 95 budget (needs Chrome; not part of `npm test`). **No phase is complete
until all suites pass.** Add a regression test for every bug fixed.

## Company facts (from the catalog & brief — use everywhere relevant)

- Domain: **hotelluxurysupply.com** · Email: info@hotelluxurysupply.com ·
  Phone: +1 (302) 203-9882 · Address: 24a Trolley Sq. Unit #4143, Wilmington, DE 19806. Footer, contact page,
  Organization schema, PDFs and lead emails carry these.
- Clientele: five-star resorts, luxury hotel groups, independent and boutique
  luxury properties. Positioning: bespoke product design & development, not a
  merchandise supplier; the catalog is "a starting point for inspiration."

## Branching & publish discipline (IMPORTANT)

**Since 2026-12-03 every fix goes straight live** (the owner: "from now on, all fixes go
straight live"). The site on `main` is the full site, not a coming-soon page.

- Work on the current working branch (`copy-fixes` while the copy pass runs, otherwise
  `dev`). Commit and push it after every change with every suite green (`npm test`:
  site, flows, dist, catalog-pdf, formspree, lead, contrast, google-ads).
- **Then publish the same change immediately**: fetch, merge `origin/main` into the working
  branch if it moved (other people merge PRs to main), re-run `npm test` on the merged
  result, push the working branch, fast-forward `main` to it (`git push origin HEAD:main`),
  bring `dev` up to date the same way (merge when it is not an ancestor), and run
  `npm run indexnow`.
- Never push to `main` with a failing suite. Never force-push. If the merge from main
  conflicts, resolve, test, then publish.
- Tag a release (`vX.Y.Z`) at natural milestones, not on every push.

## Deployment model

GitHub repo → Cloudflare Pages (build command `node build.js`, output `dist`,
production branch `main`, preview branches all). The deployed site is plain
HTML. `functions/api/lead.js` ships with the site as an unused Resend rollback; Formspree is the live lead path. Claude Code runs the
build, tests, commit, and push; "deploy" = `git push`. After a publish to
`main`: tag the release and run `npm run indexnow`.
