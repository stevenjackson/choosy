import type { Person } from '#lib/ports/identity';
import type { GameSummary } from '#lib/ports/games';

// Next game to suggest for this person. For now the pick is random. Later it will use
// everyone's votes, which is why the person is passed in already.
export function makeRecommendation(
  person: Person,
  games: GameSummary[],
  random: () => number = Math.random
): GameSummary | null {
  if (games.length === 0) return null;
  return games[Math.floor(random() * games.length)];
}
