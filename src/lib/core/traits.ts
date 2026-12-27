import type { GameSummary } from './game';

// The editable fields, in the order they're reported. Trait names match the game_traits rows.
export const EDITABLE_TRAITS = [
  { trait: 'name', field: 'name' },
  { trait: 'min_players', field: 'minPlayers' },
  { trait: 'max_players', field: 'maxPlayers' },
  { trait: 'min_minutes', field: 'minMinutes' },
  { trait: 'max_minutes', field: 'maxMinutes' }
] as const satisfies readonly { trait: string; field: keyof GameSummary }[];
