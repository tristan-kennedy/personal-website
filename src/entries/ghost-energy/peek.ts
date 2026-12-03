import { packed, plotter, type Effect } from "../../lib/dither/effect";
import { threshold } from "../../lib/dither/index";
import { PAPER } from "../../lib/dither/palette";
import { hash } from "../../lib/hash";
import { canInks, drawCan } from "./components/can";
import { flavors } from "./components/flavors";

const FIZZ = packed(PAPER);
const MAX_SCALE = 60;
const POUR = 1.8;
const BUBBLES = 24;

export default {
  reach: { top: 1.1, right: 0.45, bottom: 0.4, left: 0.45 },
  paint(stage) {
    const { cols, rows, box, lines, seed } = stage;
    const scale = Math.min((box.bottom - box.top) / lines, MAX_SCALE);
    const tall = Math.round(scale * 1.25);
    const wide = Math.max(6, Math.round((tall * 9) / 19));
    const ground = Math.min(rows - 2, Math.round(box.bottom + scale * 0.2));
    const from = Math.round(box.left - scale * 0.35);
    const to = Math.round(box.right + scale * 0.35);
    const gap = Math.round(wide * 0.55);
    const count = Math.max(3, Math.floor((to - from + gap) / (wide + gap)));
    const start = Math.round((from + to - count * (wide + gap) + gap) / 2);
    const lineup = flavors
      .filter((flavor) => !flavor.status)
      .sort((a, b) => hash(`${seed}:${a.id}`) - hash(`${seed}:${b.id}`));
    const cans = Array.from({ length: count }, (_, i) => ({
      x: start + i * (wide + gap),
      inks: canInks(lineup[i % lineup.length]),
      phase: (hash(`${seed}:b${i}`) % 628) / 100,
      lean: (hash(`${seed}:h${i}`) % 5) - 2,
    }));
    const order = cans
      .map((_, i) => i)
      .sort((a, b) => hash(`${seed}:p${a}`) - hash(`${seed}:p${b}`));

    return (pixels, seconds, reveal) => {
      const plot = plotter(stage, pixels, reveal);
      const grown = Math.min(1, reveal / 0.6);
      const turn = Math.floor(seconds / POUR);
      const opened = order[turn % order.length];
      const age = (seconds % POUR) / POUR;

      cans.forEach((can, i) => {
        const bob = Math.round(
          Math.sin(seconds * 2.2 + can.phase) * scale * 0.04,
        );
        const lift =
          i === opened ? Math.round(Math.sin(age * Math.PI) * scale * 0.12) : 0;
        const height = Math.round(tall * (0.55 + 0.45 * grown) + can.lean);
        const top = ground - height + bob - lift;
        drawCan(plot, can.inks, can.x, top, wide, height);

        if (i !== opened) return;
        const mouth = can.x + wide / 2;
        for (let b = 0; b < BUBBLES; b++) {
          const offset = (hash(`${seed}:${turn}:${b}`) % 1000) / 1000;
          const life = age * 1.4 - offset * 0.5;
          if (life <= 0 || life >= 1) continue;
          const rise = life * scale * 1.3;
          const drift =
            Math.sin(life * 9 + b) * wide * 0.35 * life +
            ((b % 5) - 2) * wide * 0.12 * life;
          const x = mouth + drift;
          const y = top - 2 - rise;
          const size = Math.max(1, Math.round(scale / (b % 3 === 0 ? 14 : 24)));
          for (let dy = 0; dy < size; dy++)
            for (let dx = 0; dx < size; dx++)
              if (
                threshold(Math.round(x + dx), Math.round(y + dy)) <
                1.1 - life
              )
                plot(x + dx, y + dy, b % 4 === 0 ? can.inks[0].lit : FIZZ);
        }
      });
    };
  },
} satisfies Effect;
