import type { GameSummary } from './game';

// The shelf is a fixed sample of games, chosen to cover the spread of the catalog: a few games for
// each minimum player count and minimum time, so the shelf isn't all quick or all long.
// Rarer profiles come first so the common ones don't use up their games.
// Later: favor games with ratings or plays.
const PROFILES: { quota: number; matches: (game: GameSummary) => boolean }[] = [
  { quota: 3, matches: (game) => game.minPlayers === 3 },
  { quota: 2, matches: (game) => game.minMinutes === 90 },
  { quota: 2, matches: (game) => game.minMinutes === 120 },
  { quota: 3, matches: (game) => game.minMinutes === 60 },
  { quota: 3, matches: (game) => game.minMinutes === 15 },
  { quota: 3, matches: (game) => game.minPlayers === 2 }
];

// Longer names won't fit on a spine, so those games stay off the shelf.
export const SHELF_NAME_MAX = 20;

// Deterministic: the same catalog always gives the same shelf, in id order.
export function pickShelf(games: GameSummary[], size = 16): GameSummary[] {
  const byId = games
    .filter((game) => game.name.length <= SHELF_NAME_MAX)
    .sort((a, b) => a.id - b.id);
  const picked = new Set<number>();

  for (const { quota, matches } of PROFILES) {
    let taken = 0;
    for (const game of byId) {
      if (taken === quota || picked.size === size) break;
      if (!picked.has(game.id) && matches(game)) {
        picked.add(game.id);
        taken++;
      }
    }
  }

  // fill if we have empty spots
  for (const game of byId) {
    if (picked.size === size) break;
    picked.add(game.id);
  }

  return byId.filter((game) => picked.has(game.id));
}
