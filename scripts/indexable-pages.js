// Classify built HTML and emit sitemap.xml from those pages.
// The sitemap is the set of apex canonicals on pages that are allowed to
// be indexed, so it cannot drift from the HTML that actually shipped.
const fs = require("fs");
const path = require("path");

function listHtml(dir, acc) {
  acc = acc || [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) listHtml(p, acc);
    else if (ent.name.endsWith(".html")) acc.push(p);
  }
  return acc;
}

function urlPath(outDir, file) {
  const rel = path.relative(outDir, file).split(path.sep).join("/");
  if (rel === "index.html") return "/";
  if (rel.endsWith("/index.html")) return "/" + rel.slice(0, -"index.html".length);
  return "/" + rel;
}

// noindex when the page says so, or when it is a utility URL we never
// want in the sitemap (quote cart, downloads, 404, legacy .html shims).
function classify(url, html) {
  const robots = (html.match(/<meta\s+name="robots"\s+content="([^"]*)"/i) || [])[1] || "";
  const canonical = (html.match(/<link\s+rel="canonical"\s+href="([^"]*)"/i) || [])[1] || "";
  const utility = url === "/404.html" || /\/[^/]+\.html$/.test(url);
  const noindex = /noindex/i.test(robots) || url.startsWith("/quote/") || url.startsWith("/downloads/") || utility;
  return { urlPath: url, robots, canonical, noindex, indexable: !noindex };
}

function collect(outDir) {
  return listHtml(outDir).map((file) => classify(urlPath(outDir, file), fs.readFileSync(file, "utf8")));
}

function sitemapXml(pages, lastmod) {
  const locs = [];
  for (const p of pages) {
    if (!p.indexable) continue;
    if (!p.canonical) throw new Error("indexable page missing canonical: " + p.urlPath);
    locs.push(p.canonical);
  }
  locs.sort();
  const rows = locs.map((loc) => "  <url>\n    <loc>" + loc + "</loc>\n    <lastmod>" + lastmod + "</lastmod>\n  </url>").join("\n");
  return "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n" + rows + "\n</urlset>\n";
}

module.exports = { collect, classify, sitemapXml, urlPath };
