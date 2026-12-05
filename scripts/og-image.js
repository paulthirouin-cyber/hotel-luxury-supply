// Open Graph image size and alt, from the file that the page actually uses.
// Width and height are read from the bytes. Alt is the label already written
// for that photograph, with two corrections: the homepage suite, and the
// hand-woven vegan leather tote (never a bare "woven leather").

const fs = require("fs");

const SUITE_IMAGE = "/assets/catalog/luxury-hotel-suite-bespoke-guest-amenities.jpg";
const SUITE_ALT = "Cream hotel suite with navy-piped linens, a brass lamp, and white hydrangeas on a marble nightstand.";
const TOTE_IMAGE = "/assets/catalog/custom-hotel-tote-bags-woven-resort.jpg";
const TOTE_ALT = "Hand-woven vegan leather tote on a sage-green door, with a pool cabana beyond.";
const ATELIER_IMAGE = "/assets/catalog/woven-leather-luxury-resort-tote-bag.webp";
const ATELIER_ALT = "Hand-woven vegan leather tote for hotels and resorts, shown in a custom color.";

function normalize(image) {
  return "/" + String(image || "").replace(/^\/+/, "").split("?")[0];
}

function size(file) {
  const data = fs.readFileSync(file);
  if (data[0] === 0xff && data[1] === 0xd8) {
    let i = 2;
    while (i < data.length - 8) {
      if (data[i] !== 0xff) { i++; continue; }
      const marker = data[i + 1];
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
        return { width: data.readUInt16BE(i + 7), height: data.readUInt16BE(i + 5) };
      }
      if (marker === 0xd8 || marker === 0xd9) { i += 2; continue; }
      i += 2 + data.readUInt16BE(i + 2);
    }
    throw new Error("jpeg has no size: " + file);
  }
  if (data[0] === 0x89 && data.toString("ascii", 1, 4) === "PNG") {
    return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
  }
  if (data.toString("ascii", 0, 4) === "RIFF" && data.toString("ascii", 8, 12) === "WEBP") {
    const kind = data.toString("ascii", 12, 16);
    if (kind === "VP8X") {
      return { width: 1 + data.readUIntLE(24, 3), height: 1 + data.readUIntLE(27, 3) };
    }
    if (kind === "VP8 ") {
      const i = data.indexOf(Buffer.from([0x9d, 0x01, 0x2a]));
      if (i < 0) throw new Error("webp has no size: " + file);
      return { width: data.readUInt16LE(i + 3) & 0x3fff, height: data.readUInt16LE(i + 5) & 0x3fff };
    }
    if (kind === "VP8L") {
      const bits = data.readUInt32LE(21);
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
  }
  throw new Error("unknown image: " + file);
}

function altFor(image, label) {
  const file = normalize(image);
  if (file === SUITE_IMAGE) return SUITE_ALT;
  if (file === TOTE_IMAGE) return TOTE_ALT;
  if (file === ATELIER_IMAGE) return ATELIER_ALT;
  return label || "";
}

// entries: { image, label } from categories, products, and collections.
function altMap(entries) {
  const map = new Map();
  (entries || []).forEach((entry) => {
    if (!entry || !entry.image) return;
    const key = normalize(entry.image);
    if (!key || key === "/" || map.has(key)) return;
    const alt = altFor(key, entry.label);
    if (alt) map.set(key, alt);
  });
  map.set(SUITE_IMAGE, SUITE_ALT);
  map.set(TOTE_IMAGE, TOTE_ALT);
  map.set(ATELIER_IMAGE, ATELIER_ALT);
  return map;
}

module.exports = { size, normalize, altFor, altMap, SUITE_IMAGE, SUITE_ALT, TOTE_IMAGE, TOTE_ALT, ATELIER_IMAGE, ATELIER_ALT };
