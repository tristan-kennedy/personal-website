export type Tier = "S" | "A" | "B" | "C" | "D" | "F";
export type Status = "retired" | "limited" | "event";

export interface Flavor {
  id: string;
  name: string;
  with?: string;
  colour: string;
  stripes?: string[];
  status?: Status;
  note?: string;
}

export const tiers: Record<Tier, string[]> = {
  S: ["strawbango", "sour-patch-kids-blue-raspberry"],
  A: [
    "cherry-limeade",
    "raspberry-cream",
    "blue-raspberry",
    "sour-strips-rainbow",
  ],
  B: [
    "orange-cream",
    "og",
    "peaches",
    "sour-patch-kids-redberry",
    "sour-pink-lemonade",
  ],
  C: ["warheads-sour-green-apple", "merica-pop"],
  D: ["welchs-grape"],
  F: ["aw-root-beer", "7up-lime"],
};

export const reviews: Record<string, string> = {
  strawbango:
    "Number one, best flavor. Super delicious, tastes like strawberry and mango. The perfect amount of sweet and sour combined.",
  "sour-patch-kids-blue-raspberry": "Not as good as Strawbango, but delicious.",
  "cherry-limeade":
    "Probably the top of A. I like the little bit of sour, but it’s got a little bit of sweet too. It’s really good.",
  "raspberry-cream":
    "Delicious. My biggest complaint is that it has a bit of a medicine taste, which I don’t mind.",
  "blue-raspberry": "I like how sour it is, I like how sweet it is.",
  "sour-strips-rainbow":
    "Starts to hurt my mouth after a while, but still delicious.",
  "orange-cream": "Too smooth for me. Too easy going down.",
  og: "It’s the original. Inoffensive, and a little bit sour, which I like.",
  peaches: "Just sweet, but it tastes like peaches. It’s authentic.",
  "sour-patch-kids-redberry":
    "Just isn’t as good as the other Sour Patch Kids.",
  "sour-pink-lemonade": "Too sour, in a bad way. Lowest B, almost C for me.",
  "warheads-sour-green-apple":
    "Tastes like a green apple Jolly Rancher, which is alright but not my favorite. Not that sour, which is good.",
  "merica-pop": "It just doesn’t do anything for me. Sweet and kind of boring.",
  "welchs-grape":
    "Tastes exactly like Welch’s grape juice, but I don’t like Welch’s grape juice.",
  "aw-root-beer":
    "Tastes just like A&W, but with a little bit of weirdness to it. I don’t want an energy drink that tastes like root beer.",
  "7up-lime":
    "The worst one I’ve tried. Tastes like 7UP, and 7UP is kind of gross. It also feels like it’s missing something.",
};

export const tierColours: Record<Tier, string> = {
  S: "#ff6b6b",
  A: "#ffa94d",
  B: "#ffd43b",
  C: "#8ce99a",
  D: "#74c0fc",
  F: "#b197fc",
};

export const flavors: Flavor[] = [
  { id: "og", name: "OG", colour: "#e9e6dc" },
  {
    id: "citrus",
    name: "Citrus",
    colour: "#f5e04a",
  },
  {
    id: "tropical-mango",
    name: "Tropical Mango",
    colour: "#ff9f1c",
  },
  {
    id: "cherry-limeade",
    name: "Cherry Limeade",
    colour: "#e0284f",
  },
  {
    id: "orange-cream",
    name: "Orange Cream",
    colour: "#ff8a3d",
  },
  {
    id: "raspberry-cream",
    name: "Raspberry Cream",
    colour: "#e8467c",
    status: "limited",
  },
  {
    id: "blue-raspberry",
    name: "Blue Raspberry",
    colour: "#2f6bff",
    note: "2026",
  },
  {
    id: "merica-pop",
    name: "’Merica Pop",
    colour: "#c8323c",
    stripes: ["#c8323c", "#2f4fc9"],
  },
  {
    id: "peaches",
    name: "Peaches",
    colour: "#ffb38a",
  },
  {
    id: "strawbango",
    name: "Strawbango",
    colour: "#ff5e6c",
  },
  {
    id: "iced-tea-lemonade",
    name: "Iced Tea Lemonade",
    colour: "#c98a3a",
    status: "limited",
  },
  {
    id: "sour-pink-lemonade",
    name: "Sour Pink Lemonade",
    colour: "#ff8fc2",
  },
  {
    id: "electric-limeade",
    name: "Electric Limeade",
    colour: "#7cf03c",
    status: "event",
    note: "EDC",
  },
  {
    id: "wide-awake-watermelon",
    name: "Wide Awake Watermelon",
    colour: "#2fa35a",
    status: "event",
    note: "EDC 2023",
  },
  {
    id: "beyond-berry",
    name: "Beyond Berry",
    colour: "#8a3df0",
    status: "event",
    note: "Beyond Wonderland 2024",
  },
  {
    id: "warheads-sour-watermelon",
    name: "Warheads Sour Watermelon",
    with: "Warheads",
    colour: "#ff3f6c",
  },
  {
    id: "warheads-sour-green-apple",
    name: "Warheads Sour Green Apple",
    with: "Warheads",
    colour: "#9be22d",
  },
  {
    id: "sour-patch-kids-redberry",
    name: "Sour Patch Kids Redberry",
    with: "Sour Patch Kids",
    colour: "#e8232f",
    status: "retired",
    note: "2025",
  },
  {
    id: "sour-patch-kids-blue-raspberry",
    name: "Sour Patch Kids Blue Raspberry",
    with: "Sour Patch Kids",
    colour: "#1f8fff",
    status: "retired",
    note: "2025",
  },
  {
    id: "swedish-fish",
    name: "Swedish Fish",
    with: "Swedish Fish",
    colour: "#d81e2c",
    status: "retired",
    note: "2025",
  },
  {
    id: "bubblicious-strawberry-splash",
    name: "Bubblicious Strawberry Splash",
    with: "Bubblicious",
    colour: "#ff4f8b",
    status: "limited",
  },
  {
    id: "bubblicious-cotton-candy",
    name: "Bubblicious Cotton Candy",
    with: "Bubblicious",
    colour: "#9ad7ff",
    status: "limited",
  },
  {
    id: "bubblicious-original",
    name: "Bubblicious Original",
    with: "Bubblicious",
    colour: "#ff6fb5",
    status: "limited",
    note: "summer 2026",
  },
  {
    id: "sour-strips-rainbow",
    name: "Sour Strips Rainbow",
    with: "Sour Strips",
    colour: "#ffd23f",
    stripes: ["#ff5e6c", "#ffa94d", "#ffd23f", "#8ce99a", "#74c0fc", "#b197fc"],
    status: "limited",
  },
  {
    id: "sour-strips-appleberry",
    name: "Sour Strips Appleberry",
    with: "Sour Strips",
    colour: "#7ed957",
    status: "limited",
    note: "2026",
  },
  {
    id: "welchs-grape",
    name: "Welch’s Grape",
    with: "Welch’s",
    colour: "#6b2fa0",
  },
  {
    id: "welchs-cran-grape",
    name: "Welch’s Cran-Grape",
    with: "Welch’s",
    colour: "#8c1f4a",
    status: "limited",
    note: "2026",
  },
  {
    id: "faze-pop",
    name: "FaZe Pop",
    with: "FaZe Clan",
    colour: "#f05bb5",
  },
  {
    id: "faze-up",
    name: "FaZe Up",
    with: "FaZe Clan",
    colour: "#ff3b30",
  },
  {
    id: "7up-lime",
    name: "7UP Lime",
    with: "7UP",
    colour: "#2bb24c",
    status: "limited",
    note: "2026",
  },
  {
    id: "aw-root-beer",
    name: "A&W Root Beer",
    with: "A&W",
    colour: "#8a4b25",
    note: "September 2026",
  },
  {
    id: "og-colada",
    name: "OG Colada",
    colour: "#f2e6c9",
    note: "half can",
  },
  {
    id: "strawberry-watermelon",
    name: "Strawberry Watermelon",
    colour: "#ff5a76",
    note: "half can",
  },
];

const byId = new Map(flavors.map((flavor) => [flavor.id, flavor]));
const placed = new Set(Object.values(tiers).flat());

export const ranked = (Object.keys(tiers) as Tier[]).map((tier) => ({
  tier,
  flavors: tiers[tier].map((id) => byId.get(id)!),
}));
export const unranked = flavors.filter((flavor) => !placed.has(flavor.id));
