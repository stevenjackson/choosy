import type { Champion } from '#lib/core/champion';
import type { Finale } from '#lib/core/finale';
import { replayKnifeRound, type KnifeRound } from './knife-round';
import { replayRoundOne, type RoundOne } from './round-one';

// The trapdoor, then up to three knife rounds.
export const MAX_ROUNDS = 4;

// Where the finale is now. A round that's running carries its own replay.
export type FinaleStep =
  | { kind: 'trapdoor'; round: RoundOne }
  | { kind: 'knife'; round: KnifeRound }
  // The latest round is over with more than one game left. number is the round to start.
  | { kind: 'next-round'; number: number }
  | { kind: 'winner'; game: number }
  // Still tied after the last round, so the group picks.
  | { kind: 'contenders' };

export type FinaleReplay = {
  step: FinaleStep;
  // The games still in play, in position order, and the ones that fell, first to fall first.
  // A knife round changes these as soon as its reveal starts.
  standing: number[];
  fallen: number[];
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

  const running: FinaleStep = latest
    ? { kind: 'knife', round: latest }
    : { kind: 'trapdoor', round: roundOne };
  const over = running.round.stage.kind === 'over';
  const step = over ? stepAfter(finale.rounds.length, standing) : running;
  return { step, standing, fallen };
}

// What comes after a round that's over.
function stepAfter(round: number, standing: number[]): FinaleStep {
  if (standing.length === 1) return { kind: 'winner', game: standing[0] };
  if (round < MAX_ROUNDS) return { kind: 'next-round', number: round + 1 };
  return { kind: 'contenders' };
}
