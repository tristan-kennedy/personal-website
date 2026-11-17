import type { BallKind, BallVector } from "./room";
import type { Side } from "./tennis";

export const HALF_LENGTH = 10.8;
export const HALF_WIDTH = 4.115;
export const DOUBLES_HALF_WIDTH = 5.485;
export const SERVICE_LINE = 5.8;
export const NET_HEIGHT = 0.95;
export const GRAVITY = 12.5;
export const RUN_OFF = { x: 7.2, y: 13.8 };

export interface Ball {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  kind: BallKind;
  by: Side;
  bounces: number;
  crossed: boolean;
  touched: boolean;
  clipped: boolean;
  age: number;
}

export const ownHalf = (side: Side) => (side === 0 ? 1 : -1);

export const makeBall = (kind: BallKind, by: Side, b: BallVector): Ball => ({
  x: b[0],
  y: b[1],
  z: b[2],
  vx: b[3],
  vy: b[4],
  vz: b[5],
  kind,
  by,
  bounces: 0,
  crossed: false,
  touched: false,
  clipped: false,
  age: 0,
});

export const vector = (ball: Ball): BallVector => [
  ball.x,
  ball.y,
  ball.z,
  ball.vx,
  ball.vy,
  ball.vz,
];

export type BallEvent = "net" | "clip" | "bounce" | "fence" | null;

const NET_CLIP = 0.1;

export function stepBall(ball: Ball, dt: number): BallEvent {
  const fromY = ball.y;
  ball.age += dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.vz -= GRAVITY * dt;
  ball.z += ball.vz * dt;

  if (Math.sign(fromY) !== Math.sign(ball.y) && fromY !== 0) {
    if (ball.z < NET_HEIGHT && Math.abs(ball.x) < DOUBLES_HALF_WIDTH + 0.9) {
      ball.y = Math.sign(fromY) * 0.06;
      ball.vy *= -0.12;
      ball.vx *= 0.3;
      ball.vz = Math.min(ball.vz, 0) * 0.3;
      return "net";
    }
    ball.crossed = true;
    if (
      ball.z < NET_HEIGHT + NET_CLIP &&
      Math.abs(ball.x) < DOUBLES_HALF_WIDTH
    ) {
      ball.clipped = true;
      ball.vy *= 0.55;
      ball.vx *= 0.7;
      ball.vz = Math.abs(ball.vz) * 0.25 + 0.6;
      return "clip";
    }
  }

  const end = Math.sign(ball.y);
  if (Math.abs(ball.y) >= RUN_OFF.y && Math.sign(ball.vy) === end) {
    ball.y = end * RUN_OFF.y;
    ball.vy *= -0.1;
    ball.vx *= 0.3;
    ball.vz = Math.min(ball.vz, 0) * 0.3;
    return "fence";
  }
  const wall = Math.sign(ball.x);
  if (Math.abs(ball.x) >= RUN_OFF.x && Math.sign(ball.vx) === wall) {
    ball.x = wall * RUN_OFF.x;
    ball.vx *= -0.1;
    ball.vy *= 0.3;
    ball.vz = Math.min(ball.vz, 0) * 0.3;
    return "fence";
  }

  if (ball.z <= 0 && ball.vz < 0) {
    ball.z = 0;
    if (ball.vz > -0.8) {
      ball.vz = 0;
      ball.vx *= 0.96;
      ball.vy *= 0.96;
      return null;
    }
    ball.vz *= -0.7;
    ball.vx *= 0.86;
    ball.vy *= 0.86;
    return "bounce";
  }
  return null;
}

export function launch(
  from: { x: number; y: number; z: number },
  target: { x: number; y: number },
  flight: number,
): BallVector {
  const vx = (target.x - from.x) / flight;
  const vy = (target.y - from.y) / flight;
  const vz = (0.5 * GRAVITY * flight * flight - from.z) / flight;
  return [from.x, from.y, from.z, vx, vy, vz];
}

export const outCall = (x: number) =>
  Math.abs(x) > HALF_WIDTH + 0.06 ? "Wide" : "Long";

export const insideSingles = (x: number, y: number) =>
  Math.abs(x) <= HALF_WIDTH + 0.06 && Math.abs(y) <= HALF_LENGTH + 0.06;

export function insideServiceBox(
  x: number,
  y: number,
  server: Side,
  deuce: boolean,
) {
  const far = -ownHalf(server);
  if (Math.sign(y) !== far || Math.abs(y) > SERVICE_LINE + 0.06) return false;
  const boxSign = -ownHalf(server) * (deuce ? 1 : -1);
  return x * boxSign >= -0.06 && Math.abs(x) <= HALF_WIDTH + 0.06;
}

export function serveSpot(server: Side, deuce: boolean) {
  const half = ownHalf(server);
  return { x: half * (deuce ? 1 : -1) * 0.9, y: half * (HALF_LENGTH + 0.45) };
}

export function receiveSpot(receiver: Side, deuce: boolean) {
  const half = ownHalf(receiver);
  return { x: half * (deuce ? 1 : -1) * 2.4, y: half * (HALF_LENGTH + 0.6) };
}
