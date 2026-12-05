// HL Supply — Phase 6
// Reusable pricing helper. Works with placeholder (null) prices now
// and real numeric prices later without any component changes.

window.HLPricing = (function () {
  "use strict";

  /**
   * Minimum order. Explicit product.moq wins, so the first priced tier
   * can sit above the minimum. Otherwise the first tier quantity is the MOQ.
   */
  function moqOf(product) {
    if (product && typeof product.moq === "number") return product.moq;
    var tiers = (product && product.tiers) || [];
    return tiers.length ? tiers[0].qty : 0;
  }

  /**
   * Resolve the active pricing tier for a product and quantity.
   *
   * Rule: a quantity between two tiers uses the lower qualifying tier.
   * e.g. tiers 200 / 500 / 1000 / 2500 → qty 200–499 uses the 200 tier.
   * A quantity at or above the MOQ but below the first tier has no list
   * price (the order is allowed; the unit price is confirmed on the quote).
   *
   * @param {Object} product  product record with moq and tiers[{qty, price}]
   * @param {number} quantity requested quantity
   * @returns {{
   *   belowMOQ: boolean,
   *   moq: number,
   *   tier: Object|null,
   *   tierIndex: number,      // -1 when below MOQ or below the first tier
   *   unitPrice: number|null, // null while pricing is placeholder or untiered
   *   total: number|null
   * }}
   */
  function resolve(product, quantity) {
    var tiers = (product && product.tiers) || [];
    var moq = moqOf(product);
    var qty = Math.floor(Number(quantity) || 0);

    if (!tiers.length || qty < moq) {
      return {
        belowMOQ: true,
        moq: moq,
        tier: null,
        tierIndex: -1,
        unitPrice: null,
        total: null
      };
    }

    var idx = -1;
    for (var i = 0; i < tiers.length; i++) {
      if (qty >= tiers[i].qty) idx = i;
      else break;
    }

    if (idx < 0) {
      return {
        belowMOQ: false,
        moq: moq,
        tier: null,
        tierIndex: -1,
        unitPrice: null,
        total: null
      };
    }

    var tier = tiers[idx];
    var unitPrice = typeof tier.price === "number" ? tier.price : null;
    var total = unitPrice === null ? null : Math.round(unitPrice * 100) * qty / 100;

    return {
      belowMOQ: false,
      moq: moq,
      tier: tier,
      tierIndex: idx,
      unitPrice: unitPrice,
      total: total
    };
  }

  var QTY_MAX = 1000000;

  /**
   * Integer quantity from a field or a stored value.
   * Digit strings past the maximum are flagged rather than parsed as a float.
   */
  function integerQty(raw) {
    if (typeof raw === "number" && isFinite(raw)) {
      var n = Math.floor(raw);
      if (n < 0) return { qty: 0, above: false };
      return { qty: n > QTY_MAX ? QTY_MAX : n, above: n > QTY_MAX };
    }
    var text = String(raw == null ? "" : raw).trim();
    if (text === "" || !/^\d+(\.\d+)?$/.test(text)) return null;
    var whole = text.split(".")[0].replace(/^0+(?=\d)/, "");
    if (!whole) whole = "0";
    if (whole.length > 7 || (whole.length === 7 && whole > "1000000")) {
      return { qty: QTY_MAX, above: true };
    }
    return { qty: Math.floor(Number(whole)), above: false };
  }

  /**
   * Raise a stored or committed quantity to the site minimum and cap it.
   * A product with no minimum (moq 0) keeps the floored quantity, still capped.
   */
  function clampQty(product, quantity) {
    var parsed = integerQty(quantity);
    var qty = parsed ? parsed.qty : 0;
    if (qty < 0 || !isFinite(qty)) qty = 0;
    if (qty > QTY_MAX) qty = QTY_MAX;
    var min = moqOf(product);
    if (min > 0 && qty < min) qty = min;
    return qty;
  }

  /**
   * Read a quantity field.
   * While the user is typing (no commit, no delta) the digits are left alone.
   * opts.commit snaps an empty or out-of-range value on blur, change, Enter, or paste.
   * opts.delta applies a stepper change, then the same bounds.
   */
  function readQty(product, raw, opts) {
    opts = opts || {};
    var min = moqOf(product);
    if (!(min > 0)) min = 0;
    var parsed = integerQty(raw);
    var qty = parsed ? parsed.qty : null;
    var above = parsed ? parsed.above : false;

    if (opts.delta) {
      var base = parsed ? parsed.qty : (min > 0 ? min : 0);
      qty = base + Number(opts.delta);
      if (!isFinite(qty) || qty < 0) qty = 0;
      above = qty > QTY_MAX;
      parsed = { qty: qty, above: above };
    }

    if (!parsed) {
      if (opts.commit && min > 0) return { value: min, clamped: true, reason: "min", below: true, above: false };
      return { value: null, clamped: false, below: false, above: false };
    }

    var below = min > 0 && qty < min;
    if (!opts.commit && !opts.delta) {
      return { value: qty, clamped: false, below: below, above: above };
    }
    if (below) return { value: min, clamped: true, reason: "min", below: true, above: false };
    if (above || qty > QTY_MAX) return { value: QTY_MAX, clamped: true, reason: "max", below: false, above: true };
    return { value: qty, clamped: false, below: false, above: false };
  }

  /** Short inline note shown when a quantity is under the minimum. */
  function minimumNote(product) {
    var min = moqOf(product);
    if (!(min > 0)) return "";
    var unit = (product && product.unitLabel) || "units";
    return "Minimum order is " + formatQty(min) + " " + unit + ".";
  }

  function maximumNote(product) {
    var unit = (product && product.unitLabel) || "units";
    return "Maximum order is " + formatQty(QTY_MAX) + " " + unit + ".";
  }

  /**
   * Singular price label from the product's unitLabel.
   * "pairs" → "pair", "units" → "unit". A label that is already singular stays.
   */
  function priceUnit(product) {
    var label = String((product && product.unitLabel) || "units").toLowerCase();
    return /s$/.test(label) ? label.slice(0, -1) : label;
  }

  /** Format a unit price. Unpublished prices say "Request a quote". */
  function formatUnit(price) {
    if (typeof price !== "number") return "Request a quote";
    return "$" + price.toFixed(2);
  }

  /** "$2.65 / pair". Unpublished prices stay "Request a quote", with no unit. */
  function formatPer(product, price) {
    if (typeof price !== "number") return formatUnit(price);
    return formatUnit(price) + " / " + priceUnit(product);
  }

  /** Format an estimated total; pending prices render as text. */
  function formatTotal(total) {
    if (typeof total !== "number") return "Estimate pending";
    return "$" + total.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  /** Format a tier quantity, e.g. 2500 → "2,500". */
  function formatQty(qty) {
    return Number(qty).toLocaleString("en-US");
  }

  function lastTier(product) {
    var tiers = (product && product.tiers) || [];
    return tiers.length ? tiers[tiers.length - 1] : null;
  }

  /**
   * The last published tier is open-ended ("1,000+") unless the product
   * is flagged quoteAboveMax, in which case that tier is a ceiling.
   * Earlier tiers stay open ("200+") because the next tier is still published.
   */
  /** Ladder label: only the last tier of an open ladder carries "+". A single tier has no "+". */
  function ladderQtyLabel(product, tier) {
    var tiers = (product && product.tiers) || [];
    var last = lastTier(product);
    var plus = tiers.length > 1 && last && tier && tier.qty === last.qty && !(product && product.quoteAboveMax);
    return formatQty(tier.qty) + (plus ? "+" : "");
  }

  /** Active-tier hint on the quote: "250+", or "1,000" when that ceiling is quoted on request. */
  function activeTierLabel(product, tier) {
    if (!tier) return "";
    var last = lastTier(product);
    var closed = !!(product && product.quoteAboveMax && last && tier.qty === last.qty);
    return formatQty(tier.qty) + (closed ? "" : "+");
  }

  function aboveMaxNote(product) {
    if (!product || !product.quoteAboveMax) return "";
    var last = lastTier(product);
    if (!last) return "";
    return "Above " + formatQty(last.qty) + ": quoted on request";
  }

  /**
   * One sentence for a product whose copy talks about the gap between the
   * minimum and the first published price. Derived from the ladder, so a
   * later price change cannot leave the sentence behind.
   */
  /**
   * The price-ladder line.
   * One of embroidered, laser-etched, or debossed is "the {method} logo."
   * The Atelier's ladder line is its branded patch. Screen-printed canvas
   * totes, flip-flops, molded or sand-print marks, and any other method
   * stay "your logo." Embroidery on request, and debossing into the
   * Atelier's patch, are not given a separate price.
   */
  function logoIncludedSentence(product) {
    if (product && product.slug === "atelier-woven-tote") return "Tier prices include your branded patch.";
    var items = (product && product.customization) || [];
    var methods = [];
    function add(method) {
      if (methods.indexOf(method) < 0) methods.push(method);
    }
    items.forEach(function (item) {
      var s = String(item);
      if (/embroidered logo/i.test(s)) add("embroidered");
      if (/laser-etched/i.test(s)) add("laser-etched");
      if (/debossed logo/i.test(s)) add("debossed");
    });
    if (methods.length !== 1) return "Tier prices include your logo.";
    return "Tier prices include the " + methods[0] + " logo.";
  }

  function tierGapSentence(product) {
    var tiers = (product && product.tiers) || [];
    var first = null;
    for (var i = 0; i < tiers.length; i++) {
      if (typeof tiers[i].price === "number") { first = tiers[i]; break; }
    }
    if (!first) return "";
    var moq = typeof product.moq === "number" ? product.moq : first.qty;
    if (first.qty > moq) {
      return "Published prices start at " + formatQty(first.qty) + ", above the " + formatQty(moq) + "-unit minimum; quantities in that gap are confirmed with the quote.";
    }
    return "Published prices start at the " + formatQty(moq) + "-unit minimum (" + formatUnit(first.price) + ").";
  }

  return {
    moq: moqOf,
    resolve: resolve,
    maxQty: function () { return QTY_MAX; },
    clampQty: clampQty,
    readQty: readQty,
    minimumNote: minimumNote,
    maximumNote: maximumNote,
    priceUnit: priceUnit,
    formatUnit: formatUnit,
    formatPer: formatPer,
    formatTotal: formatTotal,
    formatQty: formatQty,
    ladderQtyLabel: ladderQtyLabel,
    activeTierLabel: activeTierLabel,
    aboveMaxNote: aboveMaxNote,
    logoIncludedSentence: logoIncludedSentence,
    tierGapSentence: tierGapSentence
  };
})();
