import { getImage } from "astro:assets";
import type { ImageMetadata } from "astro";
import {
  flavors,
  ranked,
  reviews,
  tierColours,
  type Flavor,
  type Status,
  type Tier,
} from "./flavors";

const photos = import.meta.glob<ImageMetadata>("../assets/*.webp", {
  eager: true,
  import: "default",
});

export const photoOf = (id: string) => {
  const photo = photos[`../assets/${id}.webp`];
  if (!photo) throw new Error(`No can photo for ${id}`);
  return photo;
};

// Every can photo is cut to the same height, so a width share keeps every can
// standing at the same size whatever its proportions.
export const CAN_ASPECT = 1208 / 480;
export const widthShare = (id: string) => {
  const photo = photoOf(id);
  return (photo.width / photo.height) * CAN_ASPECT;
};

export interface Can {
  id: string;
  name: string;
  colour: string;
  ink: "charcoal" | "paper";
  status?: Status;
  with?: string;
  tier?: Tier;
  // place within its tier, from 1
  place?: number;
  // place across the whole list, from 1
  rank?: number;
  review?: string;
  small: string;
  large: string;
}

const luminance = (hex: string) => {
  const channel = (offset: number) => {
    const c = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
};

const CHARCOAL = luminance("#292824");
const PAPER = luminance("#f2f0e9");

// whichever of charcoal or paper reads better on the colour
export const inkOn = (hex: string): "charcoal" | "paper" => {
  const l = luminance(hex);
  return (l + 0.05) / (CHARCOAL + 0.05) >= (PAPER + 0.05) / (l + 0.05)
    ? "charcoal"
    : "paper";
};

const placing = new Map<string, { tier: Tier; place: number; rank: number }>();
let rank = 0;
for (const row of ranked)
  row.flavors.forEach((flavor, index) =>
    placing.set(flavor.id, { tier: row.tier, place: index + 1, rank: ++rank }),
  );

async function describe(flavor: Flavor): Promise<Can> {
  const photo = photoOf(flavor.id);
  const [small, large] = await Promise.all([
    getImage({ src: photo, width: 160, format: "webp" }),
    getImage({ src: photo, width: 480, format: "webp" }),
  ]);
  return {
    id: flavor.id,
    name: flavor.name,
    colour: flavor.colour,
    ink: inkOn(flavor.colour),
    status: flavor.status,
    with: flavor.with,
    review: reviews[flavor.id],
    ...placing.get(flavor.id),
    small: small.src,
    large: large.src,
  };
}

export const allCans = () => Promise.all(flavors.map(describe));

export const tierInk = Object.fromEntries(
  Object.entries(tierColours).map(([tier, colour]) => [tier, inkOn(colour)]),
) as Record<Tier, "charcoal" | "paper">;
