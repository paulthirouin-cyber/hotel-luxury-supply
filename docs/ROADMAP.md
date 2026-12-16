# HL Supply — Build Roadmap (executed by Claude Code)

**Standing instruction — CONTINUOUS MODE:** when the owner says "run the roadmap"
(or "continue the roadmap", or similar), execute unchecked phases below IN
ORDER, one after another, WITHOUT waiting for new input between phases. For
each phase: implement → run ALL test suites → update this file (check the
box, add a one-line dated note of what shipped and any decisions made) →
commit with a descriptive message → push `dev`. Then immediately start the
next phase. Keep going until you hit a TRUE blocker, meaning only:
  (a) an item explicitly marked **ASK THE OWNER**,
  (b) a step only the owner can physically do (Cloudflare/DNS/account clicks —
      then print his exact click-by-click instructions, continue any phases
      that don't depend on it, and only stop when nothing else can proceed),
  (c) a failing test you cannot fix after honest attempts.
Never stop just to report progress or ask "shall I continue?" — the answer
is always yes. For decisions that are reversible, decide yourself and log it
in the Decision log. When you do stop, summarize everything completed, list
exactly what you need from the owner, and say that "continue the roadmap" resumes
from the next unchecked item. This file is the single source of progress —
any new session reads it and knows precisely where things stand.
Strategy context: `docs/SEO-MASTER-PLAN.md`. Project rules: `CLAUDE.md`.

---

## Phase 0 — Repo, tests, and deploy pipeline
- [x] 0.1 The GitHub repo already exists: **hotel-luxury-supply**, cloned at
      `C:\Users\hlsup\OneDrive\Documents\hotel-luxury-supply`. All site
      files were placed directly into the clone on 2026-10-19 (the stub index
      was replaced). First session: run `npm install` + `npm test`, then
      `git add -A`, commit everything, push to origin `main` ONCE as the
      baseline, then immediately create and switch to a **`dev`** branch and
      push it. From here on, all work lives on `dev` (see CLAUDE.md
      "Branching & publish discipline"); `main` changes only when the owner says
      "publish to live".
      **OneDrive caveat:** a git repo under OneDrive causes sync/lock trouble
      (especially `.git` and `node_modules`). Recommend to the owner moving the
      clone to `C:\Users\hlsup\Projects\hotel-luxury-supply` (print exact
      GitHub Desktop or robocopy steps and offer to do it); GitHub is the
      backup, not OneDrive. Proceed either way if he declines.
      ✔ 2026-10-20: Node 24 LTS installed (was missing on this PC), npm install + all suites green, baseline committed to main (4a7481b), `dev` created and pushed. OneDrive move recommended to the owner (steps in session summary); proceeding in place.
- [x] 0.2 Test suites live in `tests/` (`site.test.js`: data integrity, catalog
      imagery, all 48 views, 1,500+ link audit, pricing interactions, routing,
      not-found, overlay guard; `flows.test.js`: quote E2E, bespoke E2E, preview
      sandbox click-through). All green. *(Pre-built 2026-10-19 during catalog
      integration; keep extending with a regression test per bug.)*
- [x] 0.3 Verify `git remote -v` points at the existing GitHub repo. Print
      the exact Cloudflare Pages connection steps for the owner (one-time, ~15 min):
      production branch **`main`**, preview branches **all** (so `dev` gets
      its own URL), for now NO build command, output directory `/`. Tell the owner
      his two URLs: `<project>.pages.dev` = live lane (only updates on
      publish), `dev.<project>.pages.dev` = the building site he reviews.
      Optional, offer it: protect preview URLs with Cloudflare Access so only
      he can view them. (Phase 1 switches Pages to build command
      `node build.js`, output `dist/`.)
      ✔ 2026-10-20: remote verified (the hotel-luxury-supply repository). Cloudflare Pages click-steps printed for the owner with build `node build.js`, output `dist` (Phase 1 already landed, so the no-build interim is skipped). OWNER ACTION PENDING: connect Pages.
      ◻ 2026-10-20 THE OWNER: connect Cloudflare Pages — exact clicks in `docs/LAUNCH-CHECKLIST.md` §1 (build `node build.js`, output `dist`, preview branches = all). Blocks the preview URL.

      ✔ 2026-10-21: Cloudflare Pages is connected — `hotel-luxury-supply.pages.dev` (live lane, baseline only) and `dev.hotel-luxury-supply.pages.dev` (review lane) both resolve. Every push to `dev` now rebuilds the preview.
## Phase 1 — Static pre-rendering (THE SEO unlock)
- [x] 1.1 `build.js`: generate real URLs into `dist/` from the data files:
      `/`, `/products/`, 7× `/products/:cat/`, 39× `/products/:cat/:slug/`,
      `/bespoke/`, `/quote/` (noindex), `/404.html`. Full content in HTML
      source; existing JS hydrates interactivity (quantity, tiers, quote,
      drawers, menus) on top without re-rendering what's already there.
      ✔ 2026-10-20: `build.js` renders 51 pages into dist/ (49 indexable) by running the browser renderers in jsdom under `<html data-static>`; views carry `data-prerendered` and catalog.js / bespoke-page.js hydrate without re-rendering.
- [x] 1.2 Shared head partial: per-page title/meta/canonical/OG from new
      `metaTitle`/`metaDescription`/`keywords` fields added to
      `js/categories.js` and `js/products.js` (generate sensible defaults).
      ✔ 2026-10-20: `metaTitle` / `metaDescription` / `keywords` added to all 7 categories (hand-written) and generated for 39 products; build emits title, description, keywords, canonical, OG/Twitter, theme-color; /quote/ and /404.html are noindex.
- [x] 1.3 Clean-URL internal links everywhere; hash-route redirect shim for
      old links; `category.html`/`product.html` stubs redirect to clean URLs.
      ✔ 2026-10-20: new `js/routes.js` (HLRoutes) emits hash routes in SPA/preview mode and clean URLs in static mode; every renderer uses it. Hash shim (`/#/...` → clean URL) plus dist shims for products.html / category.html / product.html.
- [x] 1.4 Port the test suites to run against `dist/` (every URL exists, every
      link resolves, every interactive flow still passes). All green.
      ✔ 2026-10-20: `tests/dist.test.js` — all URLs exist, per-page SEO head, 1,409 links + images resolve, content in source, hydration without re-render, quote cart from storage, bespoke prefill via ?query, legacy redirects. `npm test` = build + preview + 3 suites. ALL GREEN.

## Phase 2 — Technical SEO layer
- [x] 2.1 JSON-LD: Organization + WebSite (all pages), CollectionPage+ItemList+
      BreadcrumbList (categories), Product+BreadcrumbList (products — NO fake
      prices). Validate with a schema test in the suite.
      ✔ 2026-10-20: `scripts/seo.js` emits one JSON-LD @graph per page: Organization + WebSite everywhere; CollectionPage + ItemList + BreadcrumbList (landing, categories); Product (sku=ref, brand, material, MOQ property, NO offers) + ItemPage + BreadcrumbList (products); FAQPage (categories, bespoke). Dist suite validates every block, breadcrumb and list URL, and asserts no price keys.
- [x] 2.2 `sitemap.xml` + `robots.txt` (allow GPTBot, ClaudeBot, PerplexityBot,
      Google-Extended, CCBot; disallow /quote/) + `llms.txt` generated by build.
      ✔ 2026-10-20: build writes `sitemap.xml` (49 indexable URLs, lastmod), `robots.txt` (allow all + GPTBot/ClaudeBot/PerplexityBot/Google-Extended/CCBot/OAI-SearchBot…, disallow /quote/, Sitemap line) and `llms.txt` (company essence, key facts, every category + product URL with ref/MOQ/customization).
- [x] 2.3 FAQ blocks (4–6 real buyer Q&As, FAQPage schema) on all 7 category
      pages + /bespoke/; direct-answer opening paragraph on each category page.
      ✔ 2026-10-20: 5–6 verified-fact FAQs + a direct-answer paragraph per category in `js/categories.js` (rendered by catalog.js above the grid / in a FAQ section), 6 bespoke FAQs in `bespoke-page.js`; FAQPage schema text is asserted equal to the visible text. Category pages also gained a keyword h2 ("Custom hats for hotels, resorts, and clubs").
- [x] 2.4 Performance pass: self-host fonts (swap+preload), inline critical
      CSS per template, defer JS, width/height on media. Add a Lighthouse CI
      check; budget: Perf/SEO/A11y/Best ≥ 95.
      ✔ 2026-10-20: self-hosted display serif + body sans variable woff2 (swap, preloaded; Marcellus + Jost at the time, replaced by Cormorant Garamond + Hanken Grotesk on 2026-11-19), all CSS inlined + minified per page, scripts deferred, width/height on every image, LCP image eager + fetchpriority=high, SVG favicon, WCAG-AA text tones (`--chrome-text`, `--terracotta-text`), heading order fixed. `npm run lighthouse` (scripts/lighthouse.js + gzip static server) budget ≥95: home 99/100/100/100, catalog 100/100/100/100, category 95/100/100/100, product 97/96/100/100, bespoke 100/100/100/100 (mobile).

## Phase 3 — Trust & entity pages (E-E-A-T)
- [x] 3.1 `/about/` — the atelier story, process, expertise (brand voice).
      ✔ 2026-10-20: `/about/` written from docs/BRAND-BRIEF.md (who we are, philosophy, catalog-as-starting-point, approach to luxury, value, how we work) with the essence line as a pull quote; AboutPage schema. Lives in `js/pages.js` with the other trust pages.
- [x] 3.2 `/contact/` — concierge contact page (reuse drawer form inline).
      ✔ 2026-10-20: `/contact/` with NAP block (email, phone, domain), what-to-include list, inline concierge form (honeypot, validation, success state) posting through `js/leads.js`; ContactPage schema. Homepage keeps the bell drawer, which now also posts leads.
- [x] 3.3 `/process/` — Select → Customize → Produce expanded with timelines.
      ✔ 2026-10-20: `/process/` — Select → Customize → Produce → Deliver with roles per step, a milestone/timing table (4–6 weeks after proof approval), minimums + tiers paragraph and a direct-answer opener.
- [x] 3.4 Footer/legal: privacy + terms placeholders, NAP block, copyright.
      ✔ 2026-10-20: footer on every page links Products / Bespoke / Process / About / Contact / Collections, carries the NAP line (© HL Supply · hotelluxurysupply.com, email, phone) and Privacy / Terms (plain-language placeholders at `/privacy/`, `/terms/`, noindex until counsel text lands). Header nav is now Products · Bespoke · Process · About · Concierge.
- [x] 3.5 Wire all forms (concierge, quote submit, bespoke, mockup) to a real
      endpoint: Cloudflare Pages Function or Formspree → email to the owner.
      ASK THE OWNER: which email receives leads. Store submissions as before too.
      ✔ 2026-10-20: all five forms (contact, concierge bell, quote submit, bespoke, mockup) call `HLLeads.send()` → POST `/api/lead` (Cloudflare Pages Function `functions/api/lead.js`, honeypot + validation, emails via Resend) and mirror to a local outbox; the UX never waits on the network. Tests assert the POST payload for each form. **ASK THE OWNER (not blocking the build):** which inbox receives leads (default info@hotelluxurysupply.com) and create a free resend.com key → set `RESEND_API_KEY`, `LEAD_TO`, `LEAD_FROM` in Pages → Settings → Environment variables. Until then the endpoint answers 202 and nothing is emailed.
      ◻ 2026-10-20 THE OWNER: create Resend key + set `RESEND_API_KEY`, `LEAD_TO`, `LEAD_FROM` in Pages env vars — `docs/LAUNCH-CHECKLIST.md` §2. Until then /api/lead answers 202 and nothing is emailed.

## Phase 4 — Content engine, wave 1 (cornerstones)
- [x] 4.1 `/guides/` template + index page, Article schema, build integration.
      ✔ 2026-10-20: content engine = `scripts/markdown.js` (front matter, headings, lists, tables, quotes, internal link shorthands `product:` `category:` `guide:` `glossary:` `page:`, glossary auto-linking) + `scripts/content.js` (guide template with breadcrumb, meta, reading time, sticky TOC, direct answer, product grid for the whole category, related guides; guides index; glossary). `/guides/` index + Article/FAQPage/BreadcrumbList schema; unknown internal links fail the build.
- [x] 4.2 Write the 7 category buying guides (1,500–2,500 words each, brand
      voice, FAQ block, direct-answer intro, links to every category product).
      ✔ 2026-10-20: seven buying guides in `content/guides/*.md` (bags, hats, bottles, flip-flops, leather goods, slippers, accessories), each ≥ 1,400 body words (Article wordCount asserted), brand voice, direct-answer intro, comparison table, brief-writing + common-mistakes sections, 6 FAQs, links to every product in the category, the category, the glossary, and the Bespoke Atelier. Facts drawn only from `js/products.js`.
- [x] 4.3 `/glossary/` with 30+ hospitality-customization terms.
      ✔ 2026-10-20: `/glossary/` with 47 terms in `content/glossary.json` (MOQ, tiers, proof, mockup, embroidery, deboss, emboss, laser etching, Pantone, vector design, digitizing, lead time, materials, cap constructions, programs…), alphabetical index, anchor per term, related links resolved against live data, DefinedTermSet schema.
- [x] 4.4 Internal-link mesh pass: category ↔ guide ↔ glossary ↔ products.
      Link-audit test extended to cover all new pages.
      ✔ 2026-10-20: link mesh — category pages link their guide + glossary (`#categoryGuide`), product pages link the category guide, guides link every product/category/glossary/bespoke and auto-link glossary terms (≥ 3 per guide), glossary links products/categories/guides/pages, llms.txt + sitemap include guides and glossary. Dist suite asserts every product page receives ≥ 3 inbound internal links site-wide and every glossary anchor referenced anywhere exists. Lighthouse: guide 99/100/100/100, glossary 100/100/100/100.

## Phase 5 — Content engine, wave 2 (verticals + comparisons)
- [x] 5.1 5 use-case pages: /for/golf-tournaments/, /for/beach-clubs/,
      /for/spa-wellness/, /for/hotel-openings/, /for/corporate-retreats/.
      ✔ 2026-10-20: five use-case pages in `content/for/*.md` → `/for/golf-tournaments/`, `/for/beach-clubs/`, `/for/spa-wellness/`, `/for/hotel-openings/`, `/for/corporate-retreats/` (+ `/for/` index). Each ≥ 900 words, direct-answer opener, `products:` list spanning ≥ 3 categories rendered as cards, timeline table, 5 FAQs, Article + FAQPage + BreadcrumbList schema. Homepage collection cards and the new footer Resources column link them.
- [x] 5.2 5 comparison guides (embroidery vs deboss vs etch; canvas vs woven;
      bottle sizes; slipper materials; tote styles).
      ✔ 2026-10-20: five comparison guides at `/guides/…/` (`type: comparison`): embroidery vs deboss vs laser etching; canvas vs woven leather tote; 350 ml vs 500 ml bottles; slipper materials (terry/waffle/knit/eco); tote styles. Comparison table + FAQs + compared products as cards; guides index now sections buying guides, comparisons, and programs.
- [x] 5.3 Update keyword map from `docs/KEYWORD-MAP.md` if the owner has committed
      research; otherwise proceed with defaults.
      ✔ 2026-10-20: no `docs/KEYWORD-MAP.md` existed, so the default map was written from the catalog + content engine (every live page with P/S keywords, product-page generation rule, next 7 content slots, rules). Research from the claude.ai project gets committed here and the next cycle executes against it.

## Phase 6 — Launch checklist (needs the owner, ~45 min total, guided)
- [ ] 6.1 Domain **hotelluxurysupply.com** (already in use — see catalog back page)
      pointed at Cloudflare Pages — custom domains attach to the PRODUCTION
      (`main`) deployment only; `dev` previews stay on pages.dev. Print exact
      DNS steps for its registrar. Confirm with the owner before cutover — this is
      the one moment the public site changes.
      ◻ 2026-10-20 prepared: DNS cutover steps (Cloudflare nameservers or registrar CNAME/ALIAS) written in `docs/LAUNCH-CHECKLIST.md` §3. THE OWNER: run them only when saying "go live".
- [ ] 6.2 Google Search Console + Bing Webmaster verified (DNS TXT — print
      exact records); sitemap submitted; IndexNow key generated + installed.
      ◻ 2026-10-20 prepared: IndexNow key generated (`config/indexnow.key`), published by the build at `/<key>.txt`, `npm run indexnow` submits every sitemap URL (run after each publish). GSC/Bing DNS-TXT steps in `docs/LAUNCH-CHECKLIST.md` §4. THE OWNER: verify both properties + submit the sitemap once the domain is live.
- [ ] 6.3 Analytics installed (Plausible default; ASK THE OWNER only if he wants GA4).
      ◻ 2026-10-20 prepared: analytics snippet is build-time and gated by `config/site.json` (`analytics.enabled`, provider plausible|ga4; never on noindex pages). THE OWNER: create the Plausible site (or say "use GA4 with G-…") then "enable Plausible".
- [x] 6.4 Final pre-launch audit: all suites + Lighthouse + schema validation +
      crawl of dist/ for orphans. Tag `v1.0.0`.
      ✔ 2026-10-20: pre-launch audit — all three suites green (76 pages, orphan crawl: every page reachable ≤ 3 clicks from home), JSON-LD validated per page type by the dist suite, `_headers` (security + immutable asset caching), image pipeline (`npm run images`: WebP heroes + 480px card variants with srcset/sizes, sharp as devDependency) brought forward from Phase 7 to clear the budget on image-heavy category pages. Lighthouse on 10 representative pages ≥ 95 (see Decision log). Tagged `v1.0.0-rc.1` on dev; `v1.0.0` is applied at publish.

## Phase 7 — Recurring (after launch; run on request)
- [ ] "run the monthly SEO review" → the §8 measurement loop in the master
      plan: ingest GSC export from `data/gsc/`, classify, fix strike-distance /
      CTR / decay pages, extend keyword map, append to `docs/SEO-LOG.md`.
- [ ] "continue the content calendar" → next 2–3 pieces from the keyword map.
- [ ] Photography day: when real images land in `assets/photos/`, build the
      image pipeline (AVIF/WebP, srcset, lazy, alt from imageLabel) and swap
      placeholders site-wide.
- [ ] Pricing day: when the owner supplies numbers, fill `price` values in
      `js/products.js`; totals/schema update automatically; verify with tests.

---

## Phase 8 — Catalog expansion & repositioning (added 2026-10-21 from the strategy session)

*Business context for every item below: HL Supply is a hotel/resort supplier
first — ROOMS and RETAIL. Golf is property surface (pro shop, member gifts),
never an events vertical. Incentive travel (MICE) is a welcome-inbound,
no-outbound secondary channel. All work on `dev`; keep every suite green and
update ALL count assertions deliberately (products 39→45, categories 7→8).*

- [x] 8.1 **Eighth category: Pets** (slug `pets`, display name "Pets",
      positioned as "The Pet Collection"). Rationale (the owner, 2026-10-21):
      selection filter = merch-type, NO incumbent industry supplier,
      strictly one-size, never clothing. Pets wins on all counts: luxury
      properties now run VIP pet programs with nothing branded behind
      them — no "hotel pet amenities" supplier exists, so HL Supply can
      be first to define the category. Reuses existing methods (laser-
      etched stainless like bottles, debossed vegan leather like trays,
      embroidery/print). Serves both engines: in-room pet program (bowl +
      toy waiting in the room) and boutique retail (guests photograph
      pets in branded gear — organic social from every stay).
      Category data in `js/categories.js` (tagline "Etched Steel &
      Debossed Leather"; line "Bowls, bandanas, and leads made for the
      four-legged guest."; hand-written metaTitle/description; keywords:
      hotel pet amenities, pet friendly hotel supplies, custom dog
      bandana, luxury hotel pet program, branded pet amenities; 5–6 FAQs
      + direct-answer opener per the Phase 2.3 pattern). Six DRAFT
      products in `js/products.js` (flag in a code comment: specs pending
      the owner's sourcing confirmation — adjust freely later; all one-size,
      no beds or collars):
      P-001 The Companion Bowl — laser-etched stainless steel, non-slip
        base, any custom color, MOQ 100 (t100);
      P-002 The Scout Bandana — printed or embroidered, one-size tie
        style, any custom color, MOQ 200 (t200);
      P-003 The Promenade Leash — woven lead with metal hardware and a
        debossed vegan leather handle wrap, MOQ 100 (t100);
      P-004 The Voyager Travel Bowl — foldable, printed logo, MOQ 200
        (t200);
      P-005 The Beacon Waste-Bag Pouch — debossed vegan leather with
        clip, MOQ 100 (t100);
      P-006 The Harbor Rope Toy — custom colors with woven label,
        MOQ 200 (t200).
      No catalog photography exists for these: use the designed tint
      placeholders (the pre-image pattern), add them to the photography-
      day shot list, descriptions in catalog voice with features/specs
      rows matching existing conventions.
      *(Games & Leisure — G-001–G-006 specs preserved in the project
      playbook — is the designated 9th category for a later phase.)*
      ✔ 2026-10-21: `pets` category (The Pet Collection) added to `js/categories.js` with hand-written meta, 5 keywords, direct answer, 6 FAQs, bespoke CTA, guide pairing; six DRAFT pieces P-001–P-006 in `js/products.js` (`noImage: true` → designed tint placeholder; code comment flags specs pending sourcing). Image-less products/categories are now first-class: build meta, JSON-LD (no fake image), preview builder, and all three suites handle them. Bespoke form lists Pets; Guest Journey chips add Pets to Arrival and The Suite. 84 pages (80 indexable), all suites green.
- [x] 8.2 Write the eighth category buying guide (`content/guides/`,
      ≥1,400 words, Phase 4.2 conventions, angled as "building a hotel
      pet program": comparison table — etched steel vs debossed leather
      vs printed textile by use —, in-room program vs retail section,
      brief-writing section, 6 FAQs, links to all six products +
      glossary + bespoke). Pair it in `js/categories.js`. Add pet
      amenity program and any new finishing terms to the glossary.
      ✔ 2026-10-21: `content/guides/custom-hotel-pet-amenities.md` (≈1,650 words): finish comparison table (etched steel vs debossed leather vs printed textile), in-room vs retail section, brief-writing section, common mistakes, 6 FAQs, links to all six pieces + category + glossary + bespoke. Glossary +3 terms (pet amenity program, woven label, powder-coat finish; 50 total).
- [x] 8.3 **Catalog symmetry:** /products/ landing renders the 8 category
      cards as a clean symmetric 4×2 grid; homepage atelier section stays
      editorial (Bags feature card) but balances to 8 cards with no orphan
      row. Guest Journey chips: add "Pets" to the Arrival and The Suite
      scenes (the pet arrival gift and the in-room program are the two
      natural moments).
      ✔ 2026-10-21: /products/ landing is a symmetric 4×2 grid (`.ccard` span-4 tail rule removed; 2-up / 1-up at breakpoints); homepage atelier grid balances 8 cards as feature + 4 small | small + wide + small (slippers small, accessories wide, pets small) — regression test asserts the grid closes with no orphan row.
- [x] 8.4 **Collections layer** (cross-category curation; categories remain
      the single canonical product URL — collections list and link, never
      duplicate pages): `js/collections.js` with five collections —
      poolside, beach-club, spa-suite, golf-club, sports-wellness — each
      with brand-voice intro, buyer framing, and tailored bespoke hook
      (sports-wellness: golf, tennis, fitness, spa; hook offers tennis/
      padel program development). `collections` array field on products.
      Suggested memberships (Claude Code finalizes sensibly): poolside =
      signature-tote, nautical-striped-tote, riviera-bucket-hat,
      essential-flip-flop, pilot-aviator-sunglasses, marquis-bottle;
      beach-club = nomad-drawstring-tote, canvas-flip-flop, impression-
      sand-print-flip-flop, summit-trucker-hat,
      petite-mini-tote; spa-suite = all slippers, solace-sleeping-
      mask, vanity-bathroom-box, hideaway-tissue-box-cover, marquis-
      bottle; golf-club = fairway-golf-cap, regent-classic-cap, heritage-
      dad-hat, canopy-premium-umbrella, wayfarer-luggage-tag, vanguard-
      bottle; sports-wellness = aero-sports-cap, fairway-golf-cap,
      zenith-yoga-mat, vanguard-bottle, nomad-drawstring-tote, clarity-
      lens-cloth. Pet products need no collection membership for now
      (collections are optional per product); a sixth "Pet Program"
      collection can come later if the category earns it. Pages:
      /collections/ index + /collections/<slug>/ pre-rendered like
      categories (CollectionPage + ItemList + BreadcrumbList schema,
      direct-answer opener, product cards without pricing, bespoke CTA).
      Product pages show "Featured in: <collections>" links. Homepage
      collection cards link to the real /collections/ pages now (add a
      Sports & Wellness card; retire the /for/beach-clubs/ stand-in).
      Collection keywords: hotel fitness amenities, resort wellness
      products, golf resort merchandise, hotel spa amenities, hotel pool
      amenities.
      ✔ 2026-10-21: `js/collections.js` holds five collections (poolside, beach-club, spa-suite, golf-club, sports-wellness) with brand-voice intro, buyer framing, direct answer, tailored bespoke hook (sports-wellness offers tennis/padel program development) and memberships; it annotates every product with `collections`. `/collections/` + 5 pages pre-rendered by `catalog.js` (CollectionPage + ItemList + BreadcrumbList, direct-answer opener, product cards without pricing, hook CTA to `/bespoke/?collection=`, which prefills category + notes). Product pages show “Featured in”; category pages list the collections curating them; homepage cards (now 5, 3-up + 2-wide, no orphan) link the real pages and the /for/beach-clubs stand-in is retired; footer “Collections” links the index. Also fixed the duplicated Resources column in the products.html footer. 90 pages (86 indexable), all suites green.
- [x] 8.5 **/for/ repositioning to match the business:** rename
      /for/golf-tournaments/ → /for/golf-resorts/ (content reframed to
      on-property: pro shop retail, member gifts, amenity program; redirect
      the old URL in dist + sitemap swap); retitle corporate-retreats
      toward "Groups & Retreats at Your Property"; ADD
      /for/incentive-travel/ (incentive travel houses, DMCs, corporate
      event agencies; room drops, welcome gifts; steer copy toward the
      100-MOQ items and the Petite Mini Tote as the room-drop vehicle;
      keywords: incentive trip gifts, room drop gifts, corporate incentive
      travel welcome gifts). Update docs/KEYWORD-MAP.md: tilt primary
      vocabulary to hotel amenities supplier / custom hotel room amenities /
      hotel boutique merchandise + the pet and incentive terms; drop
      tournament-first terms.
      ✔ 2026-10-21: `/for/golf-tournaments/` → `/for/golf-resorts/` (content rewritten around the three on-property surfaces: pro shop retail, member gifts, amenity program; links the Golf & Club collection); `_redirects` carries the 301 and the old URL is gone from dist and the sitemap. `/for/corporate-retreats/` retitled “Custom Welcome Kits for Groups and Retreats at Your Property” (slug kept). New `/for/incentive-travel/` (incentive houses, DMCs, event agencies; room-drop format with the Petite Mini Tote as the vehicle; 100-MOQ pieces steered; keywords incentive trip gifts / room drop gifts / corporate incentive travel welcome gifts). Footers list Golf Resorts, Groups & Retreats, Incentive Travel. `docs/KEYWORD-MAP.md` gains a Vocabulary section (hotel amenities supplier / custom hotel room amenities / hotel boutique merchandise + pet and incentive terms; tournament-first terms dropped) plus rows for pets, the five collections, the pet guide, and incentive travel. Markdown link shorthands now include `for:` and `collection:` (previously `for:` was declared but never parsed). 91 pages (87 indexable), all suites green.
- [x] 8.6 Propagate: sitemap, llms.txt, footer Resources, internal-link
      mesh (each new product ≥3 inbound links; each collection linked from
      homepage + relevant categories), CLAUDE.md + SEO plan count updates
      (8 categories / 45 products / collections layer), extend all suites
      (collections render, memberships link back, redirects work, new
      category passes every category-level assertion). Lighthouse spot-check
      a collection page + the towels category ≥95.

      ✔ 2026-10-21: sitemap/llms.txt/footers/link mesh verified by the dist suite (every product ≥3 inbound links incl. the six pet pieces; every collection linked from the homepage and from every category it curates). CLAUDE.md “Current state” rewritten for v1.1.0-dev (8 categories / 45 products / collections layer / 6 programs / positioning note); SEO master plan page inventory and keyword architecture updated (collections + pets). Suites extended: collections render + hydration, memberships link back, golf 301, footer column count, draft-product placeholders. Lighthouse (mobile): /collections/poolside/ 96, /products/pets/ 99, /for/incentive-travel/ 96, /products/pets/companion-bowl/ 99 — all ≥95 (the roadmap's “towels” category does not exist; pets was audited instead).
## Phase 9 — Conversion & proof (added 2026-10-21)

- [x] 9.1 /work/ case-study section: template + index (`content/work/*.md`,
      Article schema, same pipeline), placeholder-free — renders only when
      the owner adds entries; /for/ and collection pages link related work when
      it exists.
      ✔ 2026-10-21: case-study pipeline in `scripts/content.js` (`content/work/*.md`, type work, `propertyType`, `programs:`, `collections:`, `products:`; `_`-prefixed files are drafts and never build; `_README.md` documents the format for the owner). Placeholder-free: `/work/`, its footer link, sitemap entry, and the “Related projects” blocks on /for/ and collection pages exist only once a real entry exists. Article schema with breadcrumb through /work/. The dist suite proves the whole pipeline with a draft fixture built into `dist-worktest/` under `HL_INCLUDE_DRAFTS=1` and deleted afterwards, and asserts the live build carries nothing.
- [x] 9.2 Lookbook lead magnet: generate a lookbook PDF from catalog data at
      build time, gate the download behind an email field wired through
      HLLeads; thank-you state offers the sample kit.
      ✔ 2026-10-21: `scripts/pdf.js` (zero-dependency PDF writer: Helvetica, WinAnsi, JPEG XObjects, wrapped text) + `scripts/lookbook.js` build `dist/downloads/hl-supply-lookbook.pdf` (16 pages, ~1.5 MB, no prices) from the same data at every build; `npm run images` now also emits `<slug>-print.jpg` (baseline JPEG on brand cream) for embedding. `/lookbook/` (js/pages.js) gates the download behind name + work email (lead type `lookbook`), tracks the download, and the thank-you state offers the sample kit (lead type `sample-kit`). Linked from the footer Resources column and the catalog landing; `/downloads/` is noindex (header + robots) with a one-day cache. Lighthouse /lookbook/ 100/100/100/100.
- [x] 9.3 Plausible custom events: add-to-quote, instant-quote PDF, quote
      submit, bespoke submit, lookbook download (only when analytics
      enabled).
      ✔ 2026-10-21: `HLLeads.track(name, props)` (Plausible, GA4 fallback, silent no-op otherwise) wired to Add to Quote, Instant Quote PDF, Quote Submit, Bespoke Submit (page + drawer), Mockup Request, Contact Submit, Concierge Submit, Lookbook Request / Download, Sample Kit Request. Flows + site suites assert the event sequence with a spy and that tracking without a provider cannot throw.
- [x] 9.4 Auto-reply email on every lead via the existing Pages Function
      ("Your HL Supply request — next steps", same-business-day SLA copy);
      needs the Resend env vars the owner already owes from 3.5.
      ✔ 2026-10-21: `functions/api/lead.js` sends “Your HL Supply request — next steps” to every sender after the concierge email (first-name greeting, same-business-day SLA, reference echoed, type-specific copy for lookbook/sample kit, reply-to the concierge inbox); never fails the request; `LEAD_AUTOREPLY=off` disables. New `tests/lead.test.js` runs the Pages Function in Node (validation, honeypot, unconfigured 202, delivery, auto-reply, new lead types) and is part of `npm test`. Still needs the owner's Resend env vars (3.5).
- [x] 9.5 Contact page: phone-call CTA + scheduling-link placeholder
      (config-driven so the owner can paste a Calendly URL later).

      ✔ 2026-10-21: contact page gained a `.contact-actions` block: “Call the Concierge” (tel:) plus a config-driven second button — `config/site.json` → `contact.schedulingUrl` renders “Book a Call” when set, otherwise “Request a Call Back” (mailto with subject). Build injects `window.HL_SITE_CONFIG` into the renderers; tests cover both states. Lighthouse /contact/ 98/100/100/100.
### Decision log
*(Claude Code appends dated entries here as phases complete.)*

- 2026-10-20 — Static site uses full page loads between routes (no pushState SPA); the hash router remains only for the source files and the single-file preview. Simpler, crawler-identical, keeps the "content in source" guarantee honest.
- 2026-10-20 — Product title default is `Custom <Name> for Hotels | HL Supply` (≤ 60 chars); category titles are hand-written in `js/categories.js`. Hand-tune the top 15 products later from Search Console data.
- 2026-10-20 — Homepage pre-renders the 7 category cards (internal links); the Guest Journey stays JS-rendered because its markup depends on viewport (desktop sticky vs mobile). Revisit if AEO needs that copy in source.
- 2026-12-05 — Guest Journey copy is pre-rendered. Both the sticky and the stacked markup ship in the homepage HTML (the scene words were missing from the raw HTML AI crawlers read) and CSS shows the one that fits the viewport, so JavaScript binds scroll and the tracker instead of creating the section. Legacy `/products`, `/products.html`, `/category`, `/category.html`, `/product` and `/product.html` are one-hop 301s straight to `/products/` (the `.html` form does not detour through the extensionless path). The shim files are gone. Hash routes and a preserved `?cat=` / `?item=` are finished by a script on `/products/`, and `routes.js` still maps a `#/` hash on any static page.
- 2026-10-20 — `/quote/` ships the empty-cart markup and the client renders the real cart from localStorage (user state is never pre-rendered). `jsdom` moved to `dependencies` so Cloudflare Pages can run `node build.js`.
- 2026-10-20 — Line endings normalized via `.gitattributes` (LF in repo) to stop CRLF churn on Windows. Node was installed with winget (OpenJS.NodeJS.LTS).
- 2026-10-20 — Muted chrome `#9aa3a8` and terracotta `#c47e5d` stay the brand palette for surfaces/borders/decor; running text in those hues uses the darker `--chrome-text` / `--terracotta-text` tones so every label passes WCAG AA. Visually the same family, legible on ivory.
- 2026-10-20 — All CSS is inlined per page (≈25 KB gzipped) instead of extracting "critical" CSS: zero render-blocking requests, no FOUC, trivially cacheable by the CDN. Revisit only if page weight becomes a problem.
- 2026-10-20 — Lighthouse is NOT part of `npm test` (needs Chrome, ~1 min/page). It is `npm run lighthouse`, run at the end of each phase that touches templates. Lighthouse CLI is fetched once via `npx --yes lighthouse@12 --version` and found in the npx cache; not a project dependency (keeps Pages installs lean).
- 2026-10-20 — Remaining perf headroom is image delivery (JPEG heroes → WebP/AVIF, product cutouts → srcset). That is the Photography-day image pipeline in Phase 7; the current scores already clear the budget.
- 2026-10-20 — Trust pages are content modules in `js/pages.js` (registry with path/meta/schemaType/render) rendered by the same router and pre-rendered by the same build; adding a page = adding a registry entry. Clients section stays on the homepage but left the nav (placeholder logos are not a destination).
- 2026-10-20 — Lead delivery uses a Pages Function + Resend (MailChannels free tier is gone). Formspree would have worked without code but puts the lead list in a third party; Resend keeps the inbox as the system of record. Switching is a one-file change.
- 2026-10-20 — Legal pages ship as honest plain-language placeholders (noindex) so the footer is complete; counsel text replaces them before Phase 6 cutover.
- 2026-10-20 — Guides and the glossary are build-time content (Markdown + JSON in `content/`), not JS data: they never ship in the client bundle, and future pieces are just new `.md` files with front matter. In SPA/preview mode those routes show a calm pointer to the preview deployment.
- 2026-10-20 — Category ↔ guide pairing is declared in `js/categories.js` (`guide`, `guideTitle`) so the SPA can link guides without loading content; the build verifies every declared guide exists.
- 2026-10-20 — Glossary auto-linking is capped at 12 links per guide and skips headings and existing links, to keep the mesh useful rather than spammy.
- 2026-10-20 — Content collections are folders: `content/guides/` (type guide|comparison) and `content/for/` (type usecase), same Markdown pipeline and template; a page's product grid comes from a `products:` front-matter list when it spans categories. Related cards show same-type pages first, capped at 6.
- 2026-10-20 — Homepage collection cards (Poolside, Beach Club, Spa Suite, Golf & Club) now link to the matching program pages instead of a dead `#collections` anchor; Poolside and Beach Club both go to /for/beach-clubs/ until a dedicated poolside page exists.
- 2026-10-20 — Footer gained a fourth Resources column (guides, glossary, five programs) on every page: the cheapest site-wide inbound links the content engine can get.
- 2026-10-20 — `v1.0.0` is tagged on `main` at the moment the owner says "publish to live"; the pre-launch state on `dev` is `v1.0.0-rc.1` so the audit is pinned without touching the live lane.
- 2026-10-20 — Analytics is Plausible by default, injected at build only when `config/site.json` → `analytics.enabled` is true and never on noindex pages; GA4 is a config switch. Verification meta tags are likewise config-driven, but DNS-TXT verification is the recommended path.
- 2026-10-20 — Image variants are committed to the repo (generated locally with sharp) so Cloudflare's build stays `node build.js` with no native image tooling. Re-run `npm run images` whenever photography lands.
- 2026-10-21 — Draft products without photography carry `image: null` (never a stock or placeholder photo file): the UI shows the designed tint placeholder, the build omits og:image/Product.image rather than emitting a fake one, and tests enforce the placeholder. Photography day replaces them by dropping `<slug>.webp` in `assets/catalog/` and deleting the `noImage` flag.
- 2026-10-21 — The Pet Collection reuses existing finishing methods only (laser etch, deboss, embroidery/print, woven label) and is one-size by rule (no beds, collars, clothing), per the owner's selection filter. Games & Leisure (G-001–G-006) stays parked as the 9th category.
- 2026-10-21 — Collections are JS data (`js/collections.js`), not Markdown: they are rendered by the same `catalog.js` renderer in SPA, preview, and static modes, so a collection works everywhere a category does and never duplicates a product URL. Homepage collection cards stay hand-written in `index.html` (editorial copy); a test asserts one card per collection.
- 2026-10-21 — Pet products carry no collection membership yet; a “Pet Program” collection is added only if the category earns it in Search Console.
- 2026-10-21 — Golf is repositioned as property surface: the golf page lives at `/for/golf-resorts/` and the old tournament URL is a 301, not a second page, so authority consolidates. Tournament editions are described as a side embroidery on the standard club cap rather than a separate program.
- 2026-10-21 — Incentive travel is a welcome-inbound, no-outbound channel: the page speaks to incentive houses/DMCs/agencies and always frames the goods as the host property's collection with the program's mark secondary.
- 2026-10-21 — The lookbook is generated, not designed by hand: a 300-line PDF writer keeps Cloudflare's build at `node build.js` with no native dependencies, and the PDF can never drift from the catalog data. Photography day upgrades it automatically (print JPEGs come from the same `npm run images`).
- 2026-10-21 — Case studies ship nothing until the owner writes one: no sample entries, no “coming soon” page. The pipeline is proven in CI with a draft fixture instead.
- 2026-10-21 — The auto-reply promises a same-business-day reply (Monday–Friday). The owner can switch it off with `LEAD_AUTOREPLY=off` if the promise cannot be kept during a busy season.
- 2026-10-21 — No Calendly account exists yet, so the contact page offers a mailto call-back request rather than a dead scheduling link; pasting a URL into config flips it.
- 2026-11-19 — Typography overhaul: Marcellus → Cormorant Garamond (variable 500–600 + italic 500; 500 at display sizes, 600 below ~24px, 16px floor, serif sizes +8% for x-height) and Jost → Hanken Grotesk (variable 300–500; 300 body, 400 UI). Latin-only self-hosted woff2; no 700 exists so `b/strong/th/h4–h6` resolve to 500 (no faux-bold). One italic accent word in the hero H1. Fixed a pre-existing 390px bug found in the visual pass: `.pd__ph` went `position:static` under 900px so the absolute product photo escaped its frame. Font payload grew ~31 KB; product page Lighthouse perf now sits at the 95 budget line (90–94 locally, simulated LCP render delay is pre-existing).
- 2026-11-23 — Brand palette applied, colour values only (no geometry, markup or copy). Tokens keep their historical names. Literal hex map: #1b2a41→#11224B, #2c3e57→#2A3A66, #3f5c4f→#1D4E9E, #7fb3c1→#A9C2AE, #52869a→#1D4E9E, #e7ddc6→#F1E9D8, #d8cbae→#E4D9C2, #c47e5d→#EE5E22, #a4532f→#B5410F, #9aa3a8→#9AA3B5, #5f6a72→#56617A, #33383d→#222B45, #f6f1e6→#FCF8EE, #fcf9f2→#FFFDF8, plus the matching rgba() triplets. In-between shades (tint-*/jt-tint-* placeholders, hover shades, shadows) were remapped by family, keeping each shade's lightness offset from its old token and applying it to the new token's hue: navy shades→navy, resort-green shades→Mediterranean blue, pool/water shades→sage, terracotta shades→clementine, sand/linen→new canvas, chrome→new chrome. Judgement calls: the dark walnut gradient ends (#6d5a48, #7a604c, #6d5340) had no warm-brown role in the new palette, so they follow navy (a khaki result from canvas looked muddy); the warm-brown drop shadows rgba(43,33,27,a) and rgba(22,35,58,a) follow navy; the warm hairline rgba(122,96,76,a) follows deep clementine; `.concierge .eyebrow` was sage text on navy and is now sun white (sage is never text); two 1px clementine link rules in pages.css moved to deep clementine; `.btn--solid` is now clementine with a #0A1020 label (hover #D9521A) via new `--terracotta-hover`/`--btn-ink` tokens, and the existing light-on-navy solid-button overrides stay. Material swatches in bespoke.css are pinned to their original hex. scripts/images.js print backdrop follows the new chalk (applies on the next `npm run images`). tests/contrast.test.js guards the text-role pairs; layout proof (bounding boxes of five pages at 1280/390) was identical before and after.
- 2026-11-23 — Hat photography (H-001–H-006) supplied as transparent PNGs. Shipped as opaque WebP with sun white #FCF8EE baked in (the owner's call: page background, not a beige tile) so image search never shows a black or checkered backdrop. New product flag `flat: true` → `.ph--flat`: image renders edge-to-edge with no tint art; `npm run images` regenerates the 480px and lookbook print variants from the flattened source. Regression test: every `.ph--flat` image in dist must be alpha-free and have no tint art.
- 2026-11-23 — Image cache busting: `/assets/*` ships with a one-year immutable cache, so replacing the hat files under the same names left stale images in the owner's browser. `scripts/perf.js` now appends an 8-char content hash (`?v=…`) to every image `src`/`srcset` at build time; a changed file is a new URL. Dist test asserts every image URL is hashed.
- 2026-11-23 — Product page thumbnail strip (duplicate small photo + “logo placement / material detail” placeholders) removed for launch; `product.gallery` labels stay in data for when more views are photographed.
- 2026-11-23 — Hats lifestyle photography delivered (Regent cap on a travertine pool edge). Landscape → `cat-hats.jpg` (category hero, catalog card, Golf & Club share image); square → `cat-hats-square.jpg` via new `imageSquare` field, used by the homepage feature/small category cards where a 4:3 crop of the landscape left the cap too small. Wide cards and heroes keep the landscape.
- 2026-11-23 — Second stale-cache root cause: `js/category-section.js` re-rendered the homepage grid from `js/categories.js` on every load, and `/js/*` is immutable-cached for a year, so a browser with old JS drew the old hats image over the fresh pre-render. Fixes: the grid is only rendered when empty (true hydration), and every `/js/` script URL now carries the same content hash as images. Dist test asserts both.
- 2026-11-24 — Bags product photography (all eight): B-001, B-003..B-008 PNG cutouts flattened onto sun white #FCF8EE at 1000×1000, opaque WebP (no alpha), `flat: true` renderer, 480px + lookbook print variants regenerated. B-002 Atelier added the same day. Category hero `cat-bags.jpg` unchanged (no new lifestyle shot supplied).
- 2026-11-24 — Homepage hero: `cat-home.jpg` (Mediterranean resort infinity pool over the sea, 1672×941) replaces the bags lifestyle shot in `index.html` and as the homepage og:image (`HOME_META` in build.js). The bags category hero is unchanged.
- 2026-11-24 — Hero sharpness: `cat-home.jpg` replaced by the 3344px upscale; lifestyle heroes now build 2600/1600/960 WebP at quality 84 (only widths the source can honour, plus the first width above it capped at the original) and perf.js emits a srcset of every width present. Removed the pool-shimmer stripe overlay and halved the headline scrim, both designed for placeholder art and visibly softening real photography.
- 2026-11-24 — Bags lifestyle photography delivered: `cat-bags.jpg` (woven tote on a sage door, 1628×966) is the category hero, bags/landing og:image, poolside collection image and lookbook cover; `cat-bags-square.jpg` (966×966, centred on the tote) feeds the homepage feature card.
- 2026-11-24 — Bottles product photography (all four): W-001..W-004 PNG cutouts flattened onto sun white #FCF8EE at 1000×1000, opaque WebP (no alpha), `flat: true` renderer, 480px + lookbook print variants regenerated. Category hero `cat-bottles.jpg` unchanged (no lifestyle shot supplied yet).
- 2026-11-24 — Bottles lifestyle photography delivered: `cat-bottles.jpg` (green bottle on a seaside terrace table, 1628×966) is the category hero, bottles og:image and sports-wellness collection image; `cat-bottles-square.jpg` (966×966, centred on the bottle) feeds the homepage card.
- 2026-11-24 — Interim category photos (flip-flops, leather goods, slippers, accessories) recropped: the portrait catalog scans put the product in the lower third, and landscape frames cut it off. Hero files are now landscape crops centred on the product; `cat-<slug>-square.jpg` card crops (4:3, product at exact centre; not true squares for these four) feed the homepage cards. To be replaced by real lifestyle photography.
- 2026-12-01 — Flip-flops product photography (all four): F-001..F-004 PNGs flattened onto sun white #FCF8EE at 1000×1000, opaque WebP (no alpha), `flat: true` renderer, 480px + lookbook print variants regenerated. Stray alpha specks removed by keeping only the large connected regions; the striped pair came on an opaque white studio background, keyed out by flood-filling from the edges so the white straps survive. Alt text now describes each colourway. Category hero `cat-flip-flops.jpg` unchanged (no lifestyle shot yet).
- 2026-12-01 — Flip-flops lifestyle photography delivered: `cat-flip-flops.jpg` (navy flip-flops with white straps on rippled ivory sand, 1536×1024) is the category hero, flip-flops og:image and beach-club collection image; `cat-flip-flops-square.jpg` (1024×1024, centred on the pair) feeds the homepage card.
- 2026-12-02 — Guest Journey photography delivered (five scenes): `cat-scene-{arrival,poolside,beach,suite,club}.jpg` (1122×1402 portrait). Rendered client-side by `guest-journey.js` as cover images inside the sticky stage (srcset of the -960/-1600 WebP variants, per-scene `object-position` so the product stays centred when the portrait frame is cropped to the landscape stage). Tint placeholders remain the fallback for any scene without `image`.
- 2026-12-02 — Leather goods product photography (all six): L-001..L-006 PNGs (forest/emerald green colourway) flattened onto sun white #FCF8EE at 1000×1000, opaque WebP (no alpha), `flat: true` renderer, 480px + lookbook print variants regenerated, stray alpha specks removed by connected-component filtering. Alt text describes each piece. Category hero `cat-leather-goods.jpg` unchanged (no lifestyle shot yet).
- 2026-12-02 — Copy audit (brand strategy / consumer psychology pass). Site-wide tagline moved from “Bespoke branded goods” to “Bespoke product design for luxury hospitality” (title, hero, footer, mobile menu, contact card, quote PDF, lookbook); hero H1 now “Products worthy of carrying your name.” with a bespoke CTA beside the catalog CTA; Guest Journey copy rewritten to describe belonging rather than “branded” moments; home process renamed Begin / Shape / Make (process page and llms.txt follow); clients block reworded to a factual positioning line until real marks exist; catalog landing and category intros invite the buyer to picture the piece in their colours; all 39 catalog product descriptions rewritten in the brief’s voice (specific materials, a guest moment, an implied bespoke path; no “elite / discerning / unparalleled”); leather category tagline and meta corrected from “genuine” to vegan leather to match the products; bespoke scenarios reframed as illustrative starting points. Facts (MOQs, materials, methods, lead times) unchanged.
- 2026-12-02 — Slippers product photography (all four): S-001..S-004 PNGs (white terry, waffle, ribbed; natural linen Verdant) arrived on an opaque flat cream background; keyed by flood-filling the corner colour (±5) from the edges so the white uppers survive, trimmed, centred and flattened onto sun white #FCF8EE at 1000×1000, opaque WebP (no alpha), `flat: true` renderer, 480px + lookbook print variants regenerated. Alt text describes each pair. Category hero `cat-slippers.jpg` unchanged (no lifestyle shot yet).
- 2026-12-02 — Client marks delivered (seven): Four Seasons, Relais & Châteaux, Conrad Hotels, Montage, Loews Hotels, The Ned London, Coupa. Black-on-white PNGs converted with luminance-as-alpha, recoloured deep navy, trimmed, fitted to a shared 360×150 box and baked onto sun white at 480×240 (opaque WebP) in `assets/clients/`. Homepage strip replaces the six “Property Logo” placeholders; centred flex rows (7 / 4 / 2 per row). Copy drops the “marks appear with permission” note.
- 2026-12-02 — Layout system pass (`css/system.css`, loaded last on both templates). One spacing scale (`--section`, `--head-gap`, `--block-gap`, `--card-pad`, `--grid-gap`) replaces the per-section values; every `.section-head` keeps the same gap to its content. Card grids share row datums via CSS subgrid (guide/program/collection cards, catalog category cards, homepage collection cards, process steps, bespoke tiles and paths), so labels, titles, copy and links line up across a row regardless of copy length; link labels never wrap. Five-card grids run 3 + 2 and six-card grids 3 + 3 so no card is orphaned. Tint bands (bespoke capabilities/concierge, customization strips) are full-bleed with their text on the page gutter. Information pages: numbered, ruled sections in guide and program bodies; an “at a glance” facts strip (minimum, tiers, logo method, colors, production) under the direct answer on guides, programs and the process page; FAQs as accordions (`<details>`) on guides, categories and bespoke; a sticky letter index on the glossary; an “On this page” rail on the about page; a labelled “Who it is for” block on collection pages; card titles trimmed to the part before the colon. No copy removed.
- 2026-12-02 — Homepage hero replaced: `cat-home.jpg` is the infinity-pool terrace, master stored at 4000×2251 (from a 6688px 4x upscale, JPEG q94 4:4:4). Hero pipeline gains a 3400px WebP width (`HERO_WIDTHS`/perf variants), built only for masters ≥ 3060px, so retina and 4K desktops get a full-resolution hero; srcset 960/1600/2600/3400. Same full-bleed sun-white wash.
- 2026-12-02 — Guest Journey scene 01 is now **The Boutique** (retail: pieces that sell at full price in the property's own shop), replacing Arrival at the owner's request. Photo is interim (the arrival weekender, `cat-scene-arrival.jpg`) until boutique photography is supplied.
- 2026-12-02 — Guest Journey photography: Poolside (green bottle at the pool edge), Beach Club (striped flip-flops on the lounger), The Suite (ribbed slippers at the bed) and The Club (green cap at the marina) replaced with the owner's new scenes; variants regenerated. The Boutique received its own photo (navy woven tote on the boutique counter, `cat-scene-boutique.jpg`) later the same day; arrival files removed.
- 2026-12-02 — Homepage Collections section parked at the owner's request until after launch. Markup saved in `docs/parked/home-collections-section.html`; collection pages, footer link and category-page links stay live. To restore: paste the block back into `index.html` between the categories and statement sections and revert the two dist tests that now assert it is absent.
- 2026-12-02 — Vocabulary: "atelier" retired everywhere at the owner's request. The catalog is **the Collection** (Explore the Collection), the craft side is **the design studio**, /bespoke/ is the **Bespoke Design Studio**, positioning reads "bespoke product design studio for luxury hospitality", hero label "Bespoke Hospitality Design". Process step two renamed Shape → Design. The product "The Atelier Woven Leather Tote" keeps its catalog name pending the owner's call.
- 2026-12-02 — **Pets parked as Coming soon** at the owner's request. comingSoon: true on the category: the homepage card shows the new bone-toy photo with a Coming soon label and is not a link; no category, product or guide pages are built, nothing links to them, and they are absent from sitemap and llms.txt. The six products, the pet guide and the glossary term stay in the repo. To reopen: remove the flag, restore the glossary term's category:pets and guide: related links, and update the two tests that assert the parked state.
- 2026-12-02 — Hats homepage card: the brim touched the bottom edge because the 900×900 square was centre-cropped to the card's 4:3 box. `cat-hats-square.jpg` is now a true 4:3 window of the hero (1024×768 starting 256px down), so the small card shows the file edge to edge with the cap centred and stone under the brim. Field name `imageSquare` kept; it means "the crop for the near-square cards".
- 2026-12-03 — Bespoke Design Studio hero photo: the design-desk tint placeholder on /bespoke/ is replaced by `cat-bespoke.jpg` (design desk with totes, a pouch, swatches and tote sketches on screen, city skyline beyond). Rendered as a `ph--cover` image through the lifestyle pipeline (320–1536 widths), marked as the page's high-priority image in perf.js. Tint CSS kept for the fallback.
- 2026-12-03 — Homepage hero photo replaced at the owner's request (three candidates in one evening; the first two were "too much going on"). Current: a cream suite with a linen headboard piped in navy, navy-bordered pillows, brass lamp and hydrangeas on a marble nightstand, and a wide bare plaster wall on the left (`cat-home.jpg`, 1672×941 source; the owner then supplied a second render of the same scene, which is the one in use). The empty wall is the headline's ground; the bed sits in the right third. Source is below the 4000px brief, so the widest variant is the original width; a larger master can be dropped in later with no code change.
- 2026-12-03 — Homepage hero wash: removed at the owner's request, then brought back at half strength ("a really slight white film"): sun-white at 31% opacity, flat under the left half of the copy, fading from halfway through the title to clear ~300px past the text column; 25% even wash on phones.
- 2026-12-03 — **Product imagery: background recoloured, frame aligned, source-quality note.** (1) The owner found the sun-white bake behind the cutouts yellow. A first attempt went to a neutral grey AND rebuilt the 26 catalog pieces from the oldest files in git, which threw away the photography he had supplied; reverted the same hour. Rule: the baked `<slug>.webp` files ARE the supplied photos, only ever recolour them in place, never rebuild from older git versions. All 32 flat files have their sun white `#FCF8EE` shifted (proximity-weighted, so edges and whites are untouched) to a neutral beige `#F1ECE6`; the 7 accessories that were alpha files are baked onto the same beige and flagged `flat: true`. `.ph--flat` box and the lookbook print flatten use the same beige; card/detail variants encode at q86/q90. (2) Product-page frame: `.pd__ph` was `position: sticky; top: 100px` but the generic `.ph { position: relative }` won the cascade, so the 100px became a permanent push-down below the title. Selector scoped to `.pd__media .pd__ph`; the frame starts level with the info column. (3) Sharpness: the files are 1200×900 bakes of ~1000px photos; product pages enlarge them little, so softness there is in the sources. Renders at 2000px+ per product would give real detail.
- 2026-12-03 — Product-page frame: drop shadow removed (the owner: "very ugly deep shadow"). Hover loupe added: on pointer devices the image scales 1.9× inside the frame and the transform origin follows the cursor (catalog.js), so the product can be inspected in detail; no effect on touch; honours reduced motion.
- 2026-12-03 — Product detail recovered: the owner found the zoomed product soft. Cause: the 2026-12-02 rebake had shrunk each supplied photo from its ~880px import height into a 702px box and re-encoded at q86, and the product page then fetched the 720px variant. Fix: 26 pieces rebuilt from the most detailed version of each supplied photo in git (the 1000×1000 imports at 51b94bd, 73f1204, da60f23, 8bc0b98, fa6e82c, b7ffbbb, e68204f), background recoloured to #F1ECE6, baked at 1600×1200 (item inside 1248×936) at q95; product-page `sizes` asks for ~2× the slot so the full file is served for the loupe. Hats keep their 1200×900 bakes (their imports were no larger). Ceiling: the repo only ever held 1000px versions of the photos; larger originals, if the owner has them, would raise it further.
- 2026-12-03 — Products landing category cards use the square crop (`imageSquare`) when a category has one, like the homepage cards: in the near-square card box the landscape hats hero left the cap at the edge; the square crop centres it.
- 2026-12-03 — Forms easier on the eye: every fillable field (quote and bespoke drawers, quote page lines and notes, product notes, concierge bell, drop zones, quantity steppers) now fills with `--field-bg` white `#FFFFFF`, a step lighter than the sun-white panels, so the fillable area reads at a glance; group boxes stay on the panel tone. Mockup/bespoke drawer context box: label and value no longer sit side by side (the product name wrapped under its label and the columns drifted); each fact stacks label over value and the product name spans the full width.
- 2026-12-03 — Products landing cards: Bags and Accessories opt into the landscape hero (`landingImage: "wide"`) because their square crops fill the height with the subject and the 4:2.9 box cut the tote handles and the umbrella canopy; the other categories keep the square crop.
- 2026-12-03 — Guest Journey scene 04 (The Suite) photo replaced at the owner's request: white terry slippers at the foot of a white bed with navy-piped pillows, oak nightstand, hydrangeas and brass lamp (`cat-scene-suite.jpg`, 1122×1402). Focus 50% 78% keeps the slippers and duvet edge in the landscape stage.
- 2026-12-03 — Hero film: 31% → 60% → 75% → settled at 60% sun white under the copy (the owner asked for 15% more, then took it back): the wall reads ~#EBD8C5 bare and ~#F5EBDE through the film, against the page's #FCF8EE; smoothstep fade from mid-title to ~300px past the text column; 42% even film on phones.
- 2026-12-03 — Guest Journey scenes: a sun-white film over the photos, then a soft inner edge feather, were both tried and rejected the same evening; the scene photographs show untouched, shadow and border as before.
- 2026-12-03 — **Publish policy changed: every fix goes straight live.** The owner: "you didnt send the update to the live website? from now on, all fixes go straight live". main had already been released earlier in the day (mobile hero fix, robots AI-crawler rules, legacy WordPress redirects, via PRs). Procedure now in CLAUDE.md: push the working branch, merge origin/main into it when main moved, re-test, fast-forward main, update dev, run indexnow. First publish under the policy: v1.1.0 (everything from the copy pass, pricing, Formspree, legal pages, SEO filenames, footer and button work).

- 2026-12-04 — **Favicon everywhere**: the owner's circular HLS monogram (6000px PNG) becomes the site icon. Generated: favicon.ico (16/32/48 PNG-compressed entries), icon-16/32/48/192/512.png (circular, transparent corners), favicon.svg (512px raster inside a circle clip so vector-preferring browsers show the round mark), apple-touch-icon.png (180, full-bleed navy because iOS applies its own rounded square), icon-512-maskable.png (navy square, 10% safe zone), site.webmanifest (name, brand colours, three icons). Every page carries the full tag set; root /favicon.ico and /apple-touch-icon.png exist for agents that request them unprompted; Organization schema gains logo/image. Tests cover tags, files, manifest and schema.
- 2026-12-04 — **Favicon Google sizes**: link the existing 48×48 PNG, add a 96×96 PNG (downscaled from icon-512.png, same circular mark), and declare all three ICO sizes (`16x16 32x32 48x48`) instead of `32x32`. Tests on every built page require the full icon set.
- 2026-12-04 — **Product catalog PDF, live** (the owner: “a pdf with all the items for sale and their respective categories… appropriate info and pricing… same aesthetic as the website… link in the footer… name and email to download”). The parked lookbook (Helvetica, 600px photos, no prices) is replaced, not reopened. Decisions: (1) **Generated at build time, not designed by hand and not committed**: `scripts/catalog-pdf.js` lays out 35 US Letter pages from the same data as the site, so a price changed in `js/products.js` is changed in the PDF on the next build; `tests/catalog-pdf.test.js` reads the file back and fails on any drift. (2) **The site's own type, embedded**: static Cormorant Garamond 500/600/500 italic and Hanken Grotesk 300/400/500 (Google Fonts instances of the same variable fonts the site serves, in `scripts/fonts/`, OFL). The writer stays zero-dependency: `scripts/pdf-font.js` parses the TrueType files, applies pair kerning, ligatures and Cormorant's contextual long-tailed Q, and embeds subsets (about 110 KB for all six). Its shaping was verified glyph for glyph against fontkit over 11,000 strings per font; frozen values keep it honest in the suite. (3) **Photography at full resolution**: `npm run images` now writes `<file>-print.jpg` at the photo's native size (1200 or 1600px, q92, 4:4:4) instead of 600px; the PDF embeds those bytes untouched (280 to 390 ppi on the page) and crops 4% off each side so the piece sits larger; `npm run images` refuses a bake with less than a 10% margin. (4) **US Letter portrait**, sun-white pages, the awning ribbon on every page, chapter openers on the category photography, two pieces to a page (photo, story, specifications, the full quantity ladder, minimum, link to the product page), a two-page price index, the four process steps from `js/pages.js`, the five collections, contact. Internal links, 53 bookmarks, document metadata, selectable text. 7.1 MB. (5) **The gate**: `/catalog/` (indexable, in the sitemap and llms.txt) asks for name and work email (property optional), posts lead type `catalog` to the existing “HLS Lookbook & Samples” Formspree form, then starts the download and shows the button; the PDF's address is written into the page only after a successful send. The sample-kit offer of the old lookbook page was not carried over (the owner did not ask for it). Footer link “Download the Catalog (PDF)” in The Collection column on every page. (6) Text that does not fit its box (a longer name, description or specification) throws and fails the build rather than overprinting. Verified in three PDF engines (MuPDF, pdf.js, PDFium) and end to end in Chrome, desktop and phone.
- 2026-12-04 — **The Impression flip-flop had the Signature's photograph.** The 2026-12-03 detail rebuild (193c400) wrote the sand pair into both files; the two were byte-identical on the live site. The Impression is rebuilt from the owner's supplied orange pair (the 1000px import of 2026-12-01, the same generation and the same recipe as its 25 siblings: background shifted to #F1ECE6, item fitted to 77% of a 1600×1200 canvas, WebP q95; the recipe reproduces the existing Signature bake to within one level). The catalog suite now fails if two pieces ever share a photograph.
- 2026-12-04 — Footer fine print (“All estimates are indicative…”) lost its 0.85 opacity: at 12px it measured 4.35:1 on chalk, under WCAG AA, on every page (Lighthouse accessibility 96 → 100).
- 2026-12-04 — Catalog PDF and the confirmed lead times (merged from main the same day: 20 to 30 days, about 60 for woven totes): each piece prints its own lead time from its product specification beside its minimum order, the welcome page quotes the “Make” step of the process page word for word, and the process page prints the four steps from `js/pages.js`. Nothing about lead time is written in `scripts/catalog-pdf.js` itself, so a change to the figures on the site reaches the PDF on the next build; the catalog suite checks both.
- 2026-12-05 — The owner confirmed the Atelier tote is hand-woven vegan leather. Its catalog name is now **The Atelier Hand-Woven Vegan Leather Tote**. The slug stays `atelier-woven-tote` and the URL stays `/products/bags/atelier-woven-tote/`. Cards, the quote cart, the catalog PDF, Product and ItemList names, llms.txt, and the guides that printed the previous catalog name follow the product `name`. The product-page H1 in `js/seo-copy.js` already used this wording and is unchanged. The type field is unchanged. Prices and tiers are unchanged.
- 2026-12-16 — **Product offer details in JSON-LD.** Each product page's AggregateOffer now includes `price` (the unit price at the minimum published quantity), `availability` `https://schema.org/OnlineOnly`, `eligibleQuantity` at that quantity, `url` (the product canonical), and one nested Offer per published tier. `lowPrice`, `highPrice`, `offerCount`, and `priceCurrency` stay. No review and no aggregateRating. A product with no numeric tier price gets no Product node. The six pet pieces are the only unpriced products and they are not built. Spec sheets use the same offer, with the url pointing at the product page. Prices are the tiers already on the page.
