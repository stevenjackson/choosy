import type { Move } from '#lib/core/finale';

// How long everyone has to pick, and how soon the reveal comes once everyone has.
// These are rules, not styling: every phone's timing is worked out from them.
export const PICK_MS = 10_000;
export const SETTLE_MS = 1500;
// How long the reveal lasts: the ropes show, the knife cuts one, then the games with no rope fall.
export const REVEAL_MS = 5000;

export type KnifeRoundInput = {
  // The game ids still standing when this deal started.
  games: number[];
  // Everyone who is playing, by person id, including the knife holder.
  players: string[];
  // The person who secretly has the knife. Everyone else has a rope.
  knife: string;
  // This deal's moves only: each person's latest pick.
  moves: Move[];
  started: number;
  now: number;
};

// What is happening right now. msLeft is how long until the next thing happens.
export type KnifeRoundStage =
  // picked lists the people who have picked a game, but not which one.
  | { kind: 'picking'; picked: string[]; msLeft: number }
  | { kind: 'reveal'; msLeft: number }
  | { kind: 'over' };

// How the deal turned out. It never says who had the knife. The people on the ropes are for telling a
// phone which rope is its own: sending them all would give the knife holder away.
export type KnifeRoundResult = {
  // Every rope before the cut, in the order they were tied on.
  ropes: { game: number; person: string }[];
  // The rope that was cut. Null if the knife wasn't used, or its game had no rope.
  cut: { game: number; person: string } | null;
  standing: number[];
  fallen: number[];
};

export type KnifeRound = {
  stage: KnifeRoundStage;
  // Null until the reveal, so the picks stay secret.
  result: KnifeRoundResult | null;
};

// Replays one knife deal from its start up to now. Nothing about the result is stored, so the same input always gives the same answer.
// The reveal comes when time runs out, or shortly after the last pick once everyone has one. Switching in that moment restarts it.
// Every game with no rope left falls, unless that would be all of them. Then none do.
export function replayKnifeRound(input: KnifeRoundInput): KnifeRound {
  const { games, players, knife, moves, started, now } = input;
  const deadline = started + PICK_MS;
  const picks = moves
    .filter(({ time }) => time >= started && time < deadline && time <= now)
    .sort((a, b) => a.time - b.time);

  const picked = players.filter((player) => picks.some(({ person }) => person === player));
  const everyonePicked = picks.length > 0 && picked.length === players.length;
  const revealAt = everyonePicked
    ? Math.min(deadline, picks[picks.length - 1].time + SETTLE_MS)
    : deadline;
  if (now < revealAt) {
    return { stage: { kind: 'picking', picked, msLeft: revealAt - now }, result: null };
  }

  const ropes = picks
    .filter(({ person }) => person !== knife)
    .map(({ game, person }) => ({ game, person }));
  const target = picks.find(({ person }) => person === knife)?.game;
  const cut = ropes.findLast(({ game }) => game === target) ?? null;

  const held = games.filter((game) => ropes.some((rope) => rope !== cut && rope.game === game));
  const standing = held.length > 0 ? held : games;
  const fallen = games.filter((game) => !standing.includes(game));

  const over = revealAt + REVEAL_MS;
  const stage: KnifeRoundStage =
    now < over ? { kind: 'reveal', msLeft: over - now } : { kind: 'over' };
  return { stage, result: { ropes, cut, standing, fallen } };
}
