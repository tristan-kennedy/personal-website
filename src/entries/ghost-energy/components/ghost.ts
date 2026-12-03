import { packed } from "../../../lib/dither/effect";
import {
  emptyGrid,
  fitGrid,
  sizeCanvas,
  type Grid,
} from "../../../lib/dither/fit";
import { threshold } from "../../../lib/dither/index";
import { fromHex, type Rgb } from "../../../lib/dither/palette";
import {
  GHOST_BODY,
  GHOST_EYES,
  GHOST_HEIGHT,
  GHOST_WIDTH,
} from "./ghost-logo";

export interface GhostLook {
  colour: string;
  eye: string;
  // where the eyes look, -1 to 1 on each axis
  look: [number, number];
}

export interface GhostPlacement {
  // 0 = left, 0.5 = centre, 1 = right (and the same for top to bottom)
  x: number;
  y: number;
  // share of the frame the ghost may fill
  scale: number;
  mirror: boolean;
}

const shade = ([r, g, b]: Rgb, amount: number): Rgb => [
  Math.round(r * amount),
  Math.round(g * amount),
  Math.round(b * amount),
];
const lift = ([r, g, b]: Rgb, amount: number): Rgb => [
  Math.round(r + (255 - r) * amount),
  Math.round(g + (255 - g) * amount),
  Math.round(b + (255 - b) * amount),
];

const body = typeof Path2D === "undefined" ? undefined : new Path2D(GHOST_BODY);
const eyes = typeof Path2D === "undefined" ? undefined : new Path2D(GHOST_EYES);

// A canvas holding Ghost's mascot, dithered on the site's threshold and --dot,
// lit from the shared upper-left sun.
export function mountGhost(
  canvas: HTMLCanvasElement,
  frame: HTMLElement,
  start: Partial<GhostLook> = {},
  placement: Partial<GhostPlacement> = {},
) {
  const place: GhostPlacement = {
    x: 0.5,
    y: 1,
    scale: 1,
    mirror: false,
    ...placement,
  };
  let look: GhostLook = {
    colour: "#f2f0e9",
    eye: "#1b1a17",
    look: [0, 0],
    ...start,
  };
  let grid: Grid = emptyGrid();
  let image: ImageData | undefined;
  let pixels: Uint32Array | undefined;
  let mask: Uint8ClampedArray | undefined;
  let depth: Uint8ClampedArray | undefined;
  let box = { left: 0, top: 0, size: 1 };
  const context = canvas.getContext("2d")!;
  const scratch = document.createElement("canvas");
  const draw = scratch.getContext("2d", { willReadFrequently: true })!;

  const transform = (target: CanvasRenderingContext2D, dx = 0, dy = 0) => {
    const { left, top, size } = box;
    target.setTransform(1, 0, 0, 1, 0, 0);
    target.translate(left + dx, top + dy);
    if (place.mirror) {
      target.translate(GHOST_WIDTH * size, 0);
      target.scale(-size, size);
    } else target.scale(size, size);
  };

  const layer = (path: Path2D, blur = 0, dx = 0, dy = 0) => {
    draw.setTransform(1, 0, 0, 1, 0, 0);
    draw.clearRect(0, 0, grid.cols, grid.rows);
    draw.filter = blur ? `blur(${blur}px)` : "none";
    transform(draw, dx, dy);
    draw.fillStyle = "#000";
    draw.fill(path);
    return draw.getImageData(0, 0, grid.cols, grid.rows).data;
  };

  const measure = () => {
    if (!body) return;
    const fit = Math.min(
      (grid.cols * place.scale) / GHOST_WIDTH,
      (grid.rows * place.scale) / GHOST_HEIGHT,
    );
    const width = GHOST_WIDTH * fit;
    const height = GHOST_HEIGHT * fit;
    box = {
      left: Math.round((grid.cols - width) * place.x),
      top: Math.round((grid.rows - height) * place.y),
      size: fit,
    };
    scratch.width = grid.cols;
    scratch.height = grid.rows;
    mask = layer(body).slice();
    depth = layer(body, Math.max(2, width * 0.06)).slice();
  };

  const paint = () => {
    if (!image || !pixels || !mask || !depth || !eyes) return;
    const rgb = fromHex(look.colour);
    const lit = packed(rgb);
    const dark = packed(shade(rgb, 0.62));
    const glint = packed(lift(rgb, 0.45));
    const eyeInk = packed(fromHex(look.eye));
    const { size, left, top } = box;
    const eyeMask = layer(
      eyes,
      0,
      look.look[0] * size * 7 * (place.mirror ? -1 : 1),
      look.look[1] * size * 5,
    );
    const width = GHOST_WIDTH * size;
    const height = GHOST_HEIGHT * size;
    const { cols, rows } = grid;
    pixels.fill(0);
    for (let y = 0; y < rows; y++) {
      const v = (y - top) / height;
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const a = mask[i * 4 + 3];
        if (a < 128) continue;
        const inner = depth[i * 4 + 3] / 255;
        const u = (x - left) / width;
        if (eyeMask[i * 4 + 3] > 128) {
          pixels[i] = eyeInk;
          continue;
        }
        const nx = (place.mirror ? 1 - u : u) - 0.5;
        const ny = v - 0.5;
        const light = 0.42 + inner * 0.62 - nx * 0.5 - ny * 0.35;
        const dither = threshold(x, y);
        let ink = dither < light ? lit : dark;
        if (light > 1.12 && dither < (light - 1.12) * 3) ink = glint;
        pixels[i] = ink;
      }
    }
    context.putImageData(image, 0, 0);
  };

  const resize = () => {
    const next = fitGrid(frame, grid, { minCols: 8 });
    if (!next) return;
    grid = next;
    sizeCanvas(canvas, grid);
    image = context.createImageData(grid.cols, grid.rows);
    pixels = new Uint32Array(image.data.buffer);
    measure();
    paint();
    canvas.dataset.painted = "";
  };
  new ResizeObserver(resize).observe(frame);
  resize();

  let queued = false;
  return {
    set(next: Partial<GhostLook>) {
      look = { ...look, ...next };
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        paint();
      });
    },
  };
}

export type Ghost = ReturnType<typeof mountGhost>;

// Upgrade a GhostFigure's SVG to the dithered canvas.
export function mountFigure(
  root: ParentNode,
  name: string,
  start: Partial<GhostLook> = {},
) {
  const frame = root.querySelector<HTMLElement>(`[data-ghost="${name}"]`)!;
  const canvas = frame.querySelector("canvas")!;
  return mountGhost(
    canvas,
    frame,
    { colour: frame.dataset.colour, eye: frame.dataset.eye, ...start },
    JSON.parse(frame.dataset.place!),
  );
}

// Eyes that follow the pointer, relative to the frame's centre.
export function followPointer(ghost: Ghost, frame: HTMLElement) {
  addEventListener(
    "pointermove",
    (event) => {
      const box = frame.getBoundingClientRect();
      const dx = (event.clientX - (box.left + box.width / 2)) / (box.width / 2);
      const dy =
        (event.clientY - (box.top + box.height / 2)) / (box.height / 2);
      ghost.set({
        look: [Math.max(-1, Math.min(1, dx)), Math.max(-1, Math.min(1, dy))],
      });
    },
    { passive: true },
  );
}
