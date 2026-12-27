import type { GameSummary } from './game';
import { EDITABLE_TRAITS } from './traits';

// One of our own values for a game, ready to store in game_traits.
export type TraitChange = { trait: string; value: string };

// Lists the traits whose value differs between the original game and the edited one.
// Only those need an upsert; unchanged fields are left out.
export function changedTraits(original: GameSummary, updated: GameSummary): TraitChange[] {
  return EDITABLE_TRAITS.filter(({ field }) => original[field] !== updated[field]).map(
    ({ trait, field }) => ({ trait, value: String(updated[field]) })
  );
}
