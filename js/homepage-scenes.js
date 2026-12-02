// HL Supply — Phase 4
// Scene data for "The Guest Journey" scroll section.
// Rendered by js/guest-journey.js — do not duplicate this content in index.html.

// Scene photography lives in assets/catalog/cat-scene-<key>.jpg; `npm run images` builds the -960/-1600 WebP variants.
var A = function (p) { return window.HLRoutes ? window.HLRoutes.asset(p) : p; };

window.HL_SCENES = [
  {
    number: "01",
    name: "Arrival",
    headline: "The first object a guest touches should already feel considered.",
    copy: "Custom bags, luggage details, and welcome goods create a branded arrival moment before the room is even reached.",
    chips: ["Bags", "Leather Goods", "Accessories", "Pets"],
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
    copy: "Totes, caps, bottles, sunglasses, and towels turn leisure moments into property moments.",
    chips: ["Bags", "Hats", "Bottles", "Accessories"],
    imageLabel:
      "Cream insulated bottle on a teak side table beside an infinity pool, striped lounger and olive branches in the sun.",
    tint: "jt-tint-poolside",
    image: A("assets/catalog/cat-scene-poolside-1600.webp"),
    imageSmall: A("assets/catalog/cat-scene-poolside-960.webp"),
    focus: "50% 50%"
  },
  {
    number: "03",
    name: "Beach Club",
    headline: "The right object makes the whole destination feel branded.",
    copy: "Beach bags, flip-flops, bucket hats, and bottles give guests something useful, photogenic, and worth taking home.",
    chips: ["Bags", "Flip-flops", "Hats", "Bottles"],
    imageLabel:
      "Navy flip-flops with ivory straps on warm sand beneath a striped umbrella, lounger and sea behind.",
    tint: "jt-tint-beach",
    image: A("assets/catalog/cat-scene-beach-1600.webp"),
    imageSmall: A("assets/catalog/cat-scene-beach-960.webp"),
    focus: "50% 100%"
  },
  {
    number: "04",
    name: "The Suite",
    headline: "Quiet details are often the ones guests remember most.",
    copy: "Slippers, leather trays, bottles, sleep masks, and bathroom goods bring a finished hospitality feeling into the room.",
    chips: ["Slippers", "Leather Goods", "Bottles", "Accessories", "Pets"],
    imageLabel:
      "Ivory terry slippers on travertine beside a linen-dressed bed, striped throw and sea view through the window.",
    tint: "jt-tint-suite",
    image: A("assets/catalog/cat-scene-suite-1600.webp"),
    imageSmall: A("assets/catalog/cat-scene-suite-960.webp"),
    focus: "50% 100%"
  },
  {
    number: "05",
    name: "The Club",
    headline: "From the course to the marina, branded goods should feel wearable.",
    copy: "Caps, bottles, umbrellas, sunglasses, and carryalls extend the property experience into golf, tennis, yacht, and private club settings.",
    chips: ["Hats", "Bottles", "Bags", "Accessories"],
    imageLabel:
      "Navy cotton cap and tortoiseshell sunglasses on a teak marina table, yachts and the harbour town behind.",
    tint: "jt-tint-club",
    image: A("assets/catalog/cat-scene-club-1600.webp"),
    imageSmall: A("assets/catalog/cat-scene-club-960.webp"),
    focus: "50% 78%"
  }
];
