import { redirect } from '@sveltejs/kit';
import { gameCatalog, sessionStore } from '#lib/wiring.server';
import type { PageServerLoad } from './$types';

// King of the hill starts with five games: one holds the hill, the other four are challengers.
const KING_GAMES = 5;

export const load: PageServerLoad = async () => {
  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  // Placeholder: two random games until the real picks are wired in.
  const games = await gameCatalog().listGames();
  const kingIndex = Math.floor(Math.random() * games.length);
  let challengerIndex = Math.floor(Math.random() * games.length);
  while (challengerIndex === kingIndex) challengerIndex = Math.floor(Math.random() * games.length);

  return {
    setup: session,
    challengers: KING_GAMES - 1,
    currentKing: games[kingIndex],
    challenger: games[challengerIndex]
  };
};
