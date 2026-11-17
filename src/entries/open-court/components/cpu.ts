import type { Side } from "./tennis";
import {
  HALF_LENGTH,
  insideSingles,
  ownHalf,
  stepBall,
  type Ball,
} from "./physics";

export interface Plan {
  ball: Ball;
  x: number;
  y: number;
  chase: boolean;
  aimX: number;
  aimY: number;
  quality: number;
}

export const CPU_SPEED = 6.4;
export const CPU_REACTION = 0.18;

export function planFor(ball: Ball, side: Side): Plan {
  const ghost = { ...ball };
  const half = ownHalf(side);
  let bounced = false;
  let landedIn = true;
  let spot = { x: ghost.x, y: half * (HALF_LENGTH + 0.8) };
  for (let t = 0; t < 3; t += 1 / 60) {
    const event = stepBall(ghost, 1 / 60);
    if (event === "net") {
      landedIn = false;
      break;
    }
    if (event === "bounce" && !bounced) {
      bounced = true;
      landedIn = insideSingles(ghost.x, ghost.y);
    }
    const deep = ghost.y * half > HALF_LENGTH + 0.9;
    if (bounced && ((ghost.vz < 0 && ghost.z < 1.3) || deep)) {
      spot = { x: ghost.x, y: ghost.y };
      break;
    }
  }
  const letGo = !landedIn && Math.random() < 0.85;
  const pick = () => [-1, 0, 0, 1][Math.floor(Math.random() * 4)];
  return {
    ball,
    x: spot.x,
    y: spot.y,
    chase: !letGo,
    aimX: pick(),
    aimY: [0, 0, 1, -1][Math.floor(Math.random() * 4)],
    quality: 0.45 + Math.random() * 0.55,
  };
}
