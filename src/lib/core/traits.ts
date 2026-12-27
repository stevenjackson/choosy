export const TRAITS = {
  // A game with a different team mode misses by missPenalty steps. A game with none set misses by half that.
  teamMode: {
    kind: 'choice',
    label: 'Team Mode',
    values: ['co-op', 'teams', 'free-for-all'],
    missPenalty: 2
  }
  //meanness: { kind: 'scale', label: 'Meanness', values: ['gentle', 'mild', 'pointed', 'mean', 'brutal'] },
  //deckBuilding: { kind: 'flag', label: 'Deck building' }
} as const;

export type ParseResult<V> = { ok: true; value: V | undefined } | { ok: false; problem: string };

// Reads a raw form value for a choice trait. Blank means unset; anything else must be one of its values.
export const parseChoice = <V extends string>(
  raw: string,
  trait: { label: string; values: readonly V[] }
): ParseResult<V> => {
  const text = raw.trim();
  if (text === '') return { ok: true, value: undefined };
  const match = trait.values.find((value) => value === text);
  if (match !== undefined) return { ok: true, value: match };
  return { ok: false, problem: `${trait.label} must be one of the listed choices.` };
};
