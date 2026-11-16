import { packed, type Effect } from "../../lib/dither/effect";
import { threshold } from "../../lib/dither/index";
import { hash } from "../../lib/hash";

const FACE = packed([0x6c, 0x6a, 0x62]);
const RED = packed([0xff, 0x62, 0x47]);
const RED_DARK = packed([0x8e, 0x29, 0x27]);
const BLUE = packed([0x0b, 0xad, 0xd7]);
const BLUE_DARK = packed([0x1d, 0x50, 0x7b]);
const NEUTRAL = packed([0xc9, 0xb8, 0x96]);
const NEUTRAL_DARK = packed([0x7a, 0x6c, 0x55]);
const ASSASSIN = packed([0x1a, 0x19, 0x17]);

const SIDE = 5;
const KEY = [
  ...Array(9).fill("red"),
  ...Array(8).fill("blue"),
  ...Array(7).fill("neutral"),
  "assassin",
] as const;
const COVERS = {
  red: [RED, RED_DARK],
  blue: [BLUE, BLUE_DARK],
  neutral: [NEUTRAL, NEUTRAL_DARK],
  assassin: [ASSASSIN, FACE],
};
const FLIP_EVERY = 0.45;
const HOLD = 2.5;

export default {
  reach: { top: 0.45, right: 0.2, bottom: 0.45, left: 0.2 },
  paint({ cols, rows, gate, seed }) {
    const gap = 2;
    const left = 1;
    const top = 1;
    const cardW = Math.floor((cols - 2 - gap * (SIDE - 1)) / SIDE);
    const cardH = Math.floor((rows - 2 - gap * (SIDE - 1)) / SIDE);

    const order = Array.from({ length: SIDE * SIDE }, (_, i) => i).sort(
      (a, b) => hash(`${seed}:o${a}`) - hash(`${seed}:o${b}`),
    );
    const identity = Array.from({ length: SIDE * SIDE }, (_, i) => i)
      .sort((a, b) => hash(`${seed}:k${a}`) - hash(`${seed}:k${b}`))
      .map((i) => KEY[i]);
    const flipAt = new Float32Array(SIDE * SIDE);
    order.forEach((card, turn) => (flipAt[card] = turn * FLIP_EVERY));
    const cycle = SIDE * SIDE * FLIP_EVERY + HOLD;

    return (pixels, seconds, reveal) => {
      const now = seconds % cycle;
      for (let card = 0; card < SIDE * SIDE; card++) {
        const x0 = left + (card % SIDE) * (cardW + gap);
        const y0 = top + Math.floor(card / SIDE) * (cardH + gap);
        const shown = now >= flipAt[card];
        const [fill, edge] = COVERS[identity[card]];
        for (let y = y0; y < y0 + cardH; y++)
          for (let x = x0; x < x0 + cardW; x++) {
            if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
            const i = y * cols + x;
            if (gate[i] >= reveal) continue;
            const rim =
              x === x0 ||
              y === y0 ||
              x === x0 + cardW - 1 ||
              y === y0 + cardH - 1;
            if (shown) pixels[i] = rim ? edge : fill;
            else if (rim || threshold(x, y) < 0.25) pixels[i] = FACE;
          }
      }
    };
  },
} satisfies Effect;
