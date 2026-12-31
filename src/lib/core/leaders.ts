import type { FinaleRow } from './finale';
import type { GameSummary } from './game';
import type { Vote } from './votes';

// winner: the game that won. standing: still in play in the finale, so a tie when there are several.
// fallen: knocked out in the finale. Null: never reached the finale.
export type LeaderStatus = 'winner' | 'standing' | 'fallen' | null;

export type Leader = {
  game: GameSummary;
  yes: number;
  status: LeaderStatus;
  // The people who sent this game as their champion. Empty for the wildcard, the house pick and games not in the finale.
  senders: string[];
  // Where a finalist came from. Null when the game isn't a finalist.
  source: FinaleRow['source'] | null;
};

// The finale as the leaders page needs it. rows are every finalist in position order. standing and fallen
// are game ids in the order the page shows them: standing in position order, fallen last to fall first.
export type LeaderFinale = {
  rows: FinaleRow[];
  standing: number[];
  fallen: number[];
};

// Leaders in page order: the winner first, then the finalists (standing, then fallen), then every other game
// with a Yes, by Yes votes. winner is a game id or null. Games that have left the catalog are skipped.
export function orderLeaders(
  votes: Vote[],
  games: GameSummary[],
  winner: number | null,
  finale: LeaderFinale
): Leader[] {
  const yesCount = new Map<number, number>();
  for (const vote of votes) {
    if (vote.value === 'yes') yesCount.set(vote.game, (yesCount.get(vote.game) ?? 0) + 1);
  }
  const byId = new Map(games.map((game) => [game.id, game]));
  const rowById = new Map(finale.rows.map((row) => [row.id, row]));
  const standing = new Set(finale.standing);
  const fallen = new Set(finale.fallen);

  const head = [...new Set([winner, ...finale.standing, ...finale.fallen])].filter(
    (id): id is number => id !== null
  );
  const headLeaders = head.flatMap((id): Leader[] => {
    const game = byId.get(id);
    if (!game) return [];
    const yes = yesCount.get(id) ?? 0;
    const row = rowById.get(id);
    const status: LeaderStatus =
      id === winner ? 'winner' : standing.has(id) ? 'standing' : fallen.has(id) ? 'fallen' : null;
    return [{ game, yes, status, senders: row?.senders ?? [], source: row?.source ?? null }];
  });

  const headIds = new Set(head);
  const restLeaders: Leader[] = games
    .filter((game) => !headIds.has(game.id) && (yesCount.get(game.id) ?? 0) > 0)
    .map((game) => ({
      game,
      yes: yesCount.get(game.id) ?? 0,
      status: null,
      senders: [],
      source: null
    }))
    .sort((a, b) => b.yes - a.yes || a.game.name.localeCompare(b.game.name));

  return [...headLeaders, ...restLeaders];
}
