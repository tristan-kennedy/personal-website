import { packed, plotter, type Effect } from "../../lib/dither/effect";
import { threshold } from "../../lib/dither/index";
import { MUTED, PAPER } from "../../lib/dither/palette";
import { noise } from "../../lib/dither/splotch";

const POLE = packed([0x4a, 0x4f, 0x57]);
const LAMP = packed([0xff, 0xf6, 0xd2]);
const GLOW = packed([0xf6, 0xe7, 0xb0]);
const MOTH = packed(PAPER);
const LEAVES = [
  packed([0x1f, 0x3a, 0x2a]),
  packed([0x2a, 0x52, 0x3a]),
  packed([0x3a, 0x6e, 0x4c]),
  packed([0x5d, 0x9a, 0x6c]),
];
const COURT = packed([0x2a, 0x5c, 0x98]);
const COURT_DARK = packed([0x1c, 0x40, 0x6c]);
const LINE = packed(PAPER);
const NET = packed(MUTED);
const MAX_SCALE = 60;

export default {
  reach: { top: 0.7, right: 0.6, bottom: 0.45, left: 0.6 },
  paint(stage) {
    const { cols, rows, box, lines, seed } = stage;
    const scale = Math.min((box.bottom - box.top) / lines, MAX_SCALE);
    const weight = Math.max(1, Math.round(scale / 30));
    const ground = Math.min(rows - 2, box.bottom + Math.round(scale * 0.12));
    const lamps = [box.left - scale * 0.3, box.right + scale * 0.3].map(
      (x) => ({
        x: Math.round(x),
        y: Math.max(2, Math.round(box.top - scale * 0.35)),
      }),
    );
    const glowRadius = scale * 1.6;
    const net = Math.round((box.left + box.right) / 2);
    const netTall = Math.round(scale * 0.22);
    const courtFrom = Math.floor(lamps[0].x - scale * 0.2);
    const courtTo = Math.ceil(lamps[1].x + scale * 0.2);
    const treeTop = (x: number) => {
      const crown = Math.abs(Math.sin(x * 0.11 + seed * 0.001));
      return (
        box.bottom -
        scale * (0.45 + crown * 0.35 + noise(x * 0.06, 0, seed) * 0.5)
      );
    };

    return (pixels, seconds, reveal) => {
      const put = plotter(stage, pixels, reveal);
      const line = (
        fromX: number,
        fromY: number,
        toX: number,
        toY: number,
        ink: number,
      ) => {
        const steps = Math.ceil(Math.hypot(toX - fromX, toY - fromY) * 2) || 1;
        for (let step = 0; step <= steps; step++)
          for (let w = 0; w < weight; w++)
            put(
              fromX + ((toX - fromX) * step) / steps + w,
              fromY + ((toY - fromY) * step) / steps,
              ink,
            );
      };

      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          if (stage.gate[i] >= reveal) continue;
          let light = 0;
          for (const [n, lamp] of lamps.entries()) {
            const flicker = 1 + Math.sin(seconds * 9 + n * 2.1) * 0.04;
            if (y < lamp.y) {
              const halo = Math.hypot(x - lamp.x, y - lamp.y) / (scale * 0.3);
              light = Math.max(light, Math.max(0, 1 - halo) * flicker);
              continue;
            }
            const below = y - lamp.y;
            const spread = Math.abs(x - lamp.x) / (2 + below * 0.9);
            const fall =
              Math.hypot(x - lamp.x, (y - lamp.y) * 0.6) / glowRadius;
            light = Math.max(
              light,
              Math.max(0, 1 - fall) * Math.max(0, 1 - spread * 0.8) * flicker,
            );
          }
          const dither = threshold(x, y);
          if (y >= ground && x >= courtFrom && x <= courtTo) {
            const edge = Math.min(x - courtFrom, courtTo - x) / scale;
            const density = 0.3 + light * 0.55 - (y - ground) / (scale * 1.6);
            if (dither < density * Math.min(1, edge * 2.5))
              pixels[i] = dither < density * 0.5 ? COURT : COURT_DARK;
          } else if (y < ground && y > treeTop(x)) {
            const sway = noise(x * 0.05 + seconds * 0.25, y * 0.08, seed + 3);
            const shade = Math.min(
              3,
              Math.floor(light * 3.2 + sway * 0.9 + dither * 0.8),
            );
            if (dither < 0.42 + light * 0.5) pixels[i] = LEAVES[shade];
          } else if (dither < light * light * 0.6) pixels[i] = GLOW;
        }

      line(courtFrom + 1, ground, courtTo - 1, ground, LINE);
      line(net, ground, net, ground - netTall, NET);
      for (let y = ground - netTall + 2; y < ground; y += 2)
        put(net + weight, y, NET);
      line(
        net - weight,
        ground - netTall,
        net + weight * 2,
        ground - netTall,
        LINE,
      );

      for (const [n, lamp] of lamps.entries()) {
        line(lamp.x, lamp.y + 1, lamp.x, ground - 1, POLE);
        const head = Math.max(2, Math.round(scale * 0.12));
        for (let y = 0; y <= weight; y++)
          line(lamp.x - head, lamp.y + y, lamp.x + head, lamp.y + y, LAMP);
        for (let m = 0; m < 3; m++) {
          const turn = seconds * (2.2 + m * 0.7) + m * 2.4 + n;
          put(
            lamp.x + Math.cos(turn) * scale * (0.14 + m * 0.05),
            lamp.y - scale * 0.04 + Math.sin(turn * 1.7) * scale * 0.09,
            MOTH,
          );
        }
      }
    };
  },
} satisfies Effect;
