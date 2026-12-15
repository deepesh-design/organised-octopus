import { CONTACT } from "./config";

// The Organised Octopus pieces: names, one-line descriptions and studio
// photography from organisedoctopus.com (repo deepesh-design/organised-octopus).
// Each piece is made by hand (3D printed, then sanded, painted and finished
// over a few weeks). There are no collections: a piece is for the home, the
// office or both.
//
// This file is the catalogue of record for images and default wording. Stock
// settings (on site or hidden, availability, lead time, dimensions, and any
// rewording) are managed at /admin/stock and stored in the
// `store_pieces` table; lib/store/catalog.ts merges them over these defaults.

/** The two filters shown on the site; a piece can also be for "Both". */
export const SPACES = ["Home", "Office"] as const;
export type Space = (typeof SPACES)[number] | "Both";

export const AVAILABILITY = ["made_to_order", "in_stock", "sold_out"] as const;
export type Availability = (typeof AVAILABILITY)[number];

export type PieceImage = { src: string; sm: string; alt: string };

/**
 * The stores a piece is sold in (country codes from lib/store/countries.ts).
 * India and the US have separate catalogues: a visitor in one store never sees
 * the other store's pieces.
 */
export type StoreCode = "IN" | "US";

/** A colour/finish of a piece, with its own photos (OUTFIT's "Color" choice). */
export type Variant = { id: string; name: string; /** CSS colour for the swatch. */ swatch: string; images: PieceImage[] };

export type Product = {
  slug: string;
  name: string;
  space: Space;
  /** One line, as on the live site. */
  description: string;
  /**
   * Up to five: a white-background hero first, then settings and details
   * (made with scripts/generate-photos.mjs from photographs of the piece).
   */
  images: PieceImage[];
  /**
   * Colours/finishes, each with its own photos; the piece page lets visitors
   * pick one. `images` then holds each variant's main photo (cards wipe to the
   * second one on hover).
   */
  variants?: Variant[];
  /** The store catalogues it's in. */
  stores: readonly StoreCode[];
  /** Shown on the site. */
  visible: boolean;
  availability: Availability;
  /** Pieces ready to ship, when availability is "in_stock". */
  stockQty: number | null;
  /** Typical making time for made-to-order pieces. */
  leadTimeWeeks: number | null;
  /** e.g. "H 48 cm, Ø 14 cm base". */
  dimensions: string;
  /** e.g. "Painted PLA, cast concrete". */
  materials: string;
  sortOrder: number;
};

/** Stock defaults for the earlier pieces from organisedoctopus.com: kept, but hidden until switched on in Stock. */
const EARLIER = { stores: ["IN"], visible: false, availability: "sold_out", stockQty: null, leadTimeWeeks: null, dimensions: "", materials: "" } as const;

export const PRODUCTS: Product[] = [
  {
    // The first piece of the relaunch. Working name: rename it in Stock.
    slug: "three-red-flowers",
    name: "Three Red Flowers",
    space: "Both",
    description: "Three red flowers, five feet tall, on a cast concrete base. They never need watering.",
    stores: ["IN"],
    images: [
      { src: "/oo/scenes/three-red-flowers-grey.webp", sm: "/oo/scenes/sm/three-red-flowers-grey.webp", alt: "Three Red Flowers, studio photo on grey" },
      { src: "/oo/scenes/three-red-flowers-light.webp", sm: "/oo/scenes/sm/three-red-flowers-light.webp", alt: "Three Red Flowers in a concrete gallery, a shaft of sunlight across the flowers" },
      { src: "/oo/scenes/three-red-flowers-studio.webp", sm: "/oo/scenes/sm/three-red-flowers-studio.webp", alt: "Three Red Flowers in a concrete artist’s studio-loft" },
      { src: "/oo/scenes/three-red-flowers-macro-gloss.webp", sm: "/oo/scenes/sm/three-red-flowers-macro-gloss.webp", alt: "Close-up of a petal edge: smooth, clear-coated red" },
    ],
    visible: true,
    availability: "sold_out",
    stockQty: null,
    leadTimeWeeks: null,
    dimensions: "H 152 cm (5 ft)",
    materials: "",
    sortOrder: 0,
  },
  {
    ...EARLIER,
    sortOrder: 10,
    slug: "geometric-deer-head",
    name: "Geometric Deer Head",
    space: "Office",
    description: "A low-poly deer head, framed and mounted on the wall.",
    images: [
      { src: "/oo/scenes/geometric-deer-head.webp", sm: "/oo/scenes/sm/geometric-deer-head.webp", alt: "Geometric Deer Head in an office setting" },
      { src: "/oo/products/geometric-deer-head.webp", sm: "/oo/products/sm/geometric-deer-head.webp", alt: "Geometric Deer Head" },
      { src: "/oo/products/gallery/geometric-deer-head-side.webp", sm: "/oo/products/gallery/sm/geometric-deer-head-side.webp", alt: "Geometric Deer Head, side angle" },
      { src: "/oo/products/gallery/geometric-deer-head-closeup.webp", sm: "/oo/products/gallery/sm/geometric-deer-head-closeup.webp", alt: "Geometric Deer Head, close-up of surface texture and detail" },
    ],
  },
  {
    ...EARLIER,
    sortOrder: 20,
    slug: "geometric-dog-side-table",
    name: "Geometric Dog Side Table",
    space: "Home",
    description: "A low-poly dog holding a brass tray.",
    images: [
      { src: "/oo/scenes/geometric-dog-side-table.webp", sm: "/oo/scenes/sm/geometric-dog-side-table.webp", alt: "Geometric Dog Side Table in a home setting" },
      { src: "/oo/products/geometric-dog-side-table.webp", sm: "/oo/products/sm/geometric-dog-side-table.webp", alt: "Geometric Dog Side Table" },
      { src: "/oo/products/gallery/geometric-dog-side-table-side.webp", sm: "/oo/products/gallery/sm/geometric-dog-side-table-side.webp", alt: "Geometric Dog Side Table, side angle" },
      { src: "/oo/products/gallery/geometric-dog-side-table-closeup.webp", sm: "/oo/products/gallery/sm/geometric-dog-side-table-closeup.webp", alt: "Geometric Dog Side Table, close-up of surface texture and detail" },
    ],
  },
  {
    ...EARLIER,
    sortOrder: 30,
    slug: "lion-head-wall-mount",
    name: "Lion Head Wall Mount",
    space: "Office",
    description: "A bronze lion head, mounted and ready to watch the room.",
    images: [
      { src: "/oo/scenes/lion-head-wall-mount.webp", sm: "/oo/scenes/sm/lion-head-wall-mount.webp", alt: "Lion Head Wall Mount in an office setting" },
      { src: "/oo/products/lion-head-wall-mount.webp", sm: "/oo/products/sm/lion-head-wall-mount.webp", alt: "Lion Head Wall Mount" },
      { src: "/oo/products/gallery/lion-head-wall-mount-secondary-v2.webp", sm: "/oo/products/gallery/sm/lion-head-wall-mount-secondary-v2.webp", alt: "Lion Head Wall Mount, front view" },
      { src: "/oo/products/gallery/lion-head-wall-mount-closeup.webp", sm: "/oo/products/gallery/sm/lion-head-wall-mount-closeup.webp", alt: "Lion Head Wall Mount, close-up of surface texture and detail" },
    ],
  },
  {
    ...EARLIER,
    sortOrder: 40,
    slug: "elephant-wall-planter",
    name: "Elephant Wall Planter",
    space: "Home",
    description: "A carved elephant head with room for a plant on top.",
    images: [
      { src: "/oo/scenes/elephant-wall-planter.webp", sm: "/oo/scenes/sm/elephant-wall-planter.webp", alt: "Elephant Wall Planter in a home setting" },
      { src: "/oo/products/elephant-planter.webp", sm: "/oo/products/sm/elephant-planter.webp", alt: "Elephant Wall Planter" },
      { src: "/oo/products/gallery/elephant-wall-planter-closeup.webp", sm: "/oo/products/gallery/sm/elephant-wall-planter-closeup.webp", alt: "Elephant Wall Planter, close-up of surface texture and detail" },
    ],
  },
  {
    ...EARLIER,
    sortOrder: 50,
    slug: "bronze-monkey-side-table",
    name: "Bronze Monkey Side Table",
    space: "Office",
    description: "A bronze monkey holding a round glass tray overhead.",
    images: [
      { src: "/oo/scenes/bronze-monkey-side-table.webp", sm: "/oo/scenes/sm/bronze-monkey-side-table.webp", alt: "Bronze Monkey Side Table in an office setting" },
      { src: "/oo/products/bronze-monkey-side-table.webp", sm: "/oo/products/sm/bronze-monkey-side-table.webp", alt: "Bronze Monkey Side Table" },
      { src: "/oo/products/gallery/bronze-monkey-side-table-side.webp", sm: "/oo/products/gallery/sm/bronze-monkey-side-table-side.webp", alt: "Bronze Monkey Side Table, side angle" },
      { src: "/oo/products/gallery/bronze-monkey-side-table-closeup.webp", sm: "/oo/products/gallery/sm/bronze-monkey-side-table-closeup.webp", alt: "Bronze Monkey Side Table, close-up of surface texture and detail" },
    ],
  },
  {
    ...EARLIER,
    visible: true,
    sortOrder: 60,
    slug: "pink-elephant-side-table",
    name: "Pink Elephant Side Table",
    space: "Home",
    description: "A pink elephant balancing a round tabletop on its trunk.",
    images: [
      { src: "/oo/scenes/pink-elephant-side-table-grey.webp", sm: "/oo/scenes/sm/pink-elephant-side-table-grey.webp", alt: "Pink Elephant Side Table, studio photo on grey" },
      { src: "/oo/scenes/pink-elephant-side-table.webp", sm: "/oo/scenes/sm/pink-elephant-side-table.webp", alt: "Pink Elephant Side Table in a home interior" },
      { src: "/oo/products/gallery/pink-elephant-side-table-selected-lifestyle-v6.webp", sm: "/oo/products/gallery/sm/pink-elephant-side-table-selected-lifestyle-v6.webp", alt: "Pink Elephant Side Table styled in a living room" },
      { src: "/oo/products/gallery/pink-elephant-side-table-closeup.webp", sm: "/oo/products/gallery/sm/pink-elephant-side-table-closeup.webp", alt: "Pink Elephant Side Table, close-up of surface texture and detail" },
    ],
  },
  {
    ...EARLIER,
    visible: true,
    sortOrder: 70,
    slug: "nobo-side-stand",
    name: "Nobo Side Stand",
    space: "Home",
    description: "A round little creature with an open shelf on its head.",
    images: [
      { src: "/oo/scenes/nobo-side-stand-grey.webp", sm: "/oo/scenes/sm/nobo-side-stand-grey.webp", alt: "Nobo Side Stand, studio photo on grey" },
      { src: "/oo/scenes/nobo-side-stand.webp", sm: "/oo/scenes/sm/nobo-side-stand.webp", alt: "Nobo Side Stand in a home interior" },
      { src: "/oo/products/gallery/nobo-side-stand-selected-lifestyle-v6.webp", sm: "/oo/products/gallery/sm/nobo-side-stand-selected-lifestyle-v6.webp", alt: "Nobo Side Stand styled in a living room" },
      { src: "/oo/products/gallery/nobo-side-stand-side.webp", sm: "/oo/products/gallery/sm/nobo-side-stand-side.webp", alt: "Nobo Side Stand, side angle" },
      { src: "/oo/products/gallery/nobo-side-stand-closeup.webp", sm: "/oo/products/gallery/sm/nobo-side-stand-closeup.webp", alt: "Nobo Side Stand, close-up of surface texture and detail" },
    ],
  },
  {
    ...EARLIER,
    sortOrder: 80,
    slug: "tree-hugger-side-table",
    name: "Tree Hugger Side Table",
    space: "Home",
    description: "A bear hugging a tree that holds up a scalloped tray.",
    images: [
      { src: "/oo/scenes/tree-hugger-side-table.webp", sm: "/oo/scenes/sm/tree-hugger-side-table.webp", alt: "Tree Hugger Side Table in a home setting" },
      { src: "/oo/products/tree-hugger-side-table.webp", sm: "/oo/products/sm/tree-hugger-side-table.webp", alt: "Tree Hugger Side Table" },
      { src: "/oo/products/gallery/tree-hugger-side-table-side.webp", sm: "/oo/products/gallery/sm/tree-hugger-side-table-side.webp", alt: "Tree Hugger Side Table, side angle" },
      { src: "/oo/products/gallery/tree-hugger-side-table-closeup.webp", sm: "/oo/products/gallery/sm/tree-hugger-side-table-closeup.webp", alt: "Tree Hugger Side Table, close-up of surface texture and detail" },
    ],
  },
  {
    ...EARLIER,
    dimensions: "Tallest piece H 107 cm (3½ ft)",
    sortOrder: 90,
    slug: "black-gold-chess-trio",
    name: "Black & Gold Chess Trio",
    space: "Both",
    description: "A knight, a king and a queen in black and gold.",
    images: [
      { src: "/oo/scenes/black-gold-chess-trio-light.webp", sm: "/oo/scenes/sm/black-gold-chess-trio-light.webp", alt: "Black & Gold Chess Trio in a concrete gallery, a shaft of sunlight across the pieces" },
      { src: "/oo/products/chess-pieces-black-gold.webp", sm: "/oo/products/sm/chess-pieces-black-gold.webp", alt: "Black & Gold Chess Trio" },
      { src: "/oo/scenes/black-gold-chess-trio-corridor.webp", sm: "/oo/scenes/sm/black-gold-chess-trio-corridor.webp", alt: "Black & Gold Chess Trio on a low plinth in a skylit concrete gallery" },
      { src: "/oo/products/gallery/black-gold-chess-trio-side.webp", sm: "/oo/products/gallery/sm/black-gold-chess-trio-side.webp", alt: "Black & Gold Chess Trio, side angle" },
      { src: "/oo/products/gallery/black-gold-chess-trio-closeup.webp", sm: "/oo/products/gallery/sm/black-gold-chess-trio-closeup.webp", alt: "Black & Gold Chess Trio, close-up of surface texture and detail" },
    ],
  },
  {
    ...EARLIER,
    visible: true,
    sortOrder: 95,
    slug: "the-knight",
    name: "The Knight",
    space: "Both",
    description: "A chess knight, two and a half feet tall. It only moves when you move it.",
    dimensions: "H 76 cm (2½ ft)",
    images: [
      { src: "/oo/scenes/the-knight-cobalt-grey.webp", sm: "/oo/scenes/sm/the-knight-cobalt-grey.webp", alt: "The Knight in cobalt and white, studio photo on grey" },
      { src: "/oo/scenes/the-knight-black-grey.webp", sm: "/oo/scenes/sm/the-knight-black-grey.webp", alt: "The Knight in matte black, studio photo on grey" },
    ],
    variants: [
      {
        id: "cobalt",
        name: "Cobalt & White",
        swatch: "linear-gradient(135deg, #1d2f8f 50%, #f4f2ee 50%)",
        images: [
          { src: "/oo/scenes/the-knight-cobalt-grey.webp", sm: "/oo/scenes/sm/the-knight-cobalt-grey.webp", alt: "The Knight in cobalt and white, studio photo on grey" },
          { src: "/oo/scenes/the-knight-cobalt-apricot.webp", sm: "/oo/scenes/sm/the-knight-cobalt-apricot.webp", alt: "The Knight in cobalt and white on a warm apricot backdrop" },
          { src: "/oo/scenes/the-knight-cobalt-close.webp", sm: "/oo/scenes/sm/the-knight-cobalt-close.webp", alt: "Close-up of the glossy cobalt head and mane" },
        ],
      },
      {
        id: "black",
        name: "Matte Black",
        swatch: "#151515",
        images: [
          { src: "/oo/scenes/the-knight-black-grey.webp", sm: "/oo/scenes/sm/the-knight-black-grey.webp", alt: "The Knight in matte black, studio photo on grey" },
          { src: "/oo/scenes/the-knight-black-stone.webp", sm: "/oo/scenes/sm/the-knight-black-stone.webp", alt: "The Knight in matte black on a warm stone backdrop" },
          { src: "/oo/scenes/the-knight-black-close.webp", sm: "/oo/scenes/sm/the-knight-black-close.webp", alt: "Close-up of the carved matte black head and mane" },
        ],
      },
    ],
  },
  {
    ...EARLIER,
    dimensions: "Tallest piece H 107 cm (3½ ft)",
    sortOrder: 100,
    slug: "bronze-chess-trio",
    name: "Bronze Chess Trio",
    space: "Both",
    description: "A knight, a queen and a king in antique bronze.",
    images: [
      { src: "/oo/scenes/bronze-chess-trio-grey.webp", sm: "/oo/scenes/sm/bronze-chess-trio-grey.webp", alt: "Bronze Chess Trio, studio photo on grey" },
      { src: "/oo/scenes/bronze-chess-trio-light.webp", sm: "/oo/scenes/sm/bronze-chess-trio-light.webp", alt: "Bronze Chess Trio in a concrete gallery, a shaft of sunlight across the pieces" },
      { src: "/oo/scenes/bronze-chess-trio-macro-crown.webp", sm: "/oo/scenes/sm/bronze-chess-trio-macro-crown.webp", alt: "Close-up of the king’s cast crown and bronze patina" },
    ],
  },
  {
    ...EARLIER,
    visible: true,
    sortOrder: 110,
    slug: "head-case-side-table",
    name: "Head Case Side Table",
    space: "Home",
    description: "A classical head that holds a stack of books and a lamp.",
    images: [
      { src: "/oo/scenes/head-case-side-table-grey.webp", sm: "/oo/scenes/sm/head-case-side-table-grey.webp", alt: "Head Case Side Table, studio photo on grey" },
      { src: "/oo/scenes/head-case-side-table.webp", sm: "/oo/scenes/sm/head-case-side-table.webp", alt: "Head Case Side Table in a home interior" },
      { src: "/oo/products/gallery/head-case-side-table-selected-lifestyle-v6.webp", sm: "/oo/products/gallery/sm/head-case-side-table-selected-lifestyle-v6.webp", alt: "Head Case Side Table styled in a living room" },
      { src: "/oo/products/gallery/head-case-side-table-closeup.webp", sm: "/oo/products/gallery/sm/head-case-side-table-closeup.webp", alt: "Head Case Side Table, close-up of surface texture and detail" },
    ],
  },
  {
    ...EARLIER,
    sortOrder: 120,
    slug: "ember-side-table",
    name: "Ember Side Table",
    space: "Home",
    description: "A small fire with a wide mouth. Snacks go inside.",
    images: [
      { src: "/oo/scenes/ember-side-table.webp", sm: "/oo/scenes/sm/ember-side-table.webp", alt: "Ember Side Table in a home setting" },
      { src: "/oo/products/fireplace-side-table.webp", sm: "/oo/products/sm/fireplace-side-table.webp", alt: "Ember Side Table" },
      { src: "/oo/products/gallery/ember-side-table-side.webp", sm: "/oo/products/gallery/sm/ember-side-table-side.webp", alt: "Ember Side Table, side angle" },
      { src: "/oo/products/gallery/ember-side-table-closeup.webp", sm: "/oo/products/gallery/sm/ember-side-table-closeup.webp", alt: "Ember Side Table, close-up of surface texture and detail" },
    ],
  },
  {
    ...EARLIER,
    sortOrder: 130,
    slug: "elephant-lamp",
    name: "Elephant Lamp",
    space: "Home",
    description: "A little lighthearted. Literally.",
    images: [
      { src: "/oo/scenes/elephant-lamp.webp", sm: "/oo/scenes/sm/elephant-lamp.webp", alt: "Elephant Lamp in a home setting" },
      { src: "/oo/products/elephant-lamp.webp", sm: "/oo/products/sm/elephant-lamp.webp", alt: "Elephant Lamp" },
      { src: "/oo/products/gallery/elephant-lamp-side.webp", sm: "/oo/products/gallery/sm/elephant-lamp-side.webp", alt: "Elephant Lamp, side angle" },
      { src: "/oo/products/gallery/elephant-lamp-closeup.webp", sm: "/oo/products/gallery/sm/elephant-lamp-closeup.webp", alt: "Elephant Lamp, close-up of surface texture and detail" },
    ],
  },
  {
    ...EARLIER,
    sortOrder: 140,
    slug: "butler-bear-side-table",
    name: "Butler Bear Side Table",
    space: "Home",
    description: "A dabbing bear in a cap, serving from a brass tray.",
    images: [
      { src: "/oo/scenes/butler-bear-side-table.webp", sm: "/oo/scenes/sm/butler-bear-side-table.webp", alt: "Butler Bear Side Table in a home setting" },
      { src: "/oo/products/dab-bear-side-table.webp", sm: "/oo/products/sm/dab-bear-side-table.webp", alt: "Butler Bear Side Table" },
      { src: "/oo/products/gallery/butler-bear-side-table-side.webp", sm: "/oo/products/gallery/sm/butler-bear-side-table-side.webp", alt: "Butler Bear Side Table, side angle" },
      { src: "/oo/products/gallery/butler-bear-side-table-closeup.webp", sm: "/oo/products/gallery/sm/butler-bear-side-table-closeup.webp", alt: "Butler Bear Side Table, close-up of surface texture and detail" },
    ],
  },
  {
    ...EARLIER,
    sortOrder: 150,
    slug: "panda-side-table",
    name: "Panda Side Table",
    space: "Home",
    description: "A panda. A table. Apparently, both were necessary.",
    images: [
      { src: "/oo/scenes/panda-side-table.webp", sm: "/oo/scenes/sm/panda-side-table.webp", alt: "Panda Side Table in a home setting" },
      { src: "/oo/products/panda-side-table.webp", sm: "/oo/products/sm/panda-side-table.webp", alt: "Panda Side Table" },
      { src: "/oo/products/gallery/panda-side-table-side.webp", sm: "/oo/products/gallery/sm/panda-side-table-side.webp", alt: "Panda Side Table, side angle" },
      { src: "/oo/products/gallery/panda-side-table-closeup.webp", sm: "/oo/products/gallery/sm/panda-side-table-closeup.webp", alt: "Panda Side Table, close-up of surface texture and detail" },
    ],
  },
];

/** The pieces in one store's catalogue. */
export const storeCatalogue = (products: Product[], store: string) => products.filter((p) => p.stores.includes(store as StoreCode));

export const getProduct = (slug: string) => PRODUCTS.find((p) => p.slug === slug);

export const productUrl = (slug: string) => `${CONTACT.site}/pieces/${slug}`;

/** Second image, revealed by the card hover wipe (the first is the white-background hero). */
export const studioImage = (p: Product) => p.images[1] ?? p.images[0];

export const spaceSlug = (s: Space) => s.toLowerCase();
export const spaceLabel = (s: Space) => (s === "Both" ? "For home & office" : `For ${s.toLowerCase()}`);
/** Short label for cards, like OUTFIT's APPAREL. */
export const spaceTag = (s: Space) => (s === "Both" ? "Home · Office" : s);
export const fitsSpace = (p: Product, s: Space) => p.space === s || p.space === "Both";

export function availabilityLabel(p: Product): string {
  if (p.availability === "sold_out") return "Out of stock";
  if (p.availability === "in_stock") return p.stockQty ? `In stock (${p.stockQty})` : "In stock";
  return "Made to order";
}
