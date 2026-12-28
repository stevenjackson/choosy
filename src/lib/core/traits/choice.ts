import type { GameSummary, Vote } from '#lib/core/game';

// The answers about a game's choice trait: every value but the game's own. matches says whether a game has that value.
export function choiceOptions(
  key: keyof GameSummary,
  trait: { values: readonly string[] },
  game: GameSummary
) {
  return trait.values
    .filter((value) => value !== game[key])
    .map((value) => ({
      value,
      matches: (other: GameSummary) => other[key] === value
    }));
}

// The parts of a choice trait's config that scoring reads.
export type ChoiceMissConfig = {
  missPenalty: number;
  scoringDefault: string | undefined;
};

// How far a game misses one choice trait answer. 0 when it has the answered value, the full penalty when it has a different one.
// A game with no value set is scored as having scoringDefault, so it is never special-cased.
// Votes that aren't answers to this trait are never missed.
export function calculateChoiceMiss(
  candidate: GameSummary,
  vote: Vote,
  trait: keyof GameSummary,
  choice: ChoiceMissConfig
): number {
  if (vote.trait !== trait) return 0;
  const value = candidate[trait] ?? choice.scoringDefault;
  if (value === vote.value) return 0;
  return choice.missPenalty;
}

// The label for a choice trait's value: the label its own config gives that answer.
export const choiceValueLabel = (
  trait: { labels: Record<string, string> },
  value: string
): string => trait.labels[value];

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
