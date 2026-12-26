import type { GameSummary } from './game';
import type { Vote } from './recommend';

export type Leader = {
  game: GameSummary;
  yes: number;
};

export function rankLeaders(votes: Vote[], games: GameSummary[], limit = 5): Leader[] {
  const yesCount = new Map<number, number>();
  for (const vote of votes) {
    if (vote.value === 'yes') yesCount.set(vote.game, (yesCount.get(vote.game) ?? 0) + 1);
  }

  return games
    .map((game) => ({ game, yes: yesCount.get(game.id) ?? 0 }))
    .filter((leader) => leader.yes > 0)
    .sort((a, b) => b.yes - a.yes || a.game.name.localeCompare(b.game.name))
    .slice(0, limit);
}
