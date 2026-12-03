// Which hosts receive X-Robots-Tag: noindex.
//
// Cloudflare Pages already noindexes preview deployments (branch aliases and
// hash URLs). It does not noindex the production *.pages.dev host, and a
// path-wide "/*" rule would also noindex the apex once this build is what
// main serves. These two _headers patterns are the documented host rules:
// one DNS label is {project}.pages.dev, two labels are {branch-or-hash}.{project}.pages.dev.
// hotelluxurysupply.com and www are not listed.
//
// A Pages Function would also work, but functions/ is left alone so this
// change does not collide with the Formspree work landing on dev.

const PAGES_DEV_NOINDEX_RULES = [
  "https://:project.pages.dev/*",
  "https://:version.:project.pages.dev/*"
];

function hostname(host) {
  let h = String(host || "").trim().toLowerCase().replace(/\.$/, "");
  if (h.startsWith("[")) return h;
  return h.replace(/:\d+$/, "");
}

// A :placeholder matches one DNS label. The pattern is a URL without the
// trailing /* (https://:project.pages.dev).
function patternMatchesHost(pattern, host) {
  const hostParts = hostname(host).split(".").filter(Boolean);
  const pat = pattern.replace(/^https:\/\//, "").replace(/\/\*$/, "");
  const patParts = pat.split(".");
  if (hostParts.length !== patParts.length) return false;
  for (let i = 0; i < patParts.length; i++) {
    if (patParts[i].charAt(0) === ":") {
      if (!/^[a-z0-9-]+$/.test(hostParts[i])) return false;
    } else if (patParts[i] !== hostParts[i]) return false;
  }
  return true;
}

function pagesDevNoindex(host) {
  return PAGES_DEV_NOINDEX_RULES.some((rule) => patternMatchesHost(rule, host));
}

function headerLines() {
  const lines = ["# pages.dev hosts only; the apex and www are not matched"];
  for (const rule of PAGES_DEV_NOINDEX_RULES) {
    lines.push(rule, "  X-Robots-Tag: noindex");
  }
  return lines;
}

module.exports = { PAGES_DEV_NOINDEX_RULES, hostname, patternMatchesHost, pagesDevNoindex, headerLines };
