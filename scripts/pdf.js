// Hotel Luxury Supply — PDF writer for the product catalog. Zero dependencies, Node only.
//
// What it does, and nothing more:
//   - pages of any size, coordinates measured from the TOP-LEFT corner in points
//     (y grows downward, like the page layouts are drawn); text y is the baseline
//   - embedded TrueType subsets (scripts/pdf-font.js) with real kerning and ligatures,
//     as Type 0 / CIDFontType2 fonts with a ToUnicode map, so text stays selectable
//     and searchable
//   - filled and stroked rectangles, hairlines, filled circles
//   - JPEG photographs passed through untouched (DCTDecode), PNG with transparency
//   - link annotations (web, mail, phone and in-document), named destinations,
//     a two-level outline (bookmarks), document information and XMP metadata
//   - Flate-compressed streams
// Colors are [r, g, b] in 0..1 (see hex()). Not a general-purpose library.

const fs = require("fs");
const zlib = require("zlib");
const crypto = require("crypto");
const { Font } = require("./pdf-font");

const LETTER = { width: 612, height: 792 };

const n2 = (v) => { const s = (Math.round(v * 100) / 100).toFixed(2); return s.replace(/\.?0+$/, "") || "0"; };
const n4 = (v) => { const s = (Math.round(v * 10000) / 10000).toFixed(4); return s.replace(/\.?0+$/, "") || "0"; };
const rgb = (c) => c.map(n4).join(" ");
function hex(h) {
  const m = /^#?([0-9a-f]{6})$/i.exec(h);
  if (!m) throw new Error("pdf: bad color " + h);
  return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255);
}

// PDF text string: ASCII as a literal, anything else as UTF-16BE with a byte-order mark.
function textString(s) {
  s = String(s);
  if (/^[\x20-\x7e]*$/.test(s)) return "(" + s.replace(/[\\()]/g, "\\$&") + ")";
  let out = "FEFF";
  for (let i = 0; i < s.length; i++) out += s.charCodeAt(i).toString(16).toUpperCase().padStart(4, "0");
  return "<" + out + ">";
}
function pdfDate(d) {
  const p = (v) => String(v).padStart(2, "0");
  return "D:" + d.getUTCFullYear() + p(d.getUTCMonth() + 1) + p(d.getUTCDate()) + p(d.getUTCHours()) + p(d.getUTCMinutes()) + p(d.getUTCSeconds()) + "Z";
}
const xml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// JPEG header: width, height, components. Returns null for anything that is not a JPEG.
function jpegInfo(buf) {
  if (!(buf[0] === 0xff && buf[1] === 0xd8)) return null;
  let i = 2;
  while (i < buf.length - 9) {
    if (buf[i] !== 0xff) { i++; continue; }
    const marker = buf[i + 1];
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7), components: buf[i + 9] };
    }
    i += 2 + len;
  }
  return null;
}

// PNG (8-bit RGB or RGBA, not interlaced) -> raw RGB plus an optional alpha plane.
function pngDecode(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) return null;
  let p = 8, width = 0, height = 0, type = 0;
  const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), tag = buf.toString("latin1", p + 4, p + 8);
    if (tag === "IHDR") {
      width = buf.readUInt32BE(p + 8); height = buf.readUInt32BE(p + 12); type = buf[p + 17];
      if (buf[p + 16] !== 8 || (type !== 2 && type !== 6) || buf[p + 20] !== 0) throw new Error("pdf: only 8-bit RGB/RGBA non-interlaced PNG is supported");
    } else if (tag === "IDAT") idat.push(buf.subarray(p + 8, p + 8 + len));
    else if (tag === "IEND") break;
    p += 12 + len;
  }
  const bpp = type === 6 ? 4 : 3, stride = width * bpp;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const px = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, dst = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[dst + x - bpp] : 0, b = y ? px[dst + x - stride] : 0, c = x >= bpp && y ? px[dst + x - stride - bpp] : 0;
      let v = raw[src + x];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[dst + x] = v & 255;
    }
  }
  if (bpp === 3) return { width, height, rgb: px, alpha: null };
  const out = Buffer.alloc(width * height * 3), alpha = Buffer.alloc(width * height);
  for (let i = 0, n = width * height; i < n; i++) { out[i * 3] = px[i * 4]; out[i * 3 + 1] = px[i * 4 + 1]; out[i * 3 + 2] = px[i * 4 + 2]; alpha[i] = px[i * 4 + 3]; }
  return { width, height, rgb: out, alpha };
}

class Doc {
  constructor(opts) {
    opts = opts || {};
    const size = opts.size || LETTER;
    this.W = size.width; this.H = size.height;
    this.objects = [];          // index = id - 1; a string, or { dict, stream }
    this.pages = [];
    this.fonts = [];            // { font, key }
    this.images = new Map();    // file -> { id, key, width, height }
    this.outline = [];          // { title, page, top, children: [] }
    this.dests = new Map();     // name -> { page, top }
    this.info = { title: opts.title || "", author: opts.author || "", subject: opts.subject || "", keywords: opts.keywords || "", lang: opts.lang || "en-US", date: opts.date || new Date() };
    this.cur = null;
  }
  get width() { return this.W; }
  get height() { return this.H; }
  _alloc() { this.objects.push(null); return this.objects.length; }
  _set(id, obj) { this.objects[id - 1] = obj; return id; }
  _add(obj) { return this._set(this._alloc(), obj); }
  _stream(dict, data, compress) {
    const body = compress === false ? data : zlib.deflateSync(data, { level: 9 });
    return { dict: "<< " + dict + (compress === false ? "" : " /Filter /FlateDecode") + " /Length " + body.length + " >>", stream: body };
  }
  _op(s) { this.cur.ops.push(s); }

  /* ---------- fonts ---------- */

  font(file) {
    const f = { font: file instanceof Font ? file : new Font(file), key: "F" + (this.fonts.length + 1) };
    this.fonts.push(f);
    return f;
  }

  /* ---------- pages ---------- */

  addPage() {
    this.cur = { ops: [], images: new Set(), links: [], index: this.pages.length };
    this.pages.push(this.cur);
    return this.cur;
  }
  get pageIndex() { return this.cur.index; }

  /* ---------- graphics ---------- */

  rect(x, y, w, h, fill) { this._op(`${rgb(fill)} rg ${n2(x)} ${n2(this.H - y - h)} ${n2(w)} ${n2(h)} re f`); }
  // stroked rectangle; the line sits inside the box so neighbours share exact edges
  frame(x, y, w, h, stroke, lw) {
    lw = lw || 0.5;
    this._op(`${rgb(stroke)} RG ${n2(lw)} w ${n2(x + lw / 2)} ${n2(this.H - y - h + lw / 2)} ${n2(w - lw)} ${n2(h - lw)} re S`);
  }
  line(x1, y1, x2, y2, stroke, lw) { this._op(`${rgb(stroke)} RG ${n2(lw || 0.5)} w ${n2(x1)} ${n2(this.H - y1)} m ${n2(x2)} ${n2(this.H - y2)} l S`); }
  _circlePath(cx, cy, r) {
    const k = 0.5522847498 * r, Y = this.H - cy;
    return `${n2(cx + r)} ${n2(Y)} m ${n2(cx + r)} ${n2(Y + k)} ${n2(cx + k)} ${n2(Y + r)} ${n2(cx)} ${n2(Y + r)} c ` +
      `${n2(cx - k)} ${n2(Y + r)} ${n2(cx - r)} ${n2(Y + k)} ${n2(cx - r)} ${n2(Y)} c ` +
      `${n2(cx - r)} ${n2(Y - k)} ${n2(cx - k)} ${n2(Y - r)} ${n2(cx)} ${n2(Y - r)} c ` +
      `${n2(cx + k)} ${n2(Y - r)} ${n2(cx + r)} ${n2(Y - k)} ${n2(cx + r)} ${n2(Y)} c`;
  }
  circle(cx, cy, r, fill) { this._op(`${rgb(fill)} rg ${this._circlePath(cx, cy, r)} f`); }

  /* ---------- text ---------- */

  // width in points. style: { font, size, tracking (points per glyph), lnum }
  measure(str, style) {
    const s = style.font.font.shape(str, { lnum: style.lnum });
    if (!s.glyphs.length) return 0;
    return s.width / style.font.font.unitsPerEm * style.size + (style.tracking || 0) * (s.glyphs.length - 1);
  }
  // style adds: color, align ("left" | "center" | "right"); x is the anchor of that alignment. Returns the width.
  text(str, x, y, style) {
    const f = style.font.font, size = style.size, tracking = style.tracking || 0;
    const s = f.shape(str, { lnum: style.lnum });
    if (!s.glyphs.length) return 0;
    const w = s.width / f.unitsPerEm * size + tracking * (s.glyphs.length - 1);
    const tx = style.align === "center" ? x - w / 2 : style.align === "right" ? x - w : x;
    const parts = [];
    let run = "";
    s.glyphs.forEach((gl, i) => {
      run += gl.g.toString(16).toUpperCase().padStart(4, "0");
      const k = gl.adv - f.adv[gl.g];
      if (k && i < s.glyphs.length - 1) { parts.push("<" + run + ">", n2(-k * 1000 / f.unitsPerEm)); run = ""; }
    });
    if (run) parts.push("<" + run + ">");
    const show = parts.length === 1 ? parts[0] + " Tj" : "[" + parts.join(" ") + "] TJ";
    const op = `BT /${style.font.key} ${n2(size)} Tf ${n4(tracking)} Tc ${rgb(style.color || [0, 0, 0])} rg 1 0 0 1 ${n2(tx)} ${n2(this.H - y)} Tm ${show} ET`;
    // Letterspaced labels: a reader that rebuilds words from glyph positions would copy "L A B E L".
    // The words themselves travel with the span as its replacement text.
    if (tracking > size * 0.1) this._op(`/Span << /ActualText ${textString(s.glyphs.map((gl) => gl.t).join(""))} >> BDC ${op} EMC`);
    else this._op(op);
    return w;
  }

  /* ---------- images ---------- */

  _image(file) {
    let img = this.images.get(file);
    if (img) return img;
    const buf = fs.readFileSync(file);
    const jpg = jpegInfo(buf);
    let id, width, height;
    if (jpg) {
      width = jpg.width; height = jpg.height;
      const cs = jpg.components === 1 ? "/DeviceGray" : jpg.components === 4 ? "/DeviceCMYK" : "/DeviceRGB";
      id = this._add({ dict: `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace ${cs} /BitsPerComponent 8 /Filter /DCTDecode${jpg.components === 4 ? " /Decode [1 0 1 0 1 0 1 0]" : ""} /Length ${buf.length} >>`, stream: buf });
    } else {
      const png = pngDecode(buf);
      if (!png) throw new Error("pdf: " + file + " is neither JPEG nor PNG");
      width = png.width; height = png.height;
      const base = `/Type /XObject /Subtype /Image /Width ${width} /Height ${height} /BitsPerComponent 8`;
      const mask = png.alpha ? this._add(this._stream(base + " /ColorSpace /DeviceGray", png.alpha)) : 0;
      id = this._add(this._stream(base + " /ColorSpace /DeviceRGB" + (mask ? ` /SMask ${mask} 0 R` : ""), png.rgb));
    }
    img = { id, key: "Im" + id, width, height };
    this.images.set(file, img);
    return img;
  }
  // Draw an image in a box. fit "cover" fills the box and crops (focus [fx, fy] in 0..1 picks what stays,
  // default centre; zoom > 1 crops further in); fit "contain" (default) shows the whole image centred.
  // Returns the placed rectangle and the resolution it prints at.
  image(file, x, y, w, h, opts) {
    opts = opts || {};
    if (!fs.existsSync(file)) throw new Error("pdf: missing image " + file);
    const img = this._image(file);
    const cover = opts.fit === "cover";
    const scale = cover ? Math.max(w / img.width, h / img.height) * (opts.zoom || 1) : Math.min(w / img.width, h / img.height);
    const iw = img.width * scale, ih = img.height * scale;
    const fx = opts.focus ? opts.focus[0] : 0.5, fy = opts.focus ? opts.focus[1] : 0.5;
    const dx = x + (w - iw) * fx, dy = y + (h - ih) * fy;
    this.cur.images.add(img);
    const draw = `${n4(iw)} 0 0 ${n4(ih)} ${n2(dx)} ${n2(this.H - dy - ih)} cm /${img.key} Do`;
    if (cover) this._op(`q ${n2(x)} ${n2(this.H - y - h)} ${n2(w)} ${n2(h)} re W n ${draw} Q`);
    else this._op(`q ${draw} Q`);
    return { x: dx, y: dy, w: iw, h: ih, ppi: img.width / (iw / 72) };
  }

  /* ---------- links, destinations, bookmarks ---------- */

  // target: { url } or { dest: name }
  link(x, y, w, h, target) { this.cur.links.push({ rect: [x, this.H - y - h, x + w, this.H - y], target }); }
  dest(name, top) { this.dests.set(name, { page: this.cur.index, top: top || 0 }); }
  // level 0 opens a chapter, level 1 nests under the latest chapter
  bookmark(title, level, top) {
    const item = { title, page: this.cur.index, top: top || 0, children: [] };
    if (level && this.outline.length) this.outline[this.outline.length - 1].children.push(item);
    else this.outline.push(item);
  }

  /* ---------- output ---------- */

  _embedFonts() {
    const out = {};
    for (const f of this.fonts) {
      const font = f.font, upm = font.unitsPerEm, s = 1000 / upm;
      const gids = [...font.used.keys()].sort((a, b) => a - b);
      // subset tag: six capitals derived from the glyph set
      const digest = crypto.createHash("md5").update(font.name + gids.join(",")).digest();
      const tag = [...digest.subarray(0, 6)].map((v) => String.fromCharCode(65 + v % 26)).join("");
      const base = "/" + tag + "+" + font.name;
      const program = font.subset();
      const fileId = this._add(this._stream("/Length1 " + program.length, program));
      const flags = 4 | (font.italic ? 64 : 0); // symbolic (the code is a glyph id) + italic
      const descId = this._add(`<< /Type /FontDescriptor /FontName ${base} /Flags ${flags} /FontBBox [${font.bbox.map((v) => Math.round(v * s)).join(" ")}] /ItalicAngle ${n2(font.italicAngle)} /Ascent ${Math.round(font.ascent * s)} /Descent ${Math.round(font.descent * s)} /CapHeight ${Math.round(font.capHeight * s)} /XHeight ${Math.round(font.xHeight * s)} /StemV ${font.weight >= 600 ? 110 : font.weight >= 500 ? 90 : font.weight >= 400 ? 80 : 60} /FontFile2 ${fileId} 0 R >>`);
      // widths: runs of consecutive glyph ids
      const w = [];
      for (let i = 0; i < gids.length;) {
        let j = i;
        while (j + 1 < gids.length && gids[j + 1] === gids[j] + 1) j++;
        w.push(gids[i] + " [" + gids.slice(i, j + 1).map((g) => Math.round(font.adv[g] * s)).join(" ") + "]");
        i = j + 1;
      }
      const cidId = this._add(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont ${base} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${descId} 0 R /DW 1000 /W [${w.join(" ")}] /CIDToGIDMap /Identity >>`);
      // ToUnicode: glyph id -> the characters it stands for (a ligature maps to all of its letters)
      const rows = gids.filter((g) => g !== 0).map((g) => {
        const text = font.used.get(g);
        let u = "";
        for (let i = 0; i < text.length; i++) u += text.charCodeAt(i).toString(16).toUpperCase().padStart(4, "0");
        return "<" + g.toString(16).toUpperCase().padStart(4, "0") + "> <" + u + ">";
      });
      const blocks = [];
      for (let i = 0; i < rows.length; i += 100) blocks.push(Math.min(100, rows.length - i) + " beginbfchar\n" + rows.slice(i, i + 100).join("\n") + "\nendbfchar");
      const cmap = "/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n" + blocks.join("\n") + "\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend\n";
      const uniId = this._add(this._stream("", Buffer.from(cmap, "latin1")));
      out[f.key] = this._add(`<< /Type /Font /Subtype /Type0 /BaseFont ${base} /Encoding /Identity-H /DescendantFonts [${cidId} 0 R] /ToUnicode ${uniId} 0 R >>`);
    }
    return out;
  }

  render() {
    const fontIds = this._embedFonts();
    const fontRes = Object.entries(fontIds).map(([k, id]) => `/${k} ${id} 0 R`).join(" ");
    const pagesId = this._alloc();
    const pageIds = this.pages.map(() => this._alloc());
    const destArray = (d) => `[${pageIds[d.page]} 0 R /XYZ 0 ${n2(this.H - d.top)} null]`;

    this.pages.forEach((p, i) => {
      const contentId = this._add(this._stream("", Buffer.from(p.ops.join("\n"), "latin1")));
      const xo = [...p.images].map((img) => `/${img.key} ${img.id} 0 R`).join(" ");
      const annots = p.links.map((l) => {
        let action;
        if (l.target.url) action = `/A << /Type /Action /S /URI /URI ${textString(l.target.url)} >>`;
        else {
          const d = this.dests.get(l.target.dest);
          if (!d) throw new Error("pdf: link to unknown destination " + l.target.dest);
          action = "/Dest " + destArray(d);
        }
        return this._add(`<< /Type /Annot /Subtype /Link /Rect [${l.rect.map(n2).join(" ")}] /Border [0 0 0] /F 4 ${action} >>`);
      });
      this._set(pageIds[i], `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${n2(this.W)} ${n2(this.H)}] /Resources << /Font << ${fontRes} >>${xo ? ` /XObject << ${xo} >>` : ""} >> /Contents ${contentId} 0 R${annots.length ? ` /Annots [${annots.map((a) => a + " 0 R").join(" ")}]` : ""} >>`);
    });
    this._set(pagesId, `<< /Type /Pages /Kids [${pageIds.map((i) => i + " 0 R").join(" ")}] /Count ${pageIds.length} >>`);

    // outline (bookmarks): chapters closed, pieces nested under them
    let outlinesId = 0;
    if (this.outline.length) {
      outlinesId = this._alloc();
      const ids = this.outline.map((c) => ({ id: this._alloc(), kids: c.children.map(() => this._alloc()) }));
      this.outline.forEach((c, i) => {
        const me = ids[i];
        c.children.forEach((k, j) => {
          this._set(me.kids[j], `<< /Title ${textString(k.title)} /Parent ${me.id} 0 R${j ? ` /Prev ${me.kids[j - 1]} 0 R` : ""}${j < me.kids.length - 1 ? ` /Next ${me.kids[j + 1]} 0 R` : ""} /Dest ${destArray(k)} >>`);
        });
        this._set(me.id, `<< /Title ${textString(c.title)} /Parent ${outlinesId} 0 R${i ? ` /Prev ${ids[i - 1].id} 0 R` : ""}${i < ids.length - 1 ? ` /Next ${ids[i + 1].id} 0 R` : ""}${me.kids.length ? ` /First ${me.kids[0]} 0 R /Last ${me.kids[me.kids.length - 1]} 0 R /Count -${me.kids.length}` : ""} /Dest ${destArray(c)} >>`);
      });
      this._set(outlinesId, `<< /Type /Outlines /First ${ids[0].id} 0 R /Last ${ids[ids.length - 1].id} 0 R /Count ${ids.length} >>`);
    }

    const I = this.info, when = I.date;
    const iso = when.toISOString().replace(/\.\d+Z$/, "Z");
    const xmp = `<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?>\n<x:xmpmeta xmlns:x="adobe:ns:meta/">\n<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">\n<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmlns:pdf="http://ns.adobe.com/pdf/1.3/">\n<dc:format>application/pdf</dc:format>\n<dc:title><rdf:Alt><rdf:li xml:lang="x-default">${xml(I.title)}</rdf:li></rdf:Alt></dc:title>\n<dc:creator><rdf:Seq><rdf:li>${xml(I.author)}</rdf:li></rdf:Seq></dc:creator>\n<dc:description><rdf:Alt><rdf:li xml:lang="x-default">${xml(I.subject)}</rdf:li></rdf:Alt></dc:description>\n<dc:language><rdf:Bag><rdf:li>${xml(I.lang)}</rdf:li></rdf:Bag></dc:language>\n<xmp:CreateDate>${iso}</xmp:CreateDate>\n<xmp:ModifyDate>${iso}</xmp:ModifyDate>\n<xmp:CreatorTool>${xml(I.author)}</xmp:CreatorTool>\n<pdf:Producer>${xml(I.author)}</pdf:Producer>\n<pdf:Keywords>${xml(I.keywords)}</pdf:Keywords>\n</rdf:Description>\n</rdf:RDF>\n</x:xmpmeta>\n<?xpacket end="w"?>`;
    const xmpId = this._add(this._stream("/Type /Metadata /Subtype /XML", Buffer.from(xmp, "utf8"), false));
    const catalogId = this._add(`<< /Type /Catalog /Pages ${pagesId} 0 R /Lang ${textString(I.lang)} /Metadata ${xmpId} 0 R /ViewerPreferences << /DisplayDocTitle true >>${outlinesId ? ` /Outlines ${outlinesId} 0 R` : ""} >>`);
    const infoId = this._add(`<< /Title ${textString(I.title)} /Author ${textString(I.author)} /Subject ${textString(I.subject)} /Keywords ${textString(I.keywords)} /Creator ${textString(I.author)} /Producer ${textString(I.author)} /CreationDate (${pdfDate(when)}) /ModDate (${pdfDate(when)}) >>`);

    const parts = [Buffer.from("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n", "latin1")];
    const offsets = [];
    let pos = parts[0].length;
    this.objects.forEach((obj, i) => {
      if (obj == null) throw new Error("pdf: object " + (i + 1) + " was never written");
      offsets.push(pos);
      const chunk = typeof obj === "string"
        ? Buffer.from(`${i + 1} 0 obj\n${obj}\nendobj\n`, "latin1")
        : Buffer.concat([Buffer.from(`${i + 1} 0 obj\n${obj.dict}\nstream\n`, "latin1"), obj.stream, Buffer.from("\nendstream\nendobj\n", "latin1")]);
      parts.push(chunk);
      pos += chunk.length;
    });
    const id = crypto.createHash("md5").update(Buffer.concat(parts)).digest("hex").toUpperCase();
    const xref = ["xref", `0 ${this.objects.length + 1}`, "0000000000 65535 f "];
    for (const o of offsets) xref.push(String(o).padStart(10, "0") + " 00000 n ");
    parts.push(Buffer.from(xref.join("\n") + `\ntrailer\n<< /Size ${this.objects.length + 1} /Root ${catalogId} 0 R /Info ${infoId} 0 R /ID [<${id}> <${id}>] >>\nstartxref\n${pos}\n%%EOF\n`, "latin1"));
    return Buffer.concat(parts);
  }
}

module.exports = { Doc, LETTER, hex, jpegInfo, pngDecode };
