import type { Champion } from './champion';
import type { GameSummary } from './game';
import type { GroupInput } from './input';
import { groupFit } from './matches';
import { estimatedMinutes, OPEN_ENDED_MINUTES } from './setup';
import type { Vote } from './votes';

type WinnerKind = 'solo' | 'group' | 'recommended' | 'chosen';
export type Winner = { game: GameSummary; kind: WinnerKind };

// The winning game, or null when no winner yet. A game the group chose for the session wins outright.
// Otherwise only king of the hill is wired so far.
export function winnerOf(
  session: { chosenGameId: number | null },
  votes: Vote[],
  champions: Champion[],
  games: GameSummary[]
): Winner | null {
  if (session.chosenGameId !== null) {
    const chosen = games.find((game) => game.id === session.chosenGameId);
    if (chosen) return { game: chosen, kind: 'chosen' };
  }
  if (!isKingOfTheHill(votes, champions)) return null;
  const pick = champions.find((champion) => champion.person === votes[0].person)?.pick;
  const game = games.find((game) => game.id === pick?.game)!;
  return { game, kind: 'solo' };
}

export type Pick = { game: GameSummary; minutes: number };

// The winner first, then up to count recommendations in group fit order. Each recommendation's
// time must fit the evening after the winner, and each one uses up its time before the next is checked.
// An open-ended evening has no limit.
export function recommendedSession(input: GroupInput, winner: GameSummary, count: number): Pick[] {
  const winnerMinutes = estimatedMinutes(winner);
  const picks: Pick[] = [{ game: winner, minutes: winnerMinutes }];
  let left =
    input.session.minutes >= OPEN_ENDED_MINUTES
      ? Number.POSITIVE_INFINITY
      : input.session.minutes - winnerMinutes;
  for (const { game } of groupFit(input)) {
    if (picks.length === count + 1) break;
    const minutes = estimatedMinutes(game);
    if (game.id === winner.id || minutes > left) continue;
    picks.push({ game, minutes });
    left -= minutes;
  }
  return picks;
}

// The six games that fit the group best, in group fit order, leaving out the games in skip.
export function topSixByGroupFit(input: GroupInput, skip: GameSummary[] = []): GameSummary[] {
  const hidden = new Set(skip.map((game) => game.id));
  return groupFit(input)
    .map(({ game }) => game)
    .filter((game) => !hidden.has(game.id))
    .slice(0, 6);
}

// The winner came from king of the hill when exactly one person voted and their champion is the hill.
export function isKingOfTheHill(votes: Vote[], champions: Champion[]): boolean {
  const voters = new Set(votes.map((vote) => vote.person));
  if (voters.size !== 1) return false;
  const [voter] = voters;
  const pick = champions.find((champion) => champion.person === voter)?.pick;
  return pick?.kind === 'hill';
}
