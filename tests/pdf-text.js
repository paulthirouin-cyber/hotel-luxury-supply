// PDF text reader shared by the catalog suite and the dist name guard.
// Same read the catalog suite uses: cross-reference table, page content
// streams inflated, glyphs decoded through each font's ToUnicode map.
// pdfPlainText also includes the document info dictionary and XMP metadata
// (title, author, creator, producer) so a name in the file properties is seen.
const zlib = require("zlib");

function flat(s) { return String(s).replace(/\s+/g, ""); }

function readPdf(buf) {
  const s = buf.toString("latin1");
  const start = Number((/startxref\s+(\d+)\s+%%EOF\s*$/.exec(s) || [])[1]);
  const head = /^xref\n0 (\d+)\n/.exec(s.slice(start, start + 32));
  if (!head) throw new Error("no cross-reference table at startxref");
  const count = Number(head[1]), table = start + head[0].length;
  const objects = new Map();
  let offsetsOk = true;
  for (let id = 1; id < count; id++) {
    const off = Number(s.slice(table + id * 20, table + id * 20 + 10));
    const header = id + " 0 obj\n";
    if (s.slice(off, off + header.length) !== header) { offsetsOk = false; continue; }
    const body = off + header.length;
    const endDict = s.indexOf("\nendobj", body), streamAt = s.indexOf("\nstream\n", body);
    if (streamAt > -1 && streamAt < endDict + 1e9 && (s.indexOf("\nendobj", body) > streamAt)) {
      const dict = s.slice(body, streamAt);
      const len = Number((/\/Length (\d+)/.exec(dict) || [])[1]);
      const raw = buf.subarray(streamAt + 8, streamAt + 8 + len);
      objects.set(id, { dict, raw, get data() { return /\/FlateDecode/.test(dict) ? zlib.inflateSync(raw) : raw; } });
    } else objects.set(id, { dict: s.slice(body, endDict), raw: null });
  }
  const trailer = s.slice(s.indexOf("trailer", start));
  const ref = (text, key) => Number((new RegExp("/" + key + " (\\d+) 0 R").exec(text) || [])[1]);
  const root = objects.get(ref(trailer, "Root")), info = objects.get(ref(trailer, "Info"));
  const kids = [...objects.get(ref(root.dict, "Pages")).dict.matchAll(/(\d+) 0 R/g)].map((m) => Number(m[1]));
  const toUnicode = new Map(); // font object id -> Map(glyph id -> text)
  const fontMap = (id) => {
    if (!toUnicode.has(id)) {
      const cmap = objects.get(ref(objects.get(id).dict, "ToUnicode")).data.toString("latin1"), m = new Map();
      for (const row of cmap.matchAll(/<([0-9A-F]{4})> <([0-9A-F]+)>/g)) {
        let text = "";
        for (let i = 0; i < row[2].length; i += 4) text += String.fromCharCode(parseInt(row[2].slice(i, i + 4), 16));
        m.set(parseInt(row[1], 16), text);
      }
      toUnicode.set(id, m);
    }
    return toUnicode.get(id);
  };
  const pages = kids.map((id) => {
    const dict = objects.get(id).dict;
    const fonts = {}, images = {};
    for (const m of (/\/Font << (.*?) >>/.exec(dict) || ["", ""])[1].matchAll(/\/(F\d+) (\d+) 0 R/g)) fonts[m[1]] = Number(m[2]);
    for (const m of (/\/XObject << (.*?) >>/.exec(dict) || ["", ""])[1].matchAll(/\/(Im\d+) (\d+) 0 R/g)) {
      const d = objects.get(Number(m[2])).dict;
      images[m[1]] = { id: Number(m[2]), width: Number(/\/Width (\d+)/.exec(d)[1]), height: Number(/\/Height (\d+)/.exec(d)[1]), jpeg: /\/DCTDecode/.test(d) };
    }
    const content = objects.get(ref(dict, "Contents")).data.toString("latin1");
    const runs = [];
    for (const m of content.matchAll(/BT \/(F\d+) ([\d.]+) Tf ([-\d.]+) Tc [\d. ]+ rg 1 0 0 1 ([-\d.]+) ([-\d.]+) Tm (.*?) ET/g)) {
      const map = fontMap(fonts[m[1]]);
      let text = "", unmapped = 0;
      for (const h of m[6].matchAll(/<([0-9A-F]+)>/g)) for (let i = 0; i < h[1].length; i += 4) { const g = parseInt(h[1].slice(i, i + 4), 16); if (map.has(g)) text += map.get(g); else unmapped++; }
      runs.push({ font: m[1], size: Number(m[2]), x: Number(m[4]), y: Number(m[5]), text, unmapped });
    }
    const placed = [];
    for (const m of content.matchAll(/([\d.]+) 0 0 ([\d.]+) [-\d.]+ [-\d.]+ cm \/(Im\d+) Do/g)) placed.push({ name: m[3], w: Number(m[1]), h: Number(m[2]), image: images[m[3]] });
    const links = [...(/\/Annots \[(.*?)\]/.exec(dict) || ["", ""])[1].matchAll(/(\d+) 0 R/g)].map((m) => {
      const a = objects.get(Number(m[1])).dict;
      const uri = /\/URI \((.*?)\)/.exec(a), dest = /\/Dest \[(\d+) 0 R/.exec(a);
      return { rect: /\/Rect \[([^\]]+)\]/.exec(a)[1].split(" ").map(Number), uri: uri ? uri[1] : null, dest: dest ? kids.indexOf(Number(dest[1])) + 1 : null };
    });
    const box = /\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/.exec(dict);
    return { runs, text: runs.map((r) => r.text).join(" "), placed, links, width: Number(box[1]), height: Number(box[2]) };
  });
  pages.forEach((p) => { p.flat = flat(p.text); });
  return { s, objects, root: root.dict, info: info.dict, kids, pages, offsetsOk, count, fontIds: [...new Set(kids.flatMap((id) => [...objects.get(id).dict.matchAll(/\/F\d+ (\d+) 0 R/g)].map((m) => Number(m[1]))))] };
}


function pdfPlainText(buf) {
  const pdf = readPdf(buf);
  const parts = [pdf.info || ""];
  const metaRef = /\/Metadata (\d+) 0 R/.exec(pdf.root || "");
  if (metaRef) {
    const obj = pdf.objects.get(Number(metaRef[1]));
    if (obj && obj.data) parts.push(obj.data.toString("utf8"));
    else if (obj && obj.dict) parts.push(obj.dict);
  }
  for (const page of pdf.pages) parts.push(page.text);
  return parts.join("\n");
}

module.exports = { readPdf, pdfPlainText };
