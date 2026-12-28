import type { ChampionCard } from '#lib/core/champion';

// The card a champion was picked from: the game and which kind of card it was.
export type ChampionPick = { game: number; kind: ChampionCard['kind'] };

// "I'm easy": the person sends no champion. A name for null, so the case reads as a choice.
export type NoPick = null;

export interface ChampionStore {
  // Records a person's champion for a session, replacing any earlier pick.
  record(session: string, person: string, pick: ChampionPick | NoPick): Promise<void>;
}
