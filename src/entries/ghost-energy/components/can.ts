import { SUN, threshold } from "../../../lib/dither/index";
import { fromHex, MUTED, PAPER, type Rgb } from "../../../lib/dither/palette";
import { packed } from "../../../lib/dither/effect";

const LIGHT = (() => {
  const v = [SUN[0], SUN[1], -SUN[2]];
  const length = Math.hypot(...v);
  return v.map((c) => c / length);
})();
const METAL = MUTED;
const METAL_DARK: Rgb = [0x67, 0x64, 0x5b];
const SHINE = packed(PAPER);

const shade = ([r, g, b]: Rgb, amount: number): Rgb => [
  Math.round(r * amount),
  Math.round(g * amount),
  Math.round(b * amount),
];

export interface Can {
  colour: string;
  stripes?: string[];
}

export function canInks({ colour, stripes }: Can) {
  return (stripes ?? [colour]).map((hex) => {
    const rgb = fromHex(hex);
    return { lit: packed(rgb), dark: packed(shade(rgb, 0.42)) };
  });
}

const metal = { lit: packed(METAL), dark: packed(METAL_DARK) };

export function drawCan(
  plot: (x: number, y: number, ink: number) => void,
  inks: ReturnType<typeof canInks>,
  left: number,
  top: number,
  width: number,
  height: number,
) {
  const lid = Math.max(2, Math.round(width * 0.1));
  const neck = Math.max(1, Math.round(width * 0.08));
  const foot = Math.max(2, Math.round(width * 0.07));
  for (let row = 0; row < height; row++) {
    const fromTop = row;
    const fromBottom = height - 1 - row;
    const inset =
      fromTop < lid
        ? neck + (fromTop === 0 ? 1 : 0)
        : fromTop < lid + neck
          ? lid + neck - fromTop
          : fromBottom < foot
            ? Math.min(neck, foot - fromBottom)
            : 0;
    const isMetal = fromTop < lid || fromBottom < foot;
    const band = isMetal
      ? metal
      : inks[
          Math.max(
            0,
            Math.min(
              inks.length - 1,
              Math.floor(
                ((row - lid) / Math.max(1, height - lid - foot)) * inks.length,
              ),
            ),
          )
        ];
    for (let col = inset; col < width - inset; col++) {
      const u = ((col + 0.5) / width) * 2 - 1;
      const z = Math.sqrt(Math.max(0, 1 - u * u));
      const light = Math.max(0, u * LIGHT[0] + z * LIGHT[2] + 0.18);
      const x = left + col;
      const y = top + row;
      const dither = threshold(x, y);
      let ink = dither < light * 1.05 ? band.lit : band.dark;
      if (!isMetal && light > 0.98 && dither < (light - 0.98) * 8) ink = SHINE;
      plot(x, y, ink);
    }
  }
}
