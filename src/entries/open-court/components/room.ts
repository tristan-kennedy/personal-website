import {
  awardPoint,
  fault,
  replayServe,
  newMatch,
  other,
  type Match,
  type Side,
} from "./tennis";

export type Holder = string | null;
export const CPU = "cpu";

export interface RoomState {
  seats: [Holder, Holder];
  queue: string[];
  crowd: string[];
  match: Match | null;
}

export type BallKind = "toss" | "serve" | "shot";
export type BallVector = [number, number, number, number, number, number];

export type ClientMessage =
  | { t: "play" }
  | { t: "leave" }
  | { t: "cheer" }
  | { t: "pos"; side: Side; x: number; y: number; a: number }
  | { t: "ball"; kind: BallKind; by: Side; b: BallVector }
  | { t: "point"; n: number; to: Side; why: string }
  | { t: "fault"; n: number }
  | { t: "let"; n: number };

export type ServerMessage =
  | { t: "welcome"; id: string }
  | { t: "room"; room: RoomState }
  | { t: "pos"; side: Side; x: number; y: number; a: number }
  | { t: "ball"; kind: BallKind; by: Side; b: BallVector }
  | { t: "cheer"; from: string };

const MAX_CROWD = 120;
const CHEER_GAP = 900;
const ROTATE_AFTER = 4500;

const finite = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && Math.abs(value) < 100;

export class Room {
  state: RoomState = { seats: [null, null], queue: [], crowd: [], match: null };
  private cheered = new Map<string, number>();
  private rotation: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private send: (id: string, message: ServerMessage) => void,
    private save: (state: RoomState) => void = () => {},
  ) {}

  get full() {
    return this.state.crowd.length >= MAX_CROWD;
  }

  restore(saved: RoomState | undefined, connected: string[]) {
    if (saved) this.state = saved;
    const here = new Set(connected);
    for (const id of connected)
      if (!this.state.crowd.includes(id) && !this.state.seats.includes(id))
        this.state.crowd.push(id);
    for (const id of [...this.state.crowd, ...this.state.seats])
      if (id && id !== CPU && !here.has(id)) this.remove(id);
    if (this.state.match?.winner != null) this.scheduleRotation();
  }

  join(id: string) {
    this.state.crowd.push(id);
    this.send(id, { t: "welcome", id });
    this.publish();
  }

  drop(id: string) {
    this.remove(id);
    this.cheered.delete(id);
    this.publish();
  }

  receive(id: string, message: ClientMessage) {
    switch (message.t) {
      case "play":
        return this.play(id);
      case "leave":
        return this.leave(id);
      case "cheer":
        return this.cheer(id);
      case "pos":
        if (!this.speaksFor(id, message.side)) return;
        if (![message.x, message.y, message.a].every(finite)) return;
        return this.relay(id, message);
      case "ball":
        if (!this.speaksFor(id, message.by)) return;
        if (!Array.isArray(message.b) || !message.b.every(finite)) return;
        if (!["toss", "serve", "shot"].includes(message.kind)) return;
        return this.relay(id, message);
      case "point":
      case "fault":
      case "let":
        return this.call(id, message);
    }
  }

  private members() {
    const seated = this.state.seats.filter(
      (holder): holder is string => !!holder && holder !== CPU,
    );
    return [...seated, ...this.state.crowd];
  }

  private publish() {
    for (const id of this.members())
      this.send(id, { t: "room", room: this.state });
    this.save(this.state);
  }

  private relay(from: string, message: ServerMessage) {
    for (const id of this.members()) if (id !== from) this.send(id, message);
  }

  private speaksFor(id: string, side: Side) {
    const { seats, match } = this.state;
    if (!match || (side !== 0 && side !== 1)) return false;
    if (seats[side] === id) return true;
    return seats[side] === CPU && seats[other(side)] === id;
  }

  private seatOf(id: string) {
    const index = this.state.seats.indexOf(id);
    return index === -1 ? null : (index as Side);
  }

  private takeFromCrowd(id: string) {
    this.state.crowd = this.state.crowd.filter((each) => each !== id);
    this.state.queue = this.state.queue.filter((each) => each !== id);
  }

  private startMatch(server: Side = 0, why?: string) {
    if (this.rotation) clearTimeout(this.rotation);
    this.rotation = undefined;
    const [a, b] = this.state.seats;
    this.state.match = a && b ? newMatch(server) : null;
    if (this.state.match && why) this.state.match.last = { to: null, why };
  }

  private play(id: string) {
    const { seats } = this.state;
    if (this.seatOf(id) !== null) return;
    if (!seats[0] && !seats[1]) {
      this.takeFromCrowd(id);
      this.state.seats = [id, CPU];
      this.startMatch(0, "Play");
    } else if (seats.includes(CPU)) {
      this.takeFromCrowd(id);
      seats[seats.indexOf(CPU)] = id;
      this.startMatch(0, "New challenger");
    } else if (!this.state.queue.includes(id)) {
      this.state.queue.push(id);
    }
    this.publish();
  }

  private leave(id: string) {
    const seat = this.seatOf(id);
    if (seat === null) {
      this.state.queue = this.state.queue.filter((each) => each !== id);
    } else {
      this.vacate(seat);
      this.state.crowd.push(id);
    }
    this.publish();
  }

  private remove(id: string) {
    const seat = this.seatOf(id);
    this.takeFromCrowd(id);
    if (seat !== null) this.vacate(seat);
  }

  private vacate(seat: Side) {
    const { seats } = this.state;
    const opponent = seats[other(seat)];
    const next = this.state.queue.shift();
    if (next) {
      this.takeFromCrowd(next);
      seats[seat] = next;
      this.startMatch(seat, "New challenger");
    } else if (opponent && opponent !== CPU) {
      seats[seat] = CPU;
      this.startMatch(other(seat), "CPU steps in");
    } else {
      this.state.seats = [null, null];
      this.startMatch();
    }
  }

  private cheer(id: string) {
    if (!this.state.crowd.includes(id)) return;
    const now = Date.now();
    if (now - (this.cheered.get(id) ?? 0) < CHEER_GAP) return;
    this.cheered.set(id, now);
    this.relay(id, { t: "cheer", from: id });
  }

  private call(
    id: string,
    message: Extract<ClientMessage, { t: "point" | "fault" | "let" }>,
  ) {
    const { match } = this.state;
    if (!match || match.winner !== null || message.n !== match.n) return;
    if (this.seatOf(id) === null) return;
    if (message.t === "fault") this.state.match = fault(match);
    else if (message.t === "let") this.state.match = replayServe(match);
    else {
      if (message.to !== 0 && message.to !== 1) return;
      const why =
        typeof message.why === "string" ? message.why.slice(0, 24) : "";
      this.state.match = awardPoint(match, message.to, why);
    }
    if (this.state.match.winner !== null) this.scheduleRotation();
    this.publish();
  }

  private scheduleRotation() {
    if (this.rotation) clearTimeout(this.rotation);
    this.rotation = setTimeout(() => this.rotate(), ROTATE_AFTER);
  }

  private rotate() {
    const { match, seats } = this.state;
    if (!match || match.winner === null) return;
    const loser = other(match.winner);
    const next = this.state.queue.shift();
    if (next) {
      const beaten = seats[loser];
      this.takeFromCrowd(next);
      seats[loser] = next;
      if (beaten && beaten !== CPU) this.state.crowd.push(beaten);
      this.startMatch(loser, "Winner stays");
    } else {
      this.startMatch(loser, "Rematch");
    }
    this.publish();
  }
}
