import type { GameSummary } from './game';

type TraitName = Exclude<keyof GameSummary, 'id'>;

// One of our own values for a game, ready to store in game_traits.
export type TraitChange = { trait: TraitName; value: string };

// Lists the traits whose value differs between the original game and the edited one.
// Only those need an upsert; unchanged fields are left out, so they keep following the import.
// Undefined means nobody has set it, so there's nothing to save. A trait can be changed but not cleared.
export function changedTraits(original: GameSummary, updated: GameSummary): TraitChange[] {
  return (Object.keys(updated) as (keyof GameSummary)[])
    .filter((field): field is TraitName => field !== 'id')
    .filter((field) => updated[field] !== undefined && original[field] !== updated[field])
    .map((field) => ({ trait: field, value: storedValue(updated[field]) }));

  // Yes/no traits are stored as 'yes' or 'no'; everything else as its text.
  function storedValue(value: unknown): string {
    if (typeof value === 'boolean') return value ? 'yes' : 'no';
    return String(value);
  }
}
