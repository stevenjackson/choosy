import type { GameSummary } from '#lib/core/game';

// The answers about a game's choice trait: every value but the game's own. matches says whether a game has that value.
export function choiceOptions(
  self: { field: keyof GameSummary; values: readonly string[] },
  game: GameSummary
) {
  return self.values
    .filter((value) => value !== game[self.field])
    .map((value) => ({
      value,
      matches: (other: GameSummary) => other[self.field] === value
    }));
}

// The label for a choice trait's value: the label its own config gives that answer.
export const choiceValueLabel = (self: { labels: Record<string, string> }, value: string): string =>
  self.labels[value];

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
