// Image rendering in scripts/markdown.js. Pages without an image keep the
// same HTML they had before images were supported.
const fs = require("fs");
const path = require("path");
const { render } = require("../scripts/markdown");
const { harness, ROOT } = require("./helpers");
const t = harness("MARKDOWN");

const plain = render("---\ntitle: T\n---\n\n# T\n\nPara with [a link](quote) and **bold**.\n\n- one\n- two\n");
t.ok(plain.html === "<h1>T</h1>\n<p>Para with <a href=\"quote\">a link</a> and <strong>bold</strong>.</p>\n<ul><li>one</li><li>two</li></ul>", "paragraphs, links, bold and lists are unchanged");
t.ok(plain.faqs.length === 0, "a page with no FAQ section emits no FAQ schema");

const photo = render("![Slippers in a spa suite](/assets/catalog/custom-hotel-slippers-spa-suite.jpg)\n\nThe caption stays a paragraph.\n", {
  imageFor(src) {
    t.ok(src === "/assets/catalog/custom-hotel-slippers-spa-suite.jpg", "imageFor receives the markdown src");
    return { src: "/assets/catalog/custom-hotel-slippers-spa-suite.webp", width: 1600, height: 1067 };
  }
});
t.ok(photo.html.startsWith('<img src="/assets/catalog/custom-hotel-slippers-spa-suite.webp" alt="Slippers in a spa suite" width="1600" height="1067" loading="lazy" decoding="async" />'), "below-the-fold image is a lazy WebP with alt and dimensions: " + photo.html.split("\n")[0]);
t.ok(!/<a /.test(photo.html), "the image is not rendered as a link");
t.ok(photo.html.includes("<p>The caption stays a paragraph.</p>"), "the caption after an image stays a paragraph");

const hero = render("![Tote bags in a resort setting](/assets/catalog/custom-hotel-tote-bags-woven-resort.jpg)\n", {
  imageFor() {
    return {
      src: "/assets/catalog/custom-hotel-tote-bags-woven-resort.webp",
      width: 2400,
      height: 1600,
      eager: true,
      srcset: "/assets/catalog/custom-hotel-tote-bags-woven-resort-1200.webp 1200w, /assets/catalog/custom-hotel-tote-bags-woven-resort.webp 2400w",
      sizes: "(max-width: 900px) 100vw, 760px"
    };
  }
});
t.ok(/class="guide-hero"/.test(hero.html) && /fetchpriority="high"/.test(hero.html) && /width="2400"/.test(hero.html) && /height="1600"/.test(hero.html) && /srcset="\/assets\/catalog\/custom-hotel-tote-bags-woven-resort-1200\.webp 1200w/.test(hero.html) && !/loading="lazy"/.test(hero.html), "hero image is eager, sized, and has a srcset: " + hero.html);

const table = render("| At a glance | |\n|---|---|\n| Minimum | 200 units |\n");
t.ok(table.html.includes('class="table-wrap" tabindex="0" role="region" aria-label="At a glance"'), "a guide table scrolls as a labeled region: " + table.html.slice(0, 180));
t.ok(!/<th[^>]*><\/th>/.test(table.html) && table.html.includes(">Column</th>"), "an empty header cell is named rather than left blank");

const faq = render("## Frequently asked questions\n\n### What is included?\n\nSee the [spa page](for:spa-wellness) for the journey.\n", {
  resolver: (kind, slug) => "/" + kind + "/" + slug + "/"
});
t.ok(faq.faqs.length === 1 && faq.faqs[0].q === "What is included?" && faq.faqs[0].a === "See the spa page for the journey.", "FAQ schema uses the visible words, not the markdown link: " + JSON.stringify(faq.faqs));
t.ok(faq.html.includes('href="/for/spa-wellness/"') && faq.html.includes(">spa page</a>"), "the FAQ link is still a link on the page");

["custom-hotel-tote-bag-cost", "embroidered-canvas-totes-for-hotels", "luxury-spa-resort-slippers-amenity-program", "hotel-slippers-vs-spa-slippers-vs-flip-flops", "eco-friendly-hotel-slippers-amenity-program", "turndown-spa-arrival-amenity-sets"].forEach((slug) => {
  const src = fs.readFileSync(path.join(ROOT, "content", "guides", slug + ".md"), "utf8");
  t.ok(!/crest/i.test(src), slug + ": does not use crest");
});

t.done();
