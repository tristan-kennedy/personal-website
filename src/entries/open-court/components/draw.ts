import { packed } from "../../../lib/dither/effect";
import { threshold } from "../../../lib/dither/index";
import { fromHex } from "../../../lib/dither/palette";
import {
  DOUBLES_HALF_WIDTH,
  HALF_LENGTH,
  HALF_WIDTH,
  NET_HEIGHT,
  RUN_OFF,
  SERVICE_LINE,
} from "./physics";
import {
  GLYPH_H,
  GLYPH_W,
  PLAYER_H,
  PLAYER_W,
  glyphPixels,
  playerRows,
  textWidth,
} from "./sprites";

export const colour = (hex: string) => packed(fromHex(hex));
const ramp = (...hexes: string[]) => hexes.map(colour);

const SKY = ramp("#04060a", "#070a11", "#0b1019");
const TREES = ramp("#04070a", "#09110f", "#0f1c18");
const OUTSIDE = ramp("#05080a", "#0b1511", "#13241b", "#1d3527");
const APRON = ramp("#0e281d", "#174734", "#226a4b", "#2f8a60");
const COURT = ramp("#11243d", "#1c406c", "#2a5c98", "#3c78bd");
const LINE = ramp("#3d434c", "#8a929b", "#d6dce2", "#f5f7f9");
const WIRE = ramp("#15191e", "#2f353e", "#5b636e", "#8e97a2");
const PLANK = ramp("#121519", "#333941", "#666f7a", "#9ea7b2");
const POLE = ramp("#101317", "#262b32", "#4a515b");
const HAZE = ramp("#1d1c15", "#4d4a33", "#a59c6c", "#fff4c8");

export const BALL = colour("#e8f23c");
const BALL_DARK = colour("#9aa31f");
const NET_MESH = colour("#0b0d10");
const NET_TAPE = colour("#eef1f4");
const NET_POST = colour("#5b636e");
const OUTLINE = colour("#05070b");
export const WHITE = colour("#f2f0e9");
export const YELLOW = BALL;
export const MUTED = colour("#9aa2ab");

const LIGHT_HEIGHT = 7.5;
const HEIGHT_SCALE = 0.7;
export const LIGHTS = [
  [-RUN_OFF.x - 0.4, -6.4],
  [RUN_OFF.x + 0.4, -6.4],
  [-RUN_OFF.x - 0.4, 6.4],
  [RUN_OFF.x + 0.4, 6.4],
] as const;
const FENCE_HEIGHT = 3.2;
const BLEACHER = { inset: 1.1, step: 1.0, rise: 0.42, tiers: 4, reach: 8.2 };

export interface View {
  cols: number;
  rows: number;
  top: number;
  bottom: number;
  cx: number;
  k: number;
  near: number;
  far: number;
  bleachers: boolean;
}

export interface Point {
  x: number;
  y: number;
  w: number;
}

export interface Slot {
  x: number;
  y: number;
  z: number;
  standing: boolean;
}

export function makeView(cols: number, rows: number): View {
  const bottom = rows - Math.min(24, Math.max(19, Math.round(rows * 0.07)));
  const top = Math.round(rows * 0.17);
  const k = (bottom - top) / (2 * RUN_OFF.y);
  const near = Math.min(k * 1.5, (cols - 6) / (2 * RUN_OFF.x));
  const far = near * 0.68;
  const outer = RUN_OFF.x + BLEACHER.inset + BLEACHER.step * BLEACHER.tiers;
  const atBleacherEnd =
    far + (near - far) * ((BLEACHER.reach + RUN_OFF.y) / (2 * RUN_OFF.y));
  const bleachers = cols / 2 > outer * atBleacherEnd + 3;
  return { cols, rows, top, bottom, cx: cols / 2, k, near, far, bleachers };
}

export function projectView(view: View, x: number, y: number, z = 0): Point {
  const t = (y + RUN_OFF.y) / (2 * RUN_OFF.y);
  const w = view.far + (view.near - view.far) * t;
  return {
    x: view.cx + x * w,
    y: view.top + (y + RUN_OFF.y) * view.k - z * w * HEIGHT_SCALE,
    w,
  };
}

export function lightAt(x: number, y: number) {
  let light = 0;
  for (const [lx, ly] of LIGHTS)
    light += 0.42 / (1 + ((x - lx) ** 2 + (y - ly) ** 2) / 64);
  return light;
}

const tone = (shades: number[], amount: number, x: number, y: number) => {
  const level = Math.min(0.999, Math.max(0, amount)) * (shades.length - 1);
  const low = Math.floor(level);
  return shades[low + (level - low > threshold(x, y) ? 1 : 0)] ?? shades[low];
};

const noise = (x: number, y: number) => {
  let h = (x * 73856093) ^ (y * 19349663);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

const nearLine = (value: number, target: number, scale: number) =>
  Math.abs(value - target) * scale < 0.55;

function groundAt(view: View, sx: number, sy: number) {
  const y = (sy - view.top) / view.k - RUN_OFF.y;
  const t = (y + RUN_OFF.y) / (2 * RUN_OFF.y);
  const w = view.far + (view.near - view.far) * t;
  return { x: (sx - view.cx) / w, y, w };
}

function isLine(x: number, y: number, w: number, k: number) {
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  if (ay <= HALF_LENGTH + 0.05) {
    if (nearLine(ax, DOUBLES_HALF_WIDTH, w) || nearLine(ax, HALF_WIDTH, w))
      return true;
    if (ay <= SERVICE_LINE && nearLine(x, 0, w)) return true;
  }
  if (ax <= DOUBLES_HALF_WIDTH && nearLine(ay, HALF_LENGTH, k)) return true;
  if (ax <= HALF_WIDTH && nearLine(ay, SERVICE_LINE, k)) return true;
  if (ax < 0.12 && ay > HALF_LENGTH - 0.35 && ay <= HALF_LENGTH) return true;
  return false;
}

export class Canvas {
  readonly view: View;
  readonly image: ImageData;
  readonly pixels: Uint32Array;
  readonly base: Uint32Array;
  readonly lamps: Uint32Array;
  readonly slots: Slot[];

  constructor(cols: number, rows: number) {
    this.view = makeView(cols, rows);
    this.image = new ImageData(cols, rows);
    this.pixels = new Uint32Array(this.image.data.buffer);
    this.base = new Uint32Array(cols * rows);
    this.slots = [];
    this.paintScene();
    const unlit = this.pixels.slice();
    this.paintLights();
    this.lamps = this.pixels.map((pixel, i) =>
      pixel === unlit[i] ? 0 : pixel,
    );
    this.base.set(this.pixels);
  }

  clear() {
    this.pixels.set(this.base);
  }

  lights() {
    this.lamps.forEach((pixel, i) => {
      if (pixel) this.pixels[i] = pixel;
    });
  }

  set(x: number, y: number, value: number) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.view.cols || y >= this.view.rows) return;
    this.pixels[y * this.view.cols + x] = value;
  }

  shade(x: number, y: number) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.view.cols || y >= this.view.rows) return;
    const i = y * this.view.cols + x;
    this.pixels[i] = ((this.pixels[i] >>> 1) & 0x7f7f7f) | 0xff000000;
  }

  rect(x: number, y: number, w: number, h: number, value: number) {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) this.set(x + i, y + j, value);
  }

  line(x0: number, y0: number, x1: number, y1: number, value: number) {
    const steps = Math.max(
      1,
      Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))),
    );
    for (let s = 0; s <= steps; s++)
      this.set(
        x0 + ((x1 - x0) * s) / steps,
        y0 + ((y1 - y0) * s) / steps,
        value,
      );
  }

  text(text: string, x: number, y: number, value: number, scale = 1) {
    const draw = (ox: number, oy: number, fill: number) => {
      let cursor = 0;
      for (const char of text) {
        const bits = glyphPixels(char);
        if (bits)
          for (let gy = 0; gy < GLYPH_H; gy++)
            for (let gx = 0; gx < GLYPH_W; gx++)
              if (bits[gy * GLYPH_W + gx] === "1")
                this.rect(
                  x + ox + (cursor + gx) * scale,
                  y + oy + gy * scale,
                  scale,
                  scale,
                  fill,
                );
        cursor += GLYPH_W + 1;
      }
    };
    for (const [ox, oy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
      [-1, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
    ])
      draw(ox, oy, OUTLINE);
    draw(0, 0, value);
  }

  centredText(text: string, y: number, value: number, scale = 1) {
    this.text(
      text,
      Math.round(this.view.cx - textWidth(text, scale) / 2),
      y,
      value,
      scale,
    );
  }

  sprite(
    rows: string[],
    x: number,
    y: number,
    palette: Record<string, number>,
    mirror = false,
  ) {
    const width = rows[0].length;
    for (let j = 0; j < rows.length; j++)
      for (let i = 0; i < width; i++) {
        const key = rows[j][mirror ? width - 1 - i : i];
        if (key !== ".") this.set(x + i, y + j, palette[key]);
      }
  }

  shadow(x: number, y: number, radius: number) {
    for (let i = -radius; i <= radius; i++) {
      this.shade(x + i, y);
      if (Math.abs(i) < radius - 1) this.shade(x + i, y + 1);
    }
  }

  player(
    feet: Point,
    front: boolean,
    frame: number,
    palette: Record<string, number>,
    mirror: boolean,
    swing: number,
    hand: 1 | -1,
  ) {
    const left = Math.round(feet.x - PLAYER_W / 2);
    const top = Math.round(feet.y - PLAYER_H);
    this.shadow(feet.x, feet.y, 4);
    this.sprite(playerRows(front, frame), left, top, palette, mirror);
    const shoulderX = Math.round(feet.x + hand * 3);
    const shoulderY = top + 6;
    const angle = swing < 0 ? -0.6 : -2.3 + Math.min(1, swing / 0.28) * 3.6;
    const dx = Math.cos(angle) * hand;
    const dy = Math.sin(angle);
    const frameColour = palette.r;
    for (let s = 1; s <= 3; s++)
      this.set(shoulderX + dx * s, shoulderY + dy * s, palette.g);
    const headX = shoulderX + dx * 5.5;
    const headY = shoulderY + dy * 5.5;
    for (let a = 0; a < 12; a++) {
      const t = (a / 12) * Math.PI * 2;
      this.set(headX + Math.cos(t) * 1.6, headY + Math.sin(t) * 2, frameColour);
    }
  }

  ball(at: Point, ground: Point) {
    this.shade(ground.x, ground.y);
    this.shade(ground.x + 1, ground.y);
    const x = Math.round(at.x);
    const y = Math.round(at.y);
    if (at.w > 10) {
      this.rect(x, y - 1, 2, 2, BALL);
      this.set(x + 1, y, BALL_DARK);
    } else {
      this.set(x, y, BALL);
      this.set(x + 1, y, BALL_DARK);
    }
  }

  net() {
    const view = this.view;
    const reach = DOUBLES_HALF_WIDTH + 0.9;
    const left = projectView(view, -reach, 0);
    const right = projectView(view, reach, 0);
    const height = NET_HEIGHT * left.w * HEIGHT_SCALE;
    for (let x = Math.ceil(left.x); x <= right.x; x++)
      for (let j = 1; j < height; j++) {
        const y = Math.round(left.y - j);
        if (x % 3 === 0 || y % 3 === 0) this.set(x, y, NET_MESH);
      }
    const tape = Math.round(left.y - height);
    this.line(left.x, tape, right.x, tape, NET_TAPE);
    this.line(left.x, left.y, left.x, tape, NET_POST);
    this.line(right.x, right.y, right.x, tape, NET_POST);
  }

  figure(
    feet: Point,
    shirt: number,
    skin: number,
    hair: number,
    cheering: number,
    standing: boolean,
  ) {
    const lift =
      cheering > 0 ? Math.round(Math.sin(cheering * Math.PI) * 3) : 0;
    const x = Math.round(feet.x) - 2;
    const y = Math.round(feet.y) - (standing ? 8 : 6) - lift;
    this.rect(x + 1, y, 3, 1, hair);
    this.rect(x + 1, y + 1, 3, 1, skin);
    this.rect(x, y + 2, 5, 3, shirt);
    if (standing) {
      this.set(x + 1, y + 5, shirt);
      this.set(x + 3, y + 5, shirt);
      this.set(x + 1, y + 6, skin);
      this.set(x + 3, y + 6, skin);
    }
    if (cheering > 0) {
      this.set(x - 1, y, skin);
      this.set(x - 1, y + 1, shirt);
      this.set(x + 5, y, skin);
      this.set(x + 5, y + 1, shirt);
    }
  }

  private paintScene() {
    const { cols, rows, top, k } = this.view;
    const view = this.view;
    const fenceTop = projectView(view, 0, -RUN_OFF.y, FENCE_HEIGHT).y;
    const farLeft = projectView(view, -RUN_OFF.x, -RUN_OFF.y).x;
    const farRight = projectView(view, RUN_OFF.x, -RUN_OFF.y).x;

    for (let sy = 0; sy < rows; sy++)
      for (let sx = 0; sx < cols; sx++) {
        const i = sy * cols + sx;
        if (sy < top) {
          const treeLine =
            fenceTop -
            3 -
            noise(Math.floor(sx / 3), 7) * 5 -
            Math.sin(sx / 9) * 2;
          const inFence = sy >= fenceTop && sx >= farLeft && sx <= farRight;
          const wire =
            inFence && ((sx + sy) % 4 === 0 || (sx - sy + 400) % 4 === 0);
          const ground = groundAt(view, sx, top);
          const glow = lightAt(ground.x, -RUN_OFF.y - 1) * 0.8;
          if (wire) this.pixels[i] = tone(WIRE, glow + 0.2, sx, sy);
          else if (sy > treeLine)
            this.pixels[i] = tone(
              TREES,
              glow * 0.7 + (sy - treeLine) / 40,
              sx,
              sy,
            );
          else this.pixels[i] = tone(SKY, sy / top + 0.1, sx, sy);
          continue;
        }
        const { x, y, w } = groundAt(view, sx, sy);
        const light = Math.min(1, lightAt(x, y) * 1.35);
        const insideFence = Math.abs(x) <= RUN_OFF.x && y >= -RUN_OFF.y;
        if (!insideFence) {
          this.pixels[i] = tone(OUTSIDE, light * 0.85, sx, sy);
          continue;
        }
        if (isLine(x, y, w, k)) {
          this.pixels[i] = tone(LINE, light + 0.15, sx, sy);
          continue;
        }
        const worn = noise(sx, sy) > 0.965 ? 0.12 : 0;
        const onCourt =
          Math.abs(x) <= DOUBLES_HALF_WIDTH && Math.abs(y) <= HALF_LENGTH;
        this.pixels[i] = tone(onCourt ? COURT : APRON, light + worn, sx, sy);
      }

    for (let x = -RUN_OFF.x; x <= RUN_OFF.x + 0.01; x += 2.4) {
      const base = projectView(view, x, -RUN_OFF.y);
      this.line(base.x, base.y, base.x, fenceTop, tone(POLE, 0.9, 0, 0));
    }
    this.line(farLeft, fenceTop, farRight, fenceTop, tone(WIRE, 0.9, 0, 0));

    for (const side of [-1, 1]) {
      const rail: Point[] = [];
      for (let y = -RUN_OFF.y; y <= RUN_OFF.y - 2; y += 0.5)
        rail.push(projectView(view, side * RUN_OFF.x, y, FENCE_HEIGHT));
      for (let r = 1; r < rail.length; r++)
        this.line(
          rail[r - 1].x,
          rail[r - 1].y,
          rail[r].x,
          rail[r].y,
          tone(WIRE, 0.6, r, 0),
        );
      for (let y = -RUN_OFF.y; y <= RUN_OFF.y - 2; y += 3) {
        const base = projectView(view, side * RUN_OFF.x, y);
        const head = projectView(view, side * RUN_OFF.x, y, FENCE_HEIGHT);
        this.line(base.x, base.y, head.x, head.y, tone(POLE, 0.8, 0, 0));
      }
    }

    if (view.bleachers) this.paintBleachers();
    else this.standingSlots();
  }

  private paintLights() {
    const view = this.view;
    for (const [lx, ly] of LIGHTS) {
      const base = projectView(view, lx, ly);
      const head = projectView(view, lx, ly, LIGHT_HEIGHT);
      this.line(base.x, base.y, head.x, head.y, tone(POLE, 1, 0, 0));
      const radius = Math.max(6, head.w * 1.6);
      for (let j = -radius; j <= radius; j++)
        for (let i = -radius; i <= radius; i++) {
          const d = Math.hypot(i, j * 1.3) / radius;
          if (d >= 1) continue;
          const glow = (1 - d) ** 2.2;
          const sx = Math.round(head.x + i);
          const sy = Math.round(head.y + j);
          if (glow * 0.9 > threshold(sx, sy) * 0.9 + 0.08)
            this.set(sx, sy, tone(HAZE, glow * 0.85, sx, sy));
        }
      this.rect(Math.round(head.x) - 2, Math.round(head.y) - 1, 4, 2, HAZE[3]);
    }
  }

  private paintBleachers() {
    const view = this.view;
    const { inset, step, rise, tiers, reach } = BLEACHER;
    for (const side of [-1, 1]) {
      for (let tier = tiers - 1; tier >= 0; tier--) {
        const x = side * (RUN_OFF.x + inset + tier * step);
        const back = x + side * step * 0.45;
        const z = rise * (tier + 1);
        for (let y = -reach; y <= reach; y += 0.04) {
          const light = Math.min(1, lightAt(x, y) * 1.2);
          const leg = Math.abs(((y + reach) % 3) - 0.1) < 0.12;
          if (leg)
            this.toned(
              projectView(view, x, y, 0),
              projectView(view, x, y, z),
              POLE,
              light * 0.7,
            );
          this.toned(
            projectView(view, x, y, z),
            projectView(view, back, y, z),
            PLANK,
            light * 0.75,
          );
        }
        for (let y = -reach + 0.6; y <= reach - 0.5; y += 0.95)
          this.slots.push({ x: x + side * step * 0.35, y, z, standing: false });
      }
    }
    const middle = (slot: Slot) =>
      Math.abs(slot.y) + (Math.abs(slot.x) - RUN_OFF.x) * 1.5;
    this.slots.sort((a, b) => middle(a) - middle(b));
  }

  private toned(from: Point, to: Point, shades: number[], amount: number) {
    const steps = Math.max(
      1,
      Math.ceil(Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y))),
    );
    for (let s = 0; s <= steps; s++) {
      const x = Math.round(from.x + ((to.x - from.x) * s) / steps);
      const y = Math.round(from.y + ((to.y - from.y) * s) / steps);
      this.set(x, y, tone(shades, amount, x, y));
    }
  }

  private standingSlots() {
    for (const row of [0.5, 1.3])
      for (let x = -RUN_OFF.x + 0.8; x <= RUN_OFF.x - 0.8; x += 0.75)
        this.slots.push({ x, y: -RUN_OFF.y - row, z: 0, standing: true });
    this.slots.sort(
      (a, b) => (b.y - a.y) * 100 + Math.abs(a.x) - Math.abs(b.x),
    );
  }
}
