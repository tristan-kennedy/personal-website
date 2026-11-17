import { readDot } from "../../../lib/dither/fit";
import { reducedMotion } from "../../../lib/motion";
import { CPU_REACTION, CPU_SPEED, planFor, type Plan } from "./cpu";
import {
  Canvas,
  LIGHTS,
  MUTED,
  WHITE,
  YELLOW,
  colour,
  projectView,
} from "./draw";
import { connect, type LinkStatus } from "./net";
import {
  HALF_LENGTH,
  RUN_OFF,
  SERVICE_LINE,
  insideServiceBox,
  insideSingles,
  outCall,
  launch,
  makeBall,
  ownHalf,
  receiveSpot,
  serveSpot,
  stepBall,
  type Ball,
  type BallEvent,
} from "./physics";
import {
  CPU,
  type BallKind,
  type BallVector,
  type RoomState,
  type ServerMessage,
} from "./room";
import { isMuted, sounds, toggleMute, wake } from "./sound";
import { textWidth } from "./sprites";
import {
  isDeuceCourt,
  other,
  pointCall,
  type Match,
  type Side,
} from "./tennis";

const STEP = 1 / 120;
const SPEED = 7.4;
const LATERAL = 1.15;
const SWING_TIME = 0.32;
const HIT_WINDOW = 0.22;
const REACH_X = 1.5;
const REACH_Y = 1.0;
const REACH_Z = 2.8;
const TOSS_SPEED = 6.8;
const TOSS_IDEAL = 2.75;
const SEND_EVERY = 1 / 15;
const BANNER_TIME = 1.8;
const RESET_DELAY = 1.1;
const CHEER_TIME = 0.9;
const MAX_ROWS = 340;
const AWAY_LIMIT = 30_000;

type Phase = "empty" | "ready" | "live" | "dead" | "over";
type Aim = { x: number; y: number };

interface Player {
  x: number;
  y: number;
  tx: number;
  ty: number;
  swing: number;
  facing: 1 | -1;
  run: number;
  moving: boolean;
  aim: Aim;
}

interface Figure {
  x: number;
  y: number;
  z: number;
  standing: boolean;
}

const KEYS: Record<string, string> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
  KeyA: "left",
  KeyD: "right",
  KeyW: "up",
  KeyS: "down",
};

const palettes = [
  {
    h: colour("#3b2a1f"),
    b: colour("#e8f23c"),
    s: colour("#d9a27a"),
    e: colour("#1a1a1a"),
    w: colour("#f2f0e9"),
    d: colour("#2b3440"),
    k: colour("#f2f0e9"),
    r: colour("#e8f23c"),
    g: colour("#3b2a1f"),
  },
  {
    h: colour("#e0c068"),
    b: colour("#f2f0e9"),
    s: colour("#c98a62"),
    e: colour("#1a1a1a"),
    w: colour("#454e5c"),
    d: colour("#e6e8ea"),
    k: colour("#f2f0e9"),
    r: colour("#f2f0e9"),
    g: colour("#1a1a1a"),
  },
];

const SHIRTS = [
  "#c4524a",
  "#4f86c6",
  "#6aa36f",
  "#d9a441",
  "#9a6fb0",
  "#e07a5f",
  "#59a5a0",
  "#c9c2b4",
].map(colour);
const SKINS = ["#f1c7a3", "#d9a27a", "#a8704a", "#6e4630"].map(colour);
const HAIR = ["#2a1d15", "#5a3a22", "#c9a35a", "#1c1c1c", "#8a8a8a"].map(
  colour,
);
const MOTH = colour("#d8d2b0");

const hashOf = (id: string) => {
  let h = 2166136261;
  for (const char of id) h = Math.imul(h ^ char.charCodeAt(0), 16777619);
  return h >>> 0;
};

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

const newPlayer = (side: Side): Player => {
  const y = ownHalf(side) * (HALF_LENGTH + 0.8);
  return {
    x: 0,
    y,
    tx: 0,
    ty: y,
    swing: -1,
    facing: 1,
    run: 0,
    moving: false,
    aim: { x: 0, y: 0 },
  };
};

export function startCourt(stage: HTMLElement) {
  const frame = stage.querySelector<HTMLElement>("[data-frame]")!;
  const element = stage.querySelector("canvas")!;
  const context = element.getContext("2d")!;
  const controlBar = stage.querySelector<HTMLElement>("[data-controls]")!;
  const playButton = stage.querySelector<HTMLButtonElement>("[data-play]")!;
  const leaveButton = stage.querySelector<HTMLButtonElement>("[data-leave]")!;
  const cheerButton = stage.querySelector<HTMLButtonElement>("[data-cheer]")!;
  const muteButton = stage.querySelector<HTMLButtonElement>("[data-mute]")!;
  const status = stage.querySelector<HTMLElement>("[data-status]")!;
  const fallback = stage.querySelector<HTMLElement>("[data-fallback]");
  const still = reducedMotion();
  const touch = matchMedia("(pointer: coarse)");

  let canvas: Canvas | null = null;
  let me: string | null = null;
  let room: RoomState = {
    seats: [null, null],
    queue: [],
    crowd: [],
    match: null,
  };
  let match: Match | null = null;
  let ball: Ball | null = null;
  let phase: Phase = "empty";
  let clock = 0;
  let readyAt = 0;
  let resetAt = 0;
  let sendTimer = 0;
  let plan: Plan | null = null;
  let banner = { text: "", until: 0 };
  let linkStatus: LinkStatus = "connecting";
  let awake = !still.matches;
  const players: [Player, Player] = [newPlayer(0), newPlayer(1)];
  const keys = new Set<string>();
  const cheers = new Map<string, number>();
  const figures = new Map<string, Figure>();

  const seatOf = (id: string | null): Side | null => {
    if (!id) return null;
    const index = room.seats.indexOf(id);
    return index === -1 ? null : (index as Side);
  };
  const mySeat = () => seatOf(me);
  const flip = () => (mySeat() === 1 ? -1 : 1);
  const isCpu = (side: Side) => room.seats[side] === CPU;
  const controls = (side: Side) =>
    !!me &&
    !!match &&
    (room.seats[side] === me ||
      (isCpu(side) && room.seats[other(side)] === me));
  const audience = () =>
    room.crowd.length + room.seats.filter((h) => h && h !== CPU).length;

  const name = (side: Side) => {
    const holder = room.seats[side];
    if (holder === me) return "YOU";
    if (holder === CPU) return "CPU";
    return mySeat() !== null ? "THEM" : side === 0 ? "P1" : "P2";
  };

  const link = connect(receive, (next) => {
    linkStatus = next;
    describe();
  });

  function receive(message: ServerMessage) {
    switch (message.t) {
      case "welcome":
        me = message.id;
        return;
      case "room":
        return applyRoom(message.room);
      case "pos": {
        if (controls(message.side)) return;
        const player = players[message.side];
        player.tx = message.x;
        player.ty = message.y;
        if (message.a > 0 && player.swing < 0) player.swing = 0;
        return;
      }
      case "ball":
        if (controls(message.by)) return;
        setBall(message.kind, message.by, message.b, false);
        for (
          let ahead = Math.min(0.15, link.latency() / 2);
          ahead > 0 && ball;
          ahead -= STEP
        )
          stepBall(ball, STEP);
        return;
      case "cheer":
        cheers.set(message.from, clock);
        sounds.cheer();
        return;
    }
  }

  function applyRoom(next: RoomState) {
    const before = room;
    const previous = match;
    room = next;
    match = next.match;
    const reseated =
      before.seats[0] !== next.seats[0] || before.seats[1] !== next.seats[1];
    const moved = !!match && (!previous || reseated || match.n !== previous.n);
    if (!match) {
      phase = "empty";
      ball = null;
      resetAt = 0;
    } else if (reseated || !previous) resetPoint();
    else if (match.n !== previous.n) {
      resetAt = clock + (ball ? RESET_DELAY : 0.2);
      phase = "dead";
    }
    if (match && moved) {
      const text = callText(match);
      if (text) showBanner(text);
      if (match.last && match.n > 0) sounds.point();
    }
    describe();
  }

  function callText(current: Match) {
    if (current.winner !== null) {
      const seat = mySeat();
      if (seat === null) return `${name(current.winner)} WINS`;
      return seat === current.winner ? "YOU WIN" : "YOU LOSE";
    }
    const why = current.last?.why?.toUpperCase();
    if (why) return why;
    if (current.n === 0) return "";
    return `${pointCall(current, current.server)}-${pointCall(current, other(current.server))}`;
  }

  function showBanner(text: string) {
    banner = { text, until: clock + BANNER_TIME };
  }

  function place(player: Player, spot: { x: number; y: number }) {
    player.x = player.tx = spot.x;
    player.y = player.ty = spot.y;
    player.swing = -1;
  }

  function resetPoint() {
    resetAt = 0;
    ball = null;
    plan = null;
    if (!match) {
      phase = "empty";
      return;
    }
    if (match.winner !== null) {
      phase = "over";
      return;
    }
    const deuce = isDeuceCourt(match);
    const server = match.server;
    place(players[server], serveSpot(server, deuce));
    place(players[other(server)], receiveSpot(other(server), deuce));
    phase = "ready";
    readyAt = clock + 0.8;
  }

  function setBall(kind: BallKind, by: Side, b: BallVector, broadcast = true) {
    ball = makeBall(kind, by, b);
    phase = "live";
    plan = null;
    if (kind !== "toss") {
      if (players[by].swing < 0) players[by].swing = 0;
      sounds.hit();
    }
    if (broadcast && audience() > 1) link.send({ t: "ball", kind, by, b });
  }

  function keyAim(): Aim {
    const across = (keys.has("right") ? 1 : 0) - (keys.has("left") ? 1 : 0);
    const depth = keys.has("up") ? 1 : keys.has("down") ? -1 : 0;
    return { x: across * flip(), y: depth };
  }

  function toss(side: Side) {
    const player = players[side];
    setBall("toss", side, [player.x + 0.2, player.y, 1.1, 0, 0, TOSS_SPEED]);
  }

  function serve(side: Side, aim: Aim, quality: number) {
    if (!ball || !match) return;
    const deuce = isDeuceCourt(match);
    const far = -ownHalf(side);
    const box = far * (deuce ? 1 : -1);
    const along = clamp(2.05 + aim.x * box * 1.5, 0.35, 3.85);
    const miss = 1 - quality;
    const target = {
      x: box * along + (Math.random() - 0.5) * miss * 3.2,
      y: far * (SERVICE_LINE - 1.1) + far * (Math.random() - 0.25) * miss * 3,
    };
    const from = { x: ball.x, y: ball.y, z: ball.z + 0.35 };
    players[side].swing = 0;
    setBall("serve", side, launch(from, target, 0.76 - quality * 0.28));
  }

  function shot(side: Side, aim: Aim, quality: number) {
    if (!ball) return;
    const player = players[side];
    const far = -ownHalf(side);
    const miss = 1 - quality;
    const across =
      aim.x !== 0
        ? aim.x * 3.4
        : clamp(-player.x * 0.3 + (Math.random() - 0.5) * 2.8, -3.1, 3.1);
    const depth = aim.y > 0 ? 9.3 : aim.y < 0 ? 4.9 : 7.8;
    const pace =
      (aim.y > 0 ? 28 : aim.y < 0 ? 17 : 24) * (0.72 + 0.28 * quality);
    const target = {
      x: across + (Math.random() - 0.5) * miss * 4.4,
      y: far * depth + far * (Math.random() - 0.45) * miss * 4.6,
    };
    const distance = Math.hypot(target.x - ball.x, target.y - ball.y);
    const flight =
      clamp(distance / pace, 0.55, 1.35) *
      (1 + (Math.random() - 0.5) * miss * 0.4);
    const from = { x: ball.x, y: ball.y, z: Math.max(0.35, ball.z) };
    setBall("shot", side, launch(from, target, flight));
  }

  function trySwing(side: Side) {
    const player = players[side];
    if (!match) return;
    if (phase === "ready" && match.server === side && !ball && clock >= readyAt)
      return toss(side);
    if (phase === "live" && ball?.kind === "toss" && ball.by === side) {
      const quality = clamp(1 - Math.abs(ball.z - TOSS_IDEAL) / 1.3, 0.05, 1);
      return serve(side, keyAim(), quality);
    }
    if (player.swing < 0 && phase === "live") player.swing = 0;
  }

  function tryHit(side: Side) {
    const player = players[side];
    const b = ball;
    if (!b || phase !== "live" || player.swing < 0 || player.swing > HIT_WINDOW)
      return;
    if (b.kind === "toss" || b.by === side) return;
    if (b.kind === "serve" && b.bounces === 0) return;
    const half = ownHalf(side);
    if (b.vy * half <= 0) return;
    const dx = b.x - player.x;
    const dy = (b.y - player.y) * half;
    if (Math.abs(dx) > REACH_X || Math.abs(dy) > REACH_Y || b.z > REACH_Z)
      return;
    let quality =
      1 -
      (Math.abs(dy) / REACH_Y) * 0.55 -
      Math.max(0, Math.abs(dx) - 1) * 0.5 -
      (b.z > 2.3 ? 0.25 : 0);
    const human = room.seats[side] === me;
    if (!human && plan) quality = Math.min(quality, plan.quality + 0.25);
    shot(side, human ? keyAim() : player.aim, clamp(quality, 0.08, 1));
  }

  function call(to: Side, why: string) {
    if (!match) return;
    phase = "dead";
    link.send({ t: "point", n: match.n, to, why });
  }

  function callLet() {
    if (!match) return;
    phase = "dead";
    link.send({ t: "let", n: match.n });
  }

  function callFault() {
    if (!match) return;
    phase = "dead";
    link.send({ t: "fault", n: match.n });
  }

  function judge(event: BallEvent) {
    const b = ball;
    if (!b || !match || phase !== "live") return;
    const owner = b.kind === "toss" ? b.by : other(b.by);
    if (!controls(owner)) return;
    if (b.kind === "toss") {
      if (b.vz < 0 && b.z < 1) {
        ball = null;
        phase = "ready";
        readyAt = clock + 0.2;
      }
      return;
    }
    if (b.age > 6) return call(b.by, "");
    if (event === "fence")
      return b.bounces
        ? call(b.by, b.kind === "serve" ? "Ace" : "")
        : b.kind === "serve"
          ? callFault()
          : call(other(b.by), outCall(b.x));
    if (event !== "bounce") return;
    const landed: Side = b.y > 0 ? 0 : 1;
    if (landed === b.by)
      return b.kind === "serve" ? callFault() : call(other(b.by), "Net");
    if (b.bounces === 0) {
      const inside =
        b.kind === "serve"
          ? insideServiceBox(b.x, b.y, b.by, isDeuceCourt(match))
          : insideSingles(b.x, b.y);
      if (b.kind === "serve" && b.clipped)
        return inside ? callLet() : callFault();
      if (!inside)
        return b.kind === "serve"
          ? callFault()
          : call(other(b.by), outCall(b.x));
      b.bounces = 1;
      return;
    }
    call(b.by, b.kind === "serve" ? "Ace" : "");
  }

  function steer(
    player: Player,
    toward: { x: number; y: number },
    speed: number,
    dt: number,
  ) {
    const dx = toward.x - player.x;
    const dy = toward.y - player.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 0.05) return;
    const travel = Math.min(distance, speed * dt);
    const sideways = (dx / distance) * travel * LATERAL;
    player.x += Math.abs(sideways) > Math.abs(dx) ? dx : sideways;
    player.y += (dy / distance) * travel;
  }

  function cpu(side: Side, dt: number) {
    const player = players[side];
    const half = ownHalf(side);
    if (!match) return;
    if (phase === "ready" && match.server === side && !ball) {
      if (clock > readyAt + 0.7) toss(side);
      return;
    }
    if (ball?.kind === "toss") {
      if (ball.by === side && ball.vz < 0.2 && phase === "live") {
        const aim = { x: [-1, 0, 1][Math.floor(Math.random() * 3)], y: 0 };
        serve(side, aim, 0.5 + Math.random() * 0.5);
      }
      return;
    }
    const incoming = !!ball && phase === "live" && ball.by !== side;
    if (incoming && ball) {
      if (plan?.ball !== ball) plan = planFor(ball, side);
      if (ball.age < CPU_REACTION) return;
      if (plan.chase) {
        steer(
          player,
          { x: plan.x - 0.6, y: plan.y + half * 0.3 },
          CPU_SPEED,
          dt,
        );
        const dx = ball.x - player.x;
        const dy = (ball.y - player.y) * half;
        const ready = ball.kind !== "serve" || ball.bounces > 0;
        if (
          player.swing < 0 &&
          ready &&
          Math.abs(dx) < 1.3 &&
          dy > -0.9 &&
          dy < 0.4
        ) {
          player.swing = 0;
          player.aim = { x: plan.aimX, y: plan.aimY };
        }
      }
      return;
    }
    if (phase === "live" || phase === "dead")
      steer(
        player,
        { x: player.x * 0.5, y: half * (HALF_LENGTH + 0.8) },
        CPU_SPEED * 0.7,
        dt,
      );
  }

  function human(side: Side, dt: number) {
    const player = players[side];
    const serving =
      !!match &&
      match.server === side &&
      (phase === "ready" || (phase === "live" && ball?.kind === "toss"));
    if (serving) return;
    const f = flip();
    const across = (keys.has("right") ? 1 : 0) - (keys.has("left") ? 1 : 0);
    const along = (keys.has("down") ? 1 : 0) - (keys.has("up") ? 1 : 0);
    if (!across && !along) return;
    const length = Math.hypot(across, along);
    const speed = SPEED * (player.swing >= 0 ? 0.5 : 1);
    player.x += ((across * f) / length) * speed * LATERAL * dt;
    player.y += ((along * f) / length) * speed * dt;
  }

  function update(dt: number) {
    clock += dt;
    if (resetAt && clock >= resetAt) resetPoint();

    for (const side of [0, 1] as Side[]) {
      const player = players[side];
      const fromX = player.x;
      const fromY = player.y;
      if (controls(side)) {
        if (isCpu(side)) cpu(side, dt);
        else human(side, dt);
        const half = ownHalf(side);
        player.x = clamp(player.x, -RUN_OFF.x + 0.3, RUN_OFF.x - 0.3);
        player.y = half * clamp(player.y * half, 0.5, RUN_OFF.y - 0.3);
        player.tx = player.x;
        player.ty = player.y;
      } else {
        const ease = Math.min(1, dt * 12);
        player.x += (player.tx - player.x) * ease;
        player.y += (player.ty - player.y) * ease;
      }
      if (player.swing >= 0) {
        player.swing += dt;
        if (player.swing > SWING_TIME) player.swing = -1;
      }
      const moved = Math.hypot(player.x - fromX, player.y - fromY) / dt;
      player.moving = moved > 0.6;
      if (player.moving) player.run += dt;
      if (Math.abs(player.x - fromX) > 0.002)
        player.facing = player.x > fromX ? 1 : -1;
    }

    for (const side of [0, 1] as Side[]) if (controls(side)) tryHit(side);

    if (ball) {
      const event = stepBall(ball, dt);
      if (event === "bounce" && ball.kind !== "toss") sounds.bounce();
      if (event === "net" || event === "clip" || event === "fence")
        sounds.net();
      judge(event);
    }

    sendTimer += dt;
    if (sendTimer >= SEND_EVERY) {
      sendTimer = 0;
      if (audience() > 1)
        for (const side of [0, 1] as Side[])
          if (controls(side)) {
            const player = players[side];
            link.send({
              t: "pos",
              side,
              x: Math.round(player.x * 100) / 100,
              y: Math.round(player.y * 100) / 100,
              a: player.swing >= 0 ? 1 : 0,
            });
          }
    }
  }

  function prompt() {
    const seat = mySeat();
    if (linkStatus === "connecting") return "FINDING THE COURT";
    if (seat === null) {
      const place = me ? room.queue.indexOf(me) : -1;
      if (place === 0) return "YOU'RE NEXT";
      if (place > 0) return `#${place + 1} IN LINE`;
      if (touch.matches) return "";
      if (!match) return "SPACE TO PLAY";
      return room.seats.includes(CPU)
        ? "SPACE TO CHALLENGE"
        : "SPACE TO PLAY NEXT";
    }
    if (!match) return "";
    const key = touch.matches ? "SWING" : "SPACE";
    if (phase === "ready" && match.server === seat && clock >= readyAt)
      return `${key} TO SERVE`;
    if (phase === "live" && ball?.kind === "toss" && ball.by === seat)
      return `${key} TO HIT`;
    return "";
  }

  function drawCrowd(target: Canvas) {
    const view = target.view;
    const present = new Set(room.crowd);
    for (const id of figures.keys()) if (!present.has(id)) figures.delete(id);
    room.crowd.forEach((id, index) => {
      const slot = target.slots[index];
      if (!slot) return;
      let figure = figures.get(id);
      if (!figure) {
        figure = {
          x: slot.x,
          y: slot.standing ? slot.y : 10,
          z: slot.z,
          standing: slot.standing,
        };
        if (still.matches) figure.y = slot.y;
        figures.set(id, figure);
      }
      const ease = still.matches ? 1 : 0.06;
      figure.x += (slot.x - figure.x) * ease;
      figure.y += (slot.y - figure.y) * ease;
      figure.z = slot.z;
      figure.standing = slot.standing;
    });
    const ordered = room.crowd
      .map((id) => ({ id, figure: figures.get(id) }))
      .filter((each): each is { id: string; figure: Figure } => !!each.figure)
      .sort((a, b) => a.figure.y - b.figure.y);
    for (const { id, figure } of ordered) {
      const hash = hashOf(id);
      const feet = projectView(view, figure.x, figure.y, figure.z);
      const since = clock - (cheers.get(id) ?? -9);
      const cheering =
        since < CHEER_TIME && !still.matches ? since / CHEER_TIME : 0;
      target.figure(
        feet,
        SHIRTS[hash % SHIRTS.length],
        SKINS[(hash >>> 4) % SKINS.length],
        HAIR[(hash >>> 8) % HAIR.length],
        cheering,
        figure.standing,
      );
      const head = Math.round(feet.y) - (figure.standing ? 8 : 6) - 6;
      if (since < CHEER_TIME * 1.4)
        target.text("!", Math.round(feet.x) - 1, head - 1, YELLOW);
      else if (id === me)
        target.text("▼", Math.round(feet.x) - 1, head, YELLOW);
      else {
        const place = room.queue.indexOf(id);
        if (place >= 0)
          target.text(String(place + 1), Math.round(feet.x) - 1, head, MUTED);
      }
    }
  }

  function drawHud(target: Canvas) {
    const view = target.view;
    const base = view.bottom + 3;
    if (match) {
      const near: Side = mySeat() === 1 ? 1 : 0;
      const rows: Side[] = [other(near), near];
      rows.forEach((side, row) => {
        const y = base + row * 7;
        if (match!.server === side && match!.winner === null)
          target.rect(3, y + 1, 2, 3, YELLOW);
        target.text(name(side), 7, y, WHITE);
        target.text(String(match!.games[side]), 27, y, YELLOW);
        target.text(pointCall(match!, side), 35, y, WHITE);
      });
    }
    const watching = `${room.crowd.length} WATCHING`;
    target.text(watching, view.cols - textWidth(watching) - 3, base, MUTED);
    if (linkStatus === "offline") {
      const offline = "OFFLINE";
      target.text(offline, view.cols - textWidth(offline) - 3, base + 7, MUTED);
    }
    const scale = view.cols > 260 ? 2 : 1;
    const message = prompt();
    if (
      message &&
      (still.matches || Math.floor(clock * 2) % 2 === 0 || phase !== "ready")
    )
      target.centredText(
        message,
        Math.max(2, Math.round(view.top * 0.18)),
        WHITE,
        1,
      );
    if (banner.text && clock < banner.until)
      target.centredText(
        banner.text,
        Math.round(view.top + (view.bottom - view.top) * 0.42),
        YELLOW,
        scale,
      );
  }

  function drawMoths(target: Canvas) {
    const view = target.view;
    LIGHTS.forEach(([lx, ly], light) => {
      const head = projectView(view, lx, ly, 7.5);
      for (let moth = 0; moth < 2; moth++) {
        const t =
          (still.matches ? 0 : clock) * (1.7 + moth * 0.6) +
          light * 2 +
          moth * 3;
        target.set(
          head.x + Math.cos(t) * 5,
          head.y + 2 + Math.sin(t * 1.3) * 3,
          MOTH,
        );
      }
    });
  }

  function render() {
    if (!canvas) return;
    const target = canvas;
    const view = target.view;
    const f = flip();
    target.clear();
    drawCrowd(target);
    target.lights();
    drawMoths(target);

    const items: { depth: number; draw: () => void }[] = [
      { depth: 0, draw: () => target.net() },
    ];
    ([0, 1] as Side[]).forEach((side) => {
      if (!room.seats[side]) return;
      const player = players[side];
      items.push({
        depth: player.y * f,
        draw: () => {
          const feet = projectView(view, player.x * f, player.y * f);
          const front = player.y * f < 0;
          const frame = player.moving
            ? 1 + (Math.floor(player.run * 9) % 2)
            : 0;
          target.player(
            feet,
            front,
            frame,
            palettes[side],
            player.facing * f < 0,
            player.swing,
            front ? -1 : 1,
          );
        },
      });
    });
    if (ball) {
      const b = ball;
      items.push({
        depth: b.y * f,
        draw: () =>
          target.ball(
            projectView(view, b.x * f, b.y * f, b.z),
            projectView(view, b.x * f, b.y * f),
          ),
      });
    }
    items.sort((a, b) => a.depth - b.depth);
    for (const item of items) item.draw();
    drawHud(target);
    context.putImageData(target.image, 0, 0);
  }

  function resize() {
    const dot = readDot(stage);
    const width = frame.clientWidth;
    const height = frame.clientHeight;
    if (!width || !height) return;
    const scale = dot * Math.max(1, Math.ceil(height / dot / MAX_ROWS));
    const cols = Math.floor(width / scale);
    const rows = Math.floor(height / scale);
    if (canvas && canvas.view.cols === cols && canvas.view.rows === rows)
      return;
    element.width = cols;
    element.height = rows;
    element.style.width = `${cols * scale}px`;
    element.style.height = `${rows * scale}px`;
    canvas = new Canvas(cols, rows);
    figures.clear();
    render();
  }

  function describe() {
    const seat = mySeat();
    const place = me ? room.queue.indexOf(me) : -1;
    const watching = room.crowd.length;
    let text: string;
    if (linkStatus === "connecting") text = "Finding the court.";
    else if (seat !== null && match) {
      const them =
        name(other(seat)) === "CPU" ? "the computer" : "another player";
      text = `You're playing ${them}. Games ${match.games[seat]} to ${match.games[other(seat)]}, points ${pointCall(match, seat)} to ${pointCall(match, other(seat))}.`;
    } else if (place >= 0)
      text =
        place === 0
          ? "You're next to play."
          : `You're number ${place + 1} in line.`;
    else if (match) text = "You're in the stands. Someone is playing.";
    else text = "The court is empty.";
    if (linkStatus === "offline")
      text += " Offline, so it's you and the computer.";
    else text += ` ${watching} watching.`;
    status.textContent = text;

    playButton.hidden = seat !== null || place >= 0;
    playButton.textContent = !match
      ? "Play"
      : room.seats.includes(CPU)
        ? "Challenge"
        : "Join the line";
    leaveButton.hidden = seat === null && place < 0;
    leaveButton.textContent = seat !== null ? "Step off" : "Leave the line";
    cheerButton.hidden = seat !== null || linkStatus === "offline";
  }

  function wakeUp() {
    if (awake) return;
    awake = true;
    last = performance.now();
  }

  function play() {
    wake();
    wakeUp();
    link.send({ t: "play" });
    element.focus({ preventScroll: true });
  }

  function cheer() {
    if (!me || mySeat() !== null) return;
    wake();
    wakeUp();
    cheers.set(me, clock);
    sounds.cheer();
    link.send({ t: "cheer" });
  }

  function press() {
    wake();
    wakeUp();
    const seat = mySeat();
    if (seat === null) {
      if (!me || room.queue.includes(me)) return;
      return play();
    }
    trySwing(seat);
  }

  const focused = () =>
    stage.contains(document.activeElement) || mySeat() !== null;

  addEventListener("keydown", (event) => {
    if (event.target instanceof HTMLButtonElement && event.code === "Space")
      return;
    if (event.target instanceof HTMLInputElement || !focused()) return;
    const key = KEYS[event.code];
    if (key) {
      keys.add(key);
      event.preventDefault();
      return;
    }
    if (event.repeat) return;
    if (event.code === "Space") {
      event.preventDefault();
      press();
    } else if (event.code === "KeyC") cheer();
    else if (event.code === "KeyM") {
      wake();
      toggleMute();
      muteButton.textContent = isMuted() ? "Sound off" : "Sound on";
    } else if (event.code === "Escape" && mySeat() !== null)
      link.send({ t: "leave" });
  });
  addEventListener("keyup", (event) => {
    const key = KEYS[event.code];
    if (key) keys.delete(key);
  });
  addEventListener("blur", () => keys.clear());

  playButton.addEventListener("click", play);
  leaveButton.addEventListener("click", () => link.send({ t: "leave" }));
  cheerButton.addEventListener("click", cheer);
  muteButton.addEventListener("click", () => {
    wake();
    toggleMute();
    muteButton.textContent = isMuted() ? "Sound off" : "Sound on";
  });

  for (const pad of stage.querySelectorAll<HTMLButtonElement>("[data-key]")) {
    const key = pad.dataset.key!;
    const down = (event: PointerEvent) => {
      event.preventDefault();
      if (key === "swing") return press();
      keys.add(key);
    };
    const up = () => keys.delete(key);
    pad.addEventListener("pointerdown", down);
    pad.addEventListener("pointerup", up);
    pad.addEventListener("pointercancel", up);
    pad.addEventListener("pointerleave", up);
    pad.addEventListener("contextmenu", (event) => event.preventDefault());
  }
  element.addEventListener("pointerdown", () => {
    wake();
    wakeUp();
  });

  let away: ReturnType<typeof setTimeout> | undefined;
  document.addEventListener("visibilitychange", () => {
    clearTimeout(away);
    if (document.hidden)
      away = setTimeout(() => {
        if (mySeat() !== null || (me && room.queue.includes(me)))
          link.send({ t: "leave" });
      }, AWAY_LIMIT);
  });

  element.hidden = false;
  controlBar.dataset.ready = "true";
  if (fallback) fallback.hidden = true;
  new ResizeObserver(resize).observe(frame);
  resize();

  let last = performance.now();
  let carry = 0;
  const loop = (now: number) => {
    requestAnimationFrame(loop);
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!awake && mySeat() === null) {
      render();
      return;
    }
    carry += elapsed;
    while (carry >= STEP) {
      update(STEP);
      carry -= STEP;
    }
    render();
  };
  requestAnimationFrame(loop);
}
