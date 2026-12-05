// HL Supply — Phase 4
// Scene data for "The Guest Journey" scroll section.
// Rendered by js/guest-journey.js. The static build runs that script so the
// scene copy is in the homepage HTML. Do not hand-copy it into index.html.

// Scene photography lives in assets/catalog/ under descriptive SEO filenames (see docs/IMAGE-FILENAMES.md); `npm run images` builds the -640/-960/-1200 WebP variants.
var A = function (p) { return window.HLRoutes ? window.HLRoutes.asset(p) : p; };

window.HL_SCENES = [
  {
    number: "01",
    name: "The Boutique",
    headline: "The boutique is where a guest takes a piece of the place home.",
    copy: "A tote found on the shelf, a cap tried on in the mirror, a leather piece chosen for someone waiting at home. Objects that belong to the property first, and then to the people who loved it.",
    chips: ["Bags", "Hats", "Leather Goods", "Bottles"],
    imageLabel:
      "Navy woven tote with a small leather logo tag on a travertine counter in a hotel boutique, folded striped linens, a panama hat and a straw bag on the oak shelves behind, arched windows open to the bay.",
    tint: "jt-tint-arrival",
    image: A("assets/catalog/hotel-boutique-custom-tote-bag-display-1200.webp"),
    imageSmall: A("assets/catalog/hotel-boutique-custom-tote-bag-display-960.webp"),
    imageMid: A("assets/catalog/hotel-boutique-custom-tote-bag-display-640.webp"),
    focus: "50% 52%"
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
    image: A("assets/catalog/resort-pool-deck-custom-branded-water-bottle-1200.webp"),
    imageSmall: A("assets/catalog/resort-pool-deck-custom-branded-water-bottle-960.webp"),
    imageMid: A("assets/catalog/resort-pool-deck-custom-branded-water-bottle-640.webp"),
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
    image: A("assets/catalog/beach-club-custom-logo-flip-flops-lounger-1200.webp"),
    imageSmall: A("assets/catalog/beach-club-custom-logo-flip-flops-lounger-960.webp"),
    imageMid: A("assets/catalog/beach-club-custom-logo-flip-flops-lounger-640.webp"),
    focus: "50% 62%"
  },
  {
    number: "04",
    name: "The Suite",
    headline: "Quiet details are often the ones guests remember most.",
    copy: "Slippers at the bedside, a leather tray on the nightstand, a bottle on the ledge: pieces matched to the room’s stone, linen and timber rather than placed in it.",
    chips: ["Slippers", "Leather Goods", "Bottles", "Accessories", "Pets"],
    imageLabel:
      "White terry slippers on a warm stone floor at the foot of a white-dressed bed with navy-piped pillows, an oak nightstand with hydrangeas and a brass lamp, morning light through the window.",
    tint: "jt-tint-suite",
    image: A("assets/catalog/hotel-suite-turndown-custom-slippers-1200.webp"),
    imageSmall: A("assets/catalog/hotel-suite-turndown-custom-slippers-960.webp"),
    imageMid: A("assets/catalog/hotel-suite-turndown-custom-slippers-640.webp"),
    focus: "50% 78%" // portrait source in a landscape stage: keep the slippers and the duvet edge, let the top of the pillows go
  },
  {
    number: "05",
    name: "The Club",
    headline: "From the first tee to the marina, the brand should be something members choose to wear.",
    copy: "Caps, bottles, umbrellas, sunglasses and carryalls that carry the club’s standing onto the course, the court, and the water.",
    chips: ["Hats", "Bottles", "Bags", "Accessories"],
    imageLabel:
      "Forest-green embroidered cap and tortoiseshell sunglasses on a teak table at the marina, striped cushion, yachts and a hillside village across the water.",
    tint: "jt-tint-club",
    image: A("assets/catalog/private-club-custom-embroidered-cap-bottle-1200.webp"),
    imageSmall: A("assets/catalog/private-club-custom-embroidered-cap-bottle-960.webp"),
    imageMid: A("assets/catalog/private-club-custom-embroidered-cap-bottle-640.webp"),
    focus: "50% 66%"
  }
];
