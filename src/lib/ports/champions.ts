import type { Champion, ChampionPick, NoPick } from '#lib/core/champion';

export interface ChampionStore {
  // Records a person's champion for a session, replacing any earlier pick.
  record(session: string, person: string, pick: ChampionPick | NoPick): Promise<void>;
  // Every champion chosen in a session, from everyone who has chosen. Null pick means "I'm easy".
  forSession(session: string): Promise<Champion[]>;
}
