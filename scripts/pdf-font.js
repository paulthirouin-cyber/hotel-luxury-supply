// Hotel Luxury Supply — TrueType support for the PDF writer. Zero dependencies, Node only.
//
// The catalog PDF is set in the site's own typefaces (Cormorant Garamond and Hanken
// Grotesk, static instances in scripts/fonts/). This module reads a .ttf, shapes Latin
// text the way a browser does for these two families, and writes the subset that gets
// embedded:
//   - cmap format 4 / 12 (characters to glyphs)
//   - GSUB: ligatures (type 4), contextual alternates (type 6, formats 1 and 3: the
//     long-tailed Q and q of Cormorant) and single substitutions (type 1), for the
//     features calt, liga, clig, rlig, plus lnum on request
//   - GPOS: pair kerning (type 2, formats 1 and 2), XAdvance only
//   - glyf subsetting that keeps glyph ids, so the content streams need no remapping
// Anything outside that list throws at load instead of rendering wrong: a new font
// file either works exactly or fails the build.
//
// Shaping was checked glyph for glyph against fontkit over the whole site copy
// (tests/catalog-pdf.test.js keeps a frozen sample of that comparison).

const fs = require("fs");

const TAG = (b, o) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);

function coverage(b, off) {
  const fmt = b.readUInt16BE(off), n = b.readUInt16BE(off + 2), map = new Map();
  if (fmt === 1) for (let i = 0; i < n; i++) map.set(b.readUInt16BE(off + 4 + i * 2), i);
  else if (fmt === 2) {
    for (let i = 0; i < n; i++) {
      const s = b.readUInt16BE(off + 4 + i * 6), e = b.readUInt16BE(off + 6 + i * 6), start = b.readUInt16BE(off + 8 + i * 6);
      for (let g = s; g <= e; g++) map.set(g, start + g - s);
    }
  } else throw new Error("pdf-font: coverage format " + fmt);
  return map;
}

function classDef(b, off) {
  const fmt = b.readUInt16BE(off), map = new Map();
  if (fmt === 1) {
    const start = b.readUInt16BE(off + 2), n = b.readUInt16BE(off + 4);
    for (let i = 0; i < n; i++) map.set(start + i, b.readUInt16BE(off + 6 + i * 2));
  } else if (fmt === 2) {
    const n = b.readUInt16BE(off + 2);
    for (let i = 0; i < n; i++) {
      const s = b.readUInt16BE(off + 4 + i * 6), e = b.readUInt16BE(off + 6 + i * 6), c = b.readUInt16BE(off + 8 + i * 6);
      for (let g = s; g <= e; g++) map.set(g, c);
    }
  } else throw new Error("pdf-font: class definition format " + fmt);
  return map;
}

// Shared GSUB/GPOS header: the lookups of the wanted features, for the Latin script.
function layoutTable(b, base, wanted) {
  const scriptList = base + b.readUInt16BE(base + 4), featureList = base + b.readUInt16BE(base + 6), lookupList = base + b.readUInt16BE(base + 8);
  let script = 0, dflt = 0;
  for (let i = 0, n = b.readUInt16BE(scriptList); i < n; i++) {
    const tag = TAG(b, scriptList + 2 + i * 6), off = scriptList + b.readUInt16BE(scriptList + 6 + i * 6);
    if (tag === "latn") script = off;
    if (tag === "DFLT") dflt = off;
  }
  script = script || dflt;
  const byFeature = {};
  if (script) {
    const langSys = b.readUInt16BE(script);
    if (langSys) {
      const ls = script + langSys;
      for (let i = 0, n = b.readUInt16BE(ls + 4); i < n; i++) {
        const fi = b.readUInt16BE(ls + 6 + i * 2);
        const tag = TAG(b, featureList + 2 + fi * 6);
        if (!wanted.includes(tag)) continue;
        const f = featureList + b.readUInt16BE(featureList + 6 + fi * 6);
        const list = byFeature[tag] = byFeature[tag] || [];
        for (let k = 0, m = b.readUInt16BE(f + 2); k < m; k++) list.push(b.readUInt16BE(f + 4 + k * 2));
      }
    }
  }
  const lookup = (index) => {
    const off = lookupList + b.readUInt16BE(lookupList + 2 + index * 2);
    const type = b.readUInt16BE(off), n = b.readUInt16BE(off + 4), subs = [];
    for (let i = 0; i < n; i++) subs.push(off + b.readUInt16BE(off + 6 + i * 2));
    return { type, subs };
  };
  return { byFeature, lookup };
}

class Font {
  constructor(file) {
    const b = this.buf = fs.readFileSync(file);
    if (b.readUInt32BE(0) !== 0x00010000) throw new Error("pdf-font: " + file + " is not a TrueType (glyf) font");
    this.file = file;
    this.tables = {};
    for (let i = 0, n = b.readUInt16BE(4); i < n; i++) {
      const o = 12 + i * 16;
      this.tables[TAG(b, o)] = { offset: b.readUInt32BE(o + 8), length: b.readUInt32BE(o + 12) };
    }
    const need = (t) => { if (!this.tables[t]) throw new Error("pdf-font: " + file + " has no " + t + " table"); return this.tables[t].offset; };
    const head = need("head"), hhea = need("hhea"), maxp = need("maxp"), hmtx = need("hmtx"), os2 = need("OS/2"), post = need("post");
    need("glyf"); need("loca"); need("cmap");
    this.unitsPerEm = b.readUInt16BE(head + 18);
    this.bbox = [b.readInt16BE(head + 36), b.readInt16BE(head + 38), b.readInt16BE(head + 40), b.readInt16BE(head + 42)];
    this.italic = !!(b.readUInt16BE(head + 44) & 2);
    this.longLoca = b.readInt16BE(head + 50) === 1;
    this.ascent = b.readInt16BE(hhea + 4);
    this.descent = b.readInt16BE(hhea + 6);
    this.numGlyphs = b.readUInt16BE(maxp + 4);
    this.weight = b.readUInt16BE(os2 + 4);
    const fsType = b.readUInt16BE(os2 + 8);
    if (fsType & 0x0002) throw new Error("pdf-font: " + file + " does not permit embedding");
    this.serif = b.readInt16BE(os2 + 30) >> 8 >= 1 && b.readInt16BE(os2 + 30) >> 8 <= 7; // sFamilyClass 1..7 are the serif classes
    this.capHeight = b.readUInt16BE(os2) >= 2 ? b.readInt16BE(os2 + 88) : this.ascent;
    this.xHeight = b.readUInt16BE(os2) >= 2 ? b.readInt16BE(os2 + 86) : Math.round(this.ascent / 2);
    this.italicAngle = b.readInt32BE(post + 4) / 65536;

    // advance widths
    const nH = b.readUInt16BE(hhea + 34);
    this.adv = new Uint16Array(this.numGlyphs);
    for (let g = 0; g < this.numGlyphs; g++) this.adv[g] = b.readUInt16BE(hmtx + Math.min(g, nH - 1) * 4);

    this.name = this._psName();
    this.cmap = this._cmap();
    this._gsub();
    this._gpos();
    this.used = new Map(); // glyph id -> the text it stands for (ToUnicode)
    this.used.set(0, "\ufffd");
    this._shapeCache = new Map();
  }

  _psName() {
    const b = this.buf, t = this.tables.name;
    if (!t) return "Font";
    const o = t.offset, n = b.readUInt16BE(o + 2), str = o + b.readUInt16BE(o + 4);
    for (let i = 0; i < n; i++) {
      const r = o + 6 + i * 12;
      if (b.readUInt16BE(r + 6) !== 6) continue; // nameID 6: PostScript name
      const platform = b.readUInt16BE(r), len = b.readUInt16BE(r + 8), off = str + b.readUInt16BE(r + 10);
      let s = "";
      if (platform === 3 || platform === 0) for (let k = 0; k < len; k += 2) s += String.fromCharCode(b.readUInt16BE(off + k));
      else s = b.toString("latin1", off, off + len);
      s = s.replace(/[^A-Za-z0-9-]/g, "");
      if (s) return s;
    }
    return "Font";
  }

  _cmap() {
    const b = this.buf, o = this.tables.cmap.offset, n = b.readUInt16BE(o + 2);
    let best = null, rank = -1;
    for (let i = 0; i < n; i++) {
      const p = b.readUInt16BE(o + 4 + i * 8), e = b.readUInt16BE(o + 6 + i * 8), off = o + b.readUInt32BE(o + 8 + i * 8);
      const fmt = b.readUInt16BE(off);
      const r = (p === 3 && e === 10 && fmt === 12) ? 4 : (p === 0 && fmt === 12) ? 3 : (p === 3 && e === 1 && fmt === 4) ? 2 : (p === 0 && fmt === 4) ? 1 : -1;
      if (r > rank) { rank = r; best = { off, fmt }; }
    }
    if (!best) throw new Error("pdf-font: no Unicode cmap in " + this.file);
    const map = new Map(), s = best.off;
    if (best.fmt === 4) {
      const segX2 = b.readUInt16BE(s + 6), end = s + 14, start = end + segX2 + 2, delta = start + segX2, range = delta + segX2;
      for (let i = 0; i < segX2; i += 2) {
        const e = b.readUInt16BE(end + i), st = b.readUInt16BE(start + i), d = b.readInt16BE(delta + i), ro = b.readUInt16BE(range + i);
        for (let c = st; c <= e && c !== 0xffff; c++) {
          let g;
          if (ro === 0) g = (c + d) & 0xffff;
          else { g = b.readUInt16BE(range + i + ro + (c - st) * 2); if (g) g = (g + d) & 0xffff; }
          if (g) map.set(c, g);
        }
      }
    } else {
      for (let i = 0, groups = b.readUInt32BE(s + 12); i < groups; i++) {
        const st = b.readUInt32BE(s + 16 + i * 12), e = b.readUInt32BE(s + 20 + i * 12), g0 = b.readUInt32BE(s + 24 + i * 12);
        for (let c = st; c <= e; c++) map.set(c, g0 + c - st);
      }
    }
    return map;
  }

  /* ---------- GSUB ---------- */

  _gsub() {
    this.subst = { always: [], lnum: [] };
    const t = this.tables.GSUB;
    if (!t) return;
    const b = this.buf;
    const L = layoutTable(b, t.offset, ["calt", "liga", "clig", "rlig", "lnum"]);
    const cache = new Map();
    const parse = (index) => {
      if (cache.has(index)) return cache.get(index);
      const raw = L.lookup(index), out = { subs: [] };
      cache.set(index, out);
      for (let off of raw.subs) {
        let type = raw.type;
        if (type === 7) { type = b.readUInt16BE(off + 2); off = off + b.readUInt32BE(off + 4); }
        const fmt = b.readUInt16BE(off);
        if (type === 1) {
          const cov = coverage(b, off + b.readUInt16BE(off + 2)), map = new Map();
          if (fmt === 1) { const d = b.readInt16BE(off + 4); for (const g of cov.keys()) map.set(g, (g + d) & 0xffff); }
          else if (fmt === 2) for (const [g, i] of cov) map.set(g, b.readUInt16BE(off + 6 + i * 2));
          else throw new Error("pdf-font: single substitution format " + fmt);
          out.subs.push({ type: 1, map });
        } else if (type === 4) {
          if (fmt !== 1) throw new Error("pdf-font: ligature substitution format " + fmt);
          const cov = coverage(b, off + b.readUInt16BE(off + 2)), sets = new Map();
          for (const [g, i] of cov) {
            const set = off + b.readUInt16BE(off + 6 + i * 2), ligs = [];
            for (let k = 0, n = b.readUInt16BE(set); k < n; k++) {
              const l = set + b.readUInt16BE(set + 2 + k * 2), count = b.readUInt16BE(l + 2), rest = [];
              for (let c = 0; c < count - 1; c++) rest.push(b.readUInt16BE(l + 4 + c * 2));
              ligs.push({ glyph: b.readUInt16BE(l), rest });
            }
            sets.set(g, ligs);
          }
          out.subs.push({ type: 4, sets });
        } else if (type === 6) {
          const records = (p) => { const r = []; for (let k = 0, n = b.readUInt16BE(p); k < n; k++) r.push({ at: b.readUInt16BE(p + 2 + k * 4), lookup: parse(b.readUInt16BE(p + 4 + k * 4)) }); return r; };
          if (fmt === 3) {
            let p = off + 2;
            const covs = () => { const n = b.readUInt16BE(p), list = []; p += 2; for (let k = 0; k < n; k++, p += 2) list.push(coverage(b, off + b.readUInt16BE(p))); return list; };
            const back = covs(), input = covs(), ahead = covs();
            out.subs.push({ type: 6, fmt: 3, back, input, ahead, records: records(p) });
          } else if (fmt === 1) {
            const cov = coverage(b, off + b.readUInt16BE(off + 2)), sets = new Map();
            for (const [g, i] of cov) {
              const so = b.readUInt16BE(off + 6 + i * 2);
              if (!so) continue;
              const set = off + so, rules = [];
              for (let k = 0, n = b.readUInt16BE(set); k < n; k++) {
                let p = set + b.readUInt16BE(set + 2 + k * 2);
                const seq = (less) => { const n2 = b.readUInt16BE(p) - less, list = []; p += 2; for (let c = 0; c < n2; c++, p += 2) list.push(b.readUInt16BE(p)); return list; };
                const back = seq(0), input = seq(1), ahead = seq(0);
                rules.push({ back, input, ahead, records: records(p) });
              }
              sets.set(g, rules);
            }
            out.subs.push({ type: 6, fmt: 1, sets });
          } else throw new Error("pdf-font: chained context format " + fmt + " is not supported (" + this.file + ")");
        } else throw new Error("pdf-font: GSUB lookup type " + type + " is not supported (" + this.file + ")");
      }
      return out;
    };
    const indices = (tags) => [...new Set(tags.flatMap((tag) => L.byFeature[tag] || []))].sort((a, c) => a - c);
    this.subst.always = indices(["calt", "liga", "clig", "rlig"]).map(parse);
    this.subst.lnum = indices(["lnum"]).map(parse);
  }

  // Try one lookup at position i. Returns the number of glyphs consumed (0 = no match).
  _applyAt(lookup, glyphs, i) {
    for (const s of lookup.subs) {
      const g = glyphs[i].g;
      if (s.type === 1) {
        if (s.map.has(g)) { glyphs[i].g = s.map.get(g); return 1; }
      } else if (s.type === 4) {
        const ligs = s.sets.get(g);
        if (!ligs) continue;
        for (const lig of ligs) {
          if (i + lig.rest.length >= glyphs.length) continue;
          if (lig.rest.every((r, k) => glyphs[i + 1 + k].g === r)) {
            const text = glyphs.slice(i, i + 1 + lig.rest.length).map((x) => x.t).join("");
            glyphs.splice(i, 1 + lig.rest.length, { g: lig.glyph, t: text });
            return 1;
          }
        }
      } else if (s.type === 6) {
        let rule = null, inputLen = 0;
        if (s.fmt === 3) {
          const ok = s.input.length && i + s.input.length <= glyphs.length && s.input.every((c, k) => c.has(glyphs[i + k].g)) &&
            s.back.every((c, k) => i - 1 - k >= 0 && c.has(glyphs[i - 1 - k].g)) &&
            s.ahead.every((c, k) => i + s.input.length + k < glyphs.length && c.has(glyphs[i + s.input.length + k].g));
          if (ok) { rule = s; inputLen = s.input.length; }
        } else {
          for (const r of s.sets.get(g) || []) {
            const len = r.input.length + 1;
            const ok = i + len <= glyphs.length && r.input.every((x, k) => glyphs[i + 1 + k].g === x) &&
              r.back.every((x, k) => i - 1 - k >= 0 && glyphs[i - 1 - k].g === x) &&
              r.ahead.every((x, k) => i + len + k < glyphs.length && glyphs[i + len + k].g === x);
            if (ok) { rule = r; inputLen = len; break; }
          }
        }
        if (!rule) continue;
        for (const rec of rule.records) if (i + rec.at < glyphs.length) this._applyAt(rec.lookup, glyphs, i + rec.at);
        return inputLen;
      }
    }
    return 0;
  }

  /* ---------- GPOS (pair kerning) ---------- */

  _gpos() {
    this.kern = [];
    const t = this.tables.GPOS;
    if (!t) return;
    const b = this.buf;
    const L = layoutTable(b, t.offset, ["kern"]);
    const size = (vf) => { let n = 0; for (let m = vf; m; m >>= 1) n += m & 1; return n * 2; };
    for (const index of [...new Set(L.byFeature.kern || [])].sort((a, c) => a - c)) {
      const raw = L.lookup(index), subs = [];
      for (let off of raw.subs) {
        let type = raw.type;
        if (type === 9) { type = b.readUInt16BE(off + 2); off = off + b.readUInt32BE(off + 4); }
        if (type !== 2) throw new Error("pdf-font: kern lookup type " + type + " is not supported (" + this.file + ")");
        const fmt = b.readUInt16BE(off), vf1 = b.readUInt16BE(off + 4), vf2 = b.readUInt16BE(off + 6);
        if (vf1 !== 0x0004 || vf2 !== 0) throw new Error("pdf-font: kerning other than XAdvance on the first glyph is not supported (" + this.file + ")");
        const cov = coverage(b, off + b.readUInt16BE(off + 2));
        const rec = size(vf1) + size(vf2);
        if (fmt === 1) {
          const pairs = new Map();
          for (const [g, i] of cov) {
            const set = off + b.readUInt16BE(off + 10 + i * 2), m = new Map();
            for (let k = 0, n = b.readUInt16BE(set); k < n; k++) m.set(b.readUInt16BE(set + 2 + k * (2 + rec)), b.readInt16BE(set + 4 + k * (2 + rec)));
            pairs.set(g, m);
          }
          subs.push({ fmt: 1, pairs });
        } else if (fmt === 2) {
          const c1 = classDef(b, off + b.readUInt16BE(off + 8)), c2 = classDef(b, off + b.readUInt16BE(off + 10));
          const n1 = b.readUInt16BE(off + 12), n2 = b.readUInt16BE(off + 14);
          const values = new Int16Array(n1 * n2);
          for (let i = 0; i < n1 * n2; i++) values[i] = b.readInt16BE(off + 16 + i * rec);
          subs.push({ fmt: 2, cov, c1, c2, n2, values });
        } else throw new Error("pdf-font: pair positioning format " + fmt);
      }
      this.kern.push(subs);
    }
  }

  _kernPair(subs, a, c) {
    for (const s of subs) {
      if (s.fmt === 1) {
        const m = s.pairs.get(a);
        if (m && m.has(c)) return m.get(c);
      } else if (s.cov.has(a)) {
        return s.values[(s.c1.get(a) || 0) * s.n2 + (s.c2.get(c) || 0)]; // a covered first glyph ends the lookup here, zero or not
      }
    }
    return 0;
  }

  /* ---------- shaping ---------- */

  has(cp) { return this.cmap.has(cp); }

  // text -> { glyphs: [{ g, t, adv }], width }  (font units; adv includes kerning toward the next glyph)
  shape(text, opts) {
    const lnum = !!(opts && opts.lnum);
    const key = (lnum ? "1" : "0") + text;
    let hit = this._shapeCache.get(key);
    if (hit) return hit;
    const glyphs = [];
    for (const ch of String(text)) {
      let cp = ch.codePointAt(0);
      if (cp === 0xa0 && !this.cmap.has(cp)) cp = 0x20;
      const g = this.cmap.get(cp);
      if (g === undefined) throw new Error("pdf-font: " + this.name + " has no glyph for " + JSON.stringify(ch) + " (U+" + cp.toString(16).toUpperCase().padStart(4, "0") + ") in " + JSON.stringify(String(text).slice(0, 80)));
      glyphs.push({ g, t: cp === 0xa0 ? " " : ch });
    }
    for (const lookup of (lnum ? this.subst.lnum : []).concat(this.subst.always)) {
      for (let i = 0; i < glyphs.length;) i += this._applyAt(lookup, glyphs, i) || 1;
    }
    let width = 0;
    for (let i = 0; i < glyphs.length; i++) glyphs[i].adv = this.adv[glyphs[i].g];
    for (const subs of this.kern) for (let i = 0; i + 1 < glyphs.length; i++) glyphs[i].adv += this._kernPair(subs, glyphs[i].g, glyphs[i + 1].g);
    for (const gl of glyphs) { width += gl.adv; if (!this.used.has(gl.g)) this.used.set(gl.g, gl.t); }
    hit = { glyphs, width };
    this._shapeCache.set(key, hit);
    return hit;
  }

  /* ---------- subsetting ---------- */

  // A valid TrueType file holding only the used glyphs (ids unchanged, the rest empty).
  subset() {
    const b = this.buf, T = this.tables;
    const loca = T.loca.offset, glyf = T.glyf.offset;
    const at = (g) => this.longLoca ? b.readUInt32BE(loca + g * 4) : b.readUInt16BE(loca + g * 2) * 2;
    const keep = new Set([0, ...this.used.keys()]);
    for (const g of keep) { // composite glyphs pull in their components
      const s = at(g), e = at(g + 1);
      if (e <= s || b.readInt16BE(glyf + s) >= 0) continue;
      let p = glyf + s + 10;
      for (;;) {
        const flags = b.readUInt16BE(p);
        keep.add(b.readUInt16BE(p + 2));
        p += 4 + (flags & 1 ? 4 : 2) + (flags & 8 ? 2 : flags & 0x40 ? 4 : flags & 0x80 ? 8 : 0);
        if (!(flags & 0x20)) break;
      }
    }
    const parts = [], newLoca = Buffer.alloc((this.numGlyphs + 1) * 4);
    let pos = 0;
    for (let g = 0; g < this.numGlyphs; g++) {
      newLoca.writeUInt32BE(pos, g * 4);
      if (!keep.has(g)) continue;
      const s = at(g), e = at(g + 1);
      if (e <= s) continue;
      const data = Buffer.alloc((e - s + 3) & ~3);
      b.copy(data, 0, glyf + s, glyf + e);
      parts.push(data);
      pos += data.length;
    }
    newLoca.writeUInt32BE(pos, this.numGlyphs * 4);
    const head = Buffer.from(b.subarray(T.head.offset, T.head.offset + T.head.length));
    head.writeUInt32BE(0, 8);  // checkSumAdjustment, filled in below
    head.writeInt16BE(1, 50);  // long loca
    const copy = (t) => Buffer.from(b.subarray(T[t].offset, T[t].offset + T[t].length));
    const out = { head, hhea: copy("hhea"), maxp: copy("maxp"), hmtx: copy("hmtx"), loca: newLoca, glyf: Buffer.concat(parts) };
    for (const t of ["cvt ", "fpgm", "prep"]) if (T[t]) out[t] = copy(t);
    const tags = Object.keys(out).sort();
    const n = tags.length, pow = 2 ** Math.floor(Math.log2(n));
    const dir = Buffer.alloc(12 + n * 16);
    dir.writeUInt32BE(0x00010000, 0); dir.writeUInt16BE(n, 4); dir.writeUInt16BE(pow * 16, 6); dir.writeUInt16BE(Math.log2(pow), 8); dir.writeUInt16BE(n * 16 - pow * 16, 10);
    const sum = (buf) => { let s = 0; for (let i = 0; i + 3 < buf.length; i += 4) s = (s + buf.readUInt32BE(i)) >>> 0; return s; };
    const bodies = [];
    let offset = dir.length, headAt = 0;
    tags.forEach((tag, i) => {
      const raw = out[tag], padded = Buffer.alloc((raw.length + 3) & ~3);
      raw.copy(padded);
      dir.write(tag, 12 + i * 16, "latin1");
      dir.writeUInt32BE(sum(padded), 16 + i * 16);
      dir.writeUInt32BE(offset, 20 + i * 16);
      dir.writeUInt32BE(raw.length, 24 + i * 16);
      if (tag === "head") headAt = offset;
      bodies.push(padded);
      offset += padded.length;
    });
    const file = Buffer.concat([dir, ...bodies]);
    file.writeUInt32BE((0xb1b0afba - sum(file)) >>> 0, headAt + 8);
    return file;
  }
}

module.exports = { Font };
