// Legacy WordPress URLs. Specific static rules are emitted before the splat
// catch-alls: Cloudflare Pages uses the first matching rule, and static
// redirects must come before dynamic ones. Each source is listed with and
// without its trailing slash. A splat matches every remaining character, so
// /product/* does not match /products/ (the next character is "s", not "/").

const PAIRS = [
  ["/product-category/accessories/", "/products/accessories/"],
  ["/product-category/bathroom-accessories/", "/products/leather-goods/"],
  ["/product-category/resort-amenities/", "/products/"],
  ["/product-category/room-essentials/", "/products/"],
  ["/product-category/slippers/", "/products/slippers/"],
  ["/product/eyeglasses-cloth/", "/products/accessories/clarity-lens-cloth/"],
  ["/product/hotel-slippers-eco-friendly-jute/", "/products/slippers/verdant-eco-friendly-slipper/"],
  ["/product/leather-tray/", "/products/leather-goods/estate-leather-tray/"],
  ["/product/valet-tray/feed/", "/products/leather-goods/concierge-valet-tray/"],
  ["/product/valet-tray/", "/products/leather-goods/concierge-valet-tray/"],
  ["/product/flat-top-luggage-rack/", "/products/"],
  ["/product/steel-luggage-rack/", "/products/"],
  ["/product/steel-luggage-rack-2/", "/products/"],
  ["/author/hlsupply/", "/about/"],
  ["/cart/", "/products/"],
  ["/guest-supplies/", "/products/"],
  ["/shop/", "/products/"],
  ["/size/500ml/", "/guides/350ml-vs-500ml-hotel-bottles/"],
  // Old site URLs still listed by Brave Search (Dec 2026). The old /home
  // was the front page; its cart has no equivalent on a quote-only site.
  ["/home/", "/"],
  ["/home/cart/", "/"],
  // The old blog is now the journal.
  ["/blog/", "/journal/"]
];

const CATCHALLS = [
  // Deeper old /home/... and /blog/... paths (e.g. /home/cart/checkout,
  // /blog/<post>/). Each splat needs the slash before *, so these never
  // match /products/ or any other path that merely starts with the letters.
  ["/home/*", "/"],
  ["/blog/*", "/journal/"],
  ["/product-category/*", "/products/"],
  ["/product/*", "/products/"]
];

function rule(src, dest) {
  return src + " " + dest + " 301";
}

function lines() {
  const specific = [];
  for (const pair of PAIRS) {
    const src = pair[0];
    const dest = pair[1];
    if (!src.endsWith("/")) throw new Error("legacy source must include its trailing slash: " + src);
    specific.push(rule(src, dest));
    specific.push(rule(src.slice(0, -1), dest));
  }
  return { specific: specific, catchalls: CATCHALLS.map((pair) => rule(pair[0], pair[1])) };
}

// One * matches the rest of the path, including slashes and the empty string.
function matches(pattern, pathname) {
  const star = pattern.indexOf("*");
  if (star === -1) return pattern === pathname;
  if (pattern.indexOf("*", star + 1) !== -1) return false;
  const pre = pattern.slice(0, star);
  const post = pattern.slice(star + 1);
  return pathname.startsWith(pre) && pathname.endsWith(post) && pathname.length >= pre.length + post.length;
}

module.exports = { PAIRS, CATCHALLS, lines, matches };
