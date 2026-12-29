import type { Champion } from './champion';
import type { GameSummary } from './game';
import type { GroupInput } from './input';
import { groupFit } from './matches';
import { estimatedMinutes, OPEN_ENDED_MINUTES } from './setup';
import type { Vote } from './votes';

type WinnerKind = 'solo' | 'group' | 'recommended';
export type Winner = { game: GameSummary; kind: WinnerKind };

// The winning game, or null when no winner yet. Only king of the hill is wired so far.
export function winnerOf(
  votes: Vote[],
  champions: Champion[],
  games: GameSummary[]
): Winner | null {
  if (!isKingOfTheHill(votes, champions)) return null;
  const pick = champions.find((champion) => champion.person === votes[0].person)?.pick;
  const game = games.find((game) => game.id === pick?.game)!;
  return { game, kind: 'solo' };
}

// Up to count games other than the winner, in group fit order, whose times together fit the evening
// after the winner. Each pick uses up its time before the next is checked. An open-ended evening has no limit.
export function recommendedGamesThatFit(
  input: GroupInput,
  winner: GameSummary,
  count: number
): GameSummary[] {
  const picks: GameSummary[] = [];
  const evening = input.session.minutes;
  let left =
    evening >= OPEN_ENDED_MINUTES ? Number.POSITIVE_INFINITY : evening - estimatedMinutes(winner);
  for (const { game } of groupFit(input)) {
    if (picks.length === count) break;
    const minutes = estimatedMinutes(game);
    if (game.id === winner.id || minutes > left) continue;
    picks.push(game);
    left -= minutes;
  }
  return picks;
}

// The winner came from king of the hill when exactly one person voted and their champion is the hill.
export function isKingOfTheHill(votes: Vote[], champions: Champion[]): boolean {
  const voters = new Set(votes.map((vote) => vote.person));
  if (voters.size !== 1) return false;
  const [voter] = voters;
  const pick = champions.find((champion) => champion.person === voter)?.pick;
  return pick?.kind === 'hill';
}
