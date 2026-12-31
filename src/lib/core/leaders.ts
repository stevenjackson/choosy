import type { GameSummary } from './game';
import type { Vote } from './votes';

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

// Leaders in page order: the winner first, then the champion games in the order given (reverse elimination,
// so the last one standing comes first), then every other game with a Yes, by Yes votes.
// winner is a game id or null. Games that have left the catalog are skipped.
export function orderLeaders(
  votes: Vote[],
  games: GameSummary[],
  winner: number | null,
  champions: number[]
): Leader[] {
  const yesCount = new Map<number, number>();
  for (const vote of votes) {
    if (vote.value === 'yes') yesCount.set(vote.game, (yesCount.get(vote.game) ?? 0) + 1);
  }
  const byId = new Map(games.map((game) => [game.id, game]));

  const head = [...new Set([winner, ...champions])].filter((id): id is number => id !== null);
  const headLeaders = head.flatMap((id) => {
    const game = byId.get(id);
    return game ? [{ game, yes: yesCount.get(id) ?? 0 }] : [];
  });

  const headIds = new Set(head);
  const restLeaders = games
    .filter((game) => !headIds.has(game.id) && (yesCount.get(game.id) ?? 0) > 0)
    .map((game) => ({ game, yes: yesCount.get(game.id) ?? 0 }))
    .sort((a, b) => b.yes - a.yes || a.game.name.localeCompare(b.game.name));

  return [...headLeaders, ...restLeaders];
}
