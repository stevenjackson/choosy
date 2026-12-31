import type { Champion } from '#lib/core/champion';
import type { Finale } from '#lib/core/finale';
import { replayKnifeRound, type KnifeRound } from './knife-round';
import { replayRoundOne, type RoundOne } from './round-one';

// The trapdoor, then up to three knife rounds.
export const MAX_ROUNDS = 4;

// What the group does next.
export type FinaleNext =
  // The latest round is still running.
  | { kind: 'wait' }
  // More than one game is left. round is the one to start.
  | { kind: 'next-round'; round: number }
  | { kind: 'winner'; game: number }
  // Still tied after the last round, so the group picks.
  | { kind: 'contenders' };

export type FinaleReplay = {
  roundOne: RoundOne;
  // The latest knife round. Null until round 2 starts.
  knifeRound: KnifeRound | null;
  // The games still in play, in position order, and the ones that fell, first to fall first.
  // A knife round changes these as soon as its reveal starts.
  standing: number[];
  fallen: number[];
  next: FinaleNext;
};

// Replays every round started so far, up to now. Each knife round is played with the games the round before left standing.
export function replayFinale(finale: Finale, champions: Champion[], now: number): FinaleReplay {
  const [trapdoor, ...knifeRounds] = finale.rounds;
  const finalists = finale.finalists.map(({ game }) => game);
  const players = champions.map(({ person }) => person);

  const roundOne = replayRoundOne({ ...trapdoor, finalists, champions, now });
  const fallen = [...roundOne.fallen];
  let standing = finalists.filter((game) => !fallen.includes(game));
  let latest: KnifeRound | null = null;

  for (const { started, knife, moves } of knifeRounds) {
    // Only the trapdoor has no knife.
    latest = replayKnifeRound({ games: standing, players, knife: knife!, moves, started, now });
    if (!latest.result) break;
    standing = latest.result.standing;
    fallen.push(...latest.result.fallen);
  }

  const { stage } = latest ?? roundOne;
  const next: FinaleNext =
    stage.kind === 'over' ? nextAfter(finale.rounds.length, standing) : { kind: 'wait' };
  return { roundOne, knifeRound: latest, standing, fallen, next };
}

// What comes after a round that's over.
function nextAfter(round: number, standing: number[]): FinaleNext {
  if (standing.length === 1) return { kind: 'winner', game: standing[0] };
  if (round < MAX_ROUNDS) return { kind: 'next-round', round: round + 1 };
  return { kind: 'contenders' };
}
