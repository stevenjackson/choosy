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
  // The games still in play, in position order. A knife round changes this as soon as its reveal starts.
  standing: number[];
  // The games that have fallen so far, in the order they fell. Games that fell in the same knife round are in position order.
  fallen: number[];
};

// Replays every round started so far, up to now. Each knife round is played with the games the round before left standing.
export function replayFinale(finale: Finale, champions: Champion[], now: number): FinaleReplay {
  const [trapdoor, ...knifeRounds] = finale.rounds;
  const finalists = finale.finalists.map(({ game }) => game);
  const players = champions.map(({ person }) => person);

  const roundOne = replayRoundOne({ ...trapdoor, finalists, champions, now });
  let standing = finalists.filter((game) => !roundOne.fallen.includes(game));
  const fallen = [...roundOne.fallen];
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

// The finalists for the leaders page. standing is what's still in play, in position order: more than one game
// means a tie, so the page can make them prominent. fallen is newest first, so the last to fall comes first.
export function finalistOrder(replay: FinaleReplay): { standing: number[]; fallen: number[] } {
  return { standing: [...replay.standing], fallen: [...replay.fallen].reverse() };
}

// What comes after a round that's over.
function stepAfter(round: number, standing: number[]): FinaleStep {
  if (standing.length === 1) return { kind: 'winner', game: standing[0] };
  if (round < MAX_ROUNDS) return { kind: 'next-round', number: round + 1 };
  return { kind: 'contenders' };
}
