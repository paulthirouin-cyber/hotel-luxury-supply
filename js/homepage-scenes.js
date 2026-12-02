// HL Supply — Phase 4
// Scene data for "The Guest Journey" scroll section.
// Rendered by js/guest-journey.js — do not duplicate this content in index.html.

// Scene photography lives in assets/catalog/cat-scene-<key>.jpg; `npm run images` builds the -960/-1600 WebP variants.
var A = function (p) { return window.HLRoutes ? window.HLRoutes.asset(p) : p; };

window.HL_SCENES = [
  {
    number: "01",
    name: "The Boutique",
    headline: "The boutique is where a guest takes a piece of the place home.",
    copy: "A tote found on the shelf, a cap tried on in the mirror, a leather piece chosen for someone waiting at home. Objects that belong to the property first, and then to the people who loved it.",
    chips: ["Bags", "Hats", "Leather Goods", "Bottles"],
    // Photo is interim (the arrival weekender) until boutique photography is supplied; keep the file key so variants resolve.
    imageLabel:
      "Canvas weekender with navy leather trim on a stone bench at a Mediterranean villa entrance, lemon tree and sea beyond.",
    tint: "jt-tint-arrival",
    image: A("assets/catalog/cat-scene-arrival-1600.webp"),
    imageSmall: A("assets/catalog/cat-scene-arrival-960.webp"),
    focus: "50% 70%"
  },
  {
    number: "02",
    name: "Poolside",
    headline: "A pool deck becomes more memorable when every detail belongs.",
    copy: "The tote on the lounger, the cap, the bottle in the shade, all in the stripe of the umbrellas. The whole deck reads as one idea.",
    chips: ["Bags", "Hats", "Bottles", "Accessories"],
    imageLabel:
      "Forest-green insulated bottle with a rope loop on a teak table at the edge of an infinity pool, striped cushions, a glass of water and the Riviera coast beyond.",
    tint: "jt-tint-poolside",
    image: A("assets/catalog/cat-scene-poolside-1600.webp"),
    imageSmall: A("assets/catalog/cat-scene-poolside-960.webp"),
    focus: "50% 56%"
  },
  {
    number: "03",
    name: "Beach Club",
    headline: "What a guest carries off the beach is the photograph they post.",
    copy: "Beach bags, flip-flops and bucket hats designed to be wanted, worn, and taken home, in the club’s own colors rather than anyone else’s.",
    chips: ["Bags", "Flip-flops", "Hats", "Bottles"],
    imageLabel:
      "Navy and white striped flip-flops leaning against a teak lounger on the sand, folded striped towels, scalloped parasols and the bay behind.",
    tint: "jt-tint-beach",
    image: A("assets/catalog/cat-scene-beach-1600.webp"),
    imageSmall: A("assets/catalog/cat-scene-beach-960.webp"),
    focus: "50% 62%"
  },
  {
    number: "04",
    name: "The Suite",
    headline: "Quiet details are often the ones guests remember most.",
    copy: "Slippers at the bedside, a leather tray on the nightstand, a bottle on the ledge: pieces matched to the room’s stone, linen and timber rather than placed in it.",
    chips: ["Slippers", "Leather Goods", "Bottles", "Accessories", "Pets"],
    imageLabel:
      "White ribbed slippers with a navy crest on a limestone floor at the foot of a linen-dressed bed, arched window open to olive trees and the sea.",
    tint: "jt-tint-suite",
    image: A("assets/catalog/cat-scene-suite-1600.webp"),
    imageSmall: A("assets/catalog/cat-scene-suite-960.webp"),
    focus: "50% 84%"
  },
  {
    number: "05",
    name: "The Club",
    headline: "From the first tee to the marina, the crest should be something members choose to wear.",
    copy: "Caps, bottles, umbrellas, sunglasses and carryalls that carry the club’s standing onto the course, the court, and the water.",
    chips: ["Hats", "Bottles", "Bags", "Accessories"],
    imageLabel:
      "Forest-green embroidered cap and tortoiseshell sunglasses on a teak table at the marina, striped cushion, yachts and a hillside village across the water.",
    tint: "jt-tint-club",
    image: A("assets/catalog/cat-scene-club-1600.webp"),
    imageSmall: A("assets/catalog/cat-scene-club-960.webp"),
    focus: "50% 66%"
  }
];
