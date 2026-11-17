export type Side = 0 | 1;

export interface Match {
  gamesTo: number;
  points: [number, number];
  games: [number, number];
  server: Side;
  second: boolean;
  n: number;
  winner: Side | null;
  last: { to: Side | null; why: string } | null;
}

export const other = (side: Side): Side => (side === 0 ? 1 : 0);

export const newMatch = (server: Side = 0): Match => ({
  gamesTo: 3,
  points: [0, 0],
  games: [0, 0],
  server,
  second: false,
  n: 0,
  winner: null,
  last: null,
});

export function awardPoint(match: Match, to: Side, why: string): Match {
  const points: [number, number] = [...match.points];
  const games: [number, number] = [...match.games];
  points[to]++;
  const lead = points[to] - points[other(to)];
  let server = match.server;
  let winner: Side | null = null;
  let call = why;
  if (points[to] >= 4 && lead >= 2) {
    games[to]++;
    points[0] = points[1] = 0;
    server = other(server);
    call = games[to] >= match.gamesTo ? "Match" : "Game";
    if (games[to] >= match.gamesTo) winner = to;
  } else if (points[0] >= 3 && points[0] === points[1]) {
    call = why ? `${why} · Deuce` : "Deuce";
  }
  return {
    ...match,
    points,
    games,
    server,
    second: false,
    n: match.n + 1,
    winner,
    last: { to, why: call },
  };
}

export function fault(match: Match): Match {
  if (match.second)
    return awardPoint(match, other(match.server), "Double fault");
  return {
    ...match,
    second: true,
    n: match.n + 1,
    last: { to: null, why: "Fault" },
  };
}

export const replayServe = (match: Match): Match => ({
  ...match,
  n: match.n + 1,
  last: { to: null, why: "Let" },
});

const CALLS = ["0", "15", "30", "40"];

export function pointCall(match: Match, side: Side) {
  const mine = match.points[side];
  const theirs = match.points[other(side)];
  if (mine >= 3 && theirs >= 3) {
    if (mine === theirs) return "40";
    return mine > theirs ? "AD" : "40";
  }
  return CALLS[Math.min(mine, 3)];
}

export const isDeuceCourt = (match: Match) =>
  (match.points[0] + match.points[1]) % 2 === 0;
