// Word lists for dev aliases, e.g. "purple meeple". Keep them family-friendly.
const adjectives = [
  'purple',
  'brave',
  'sleepy',
  'golden',
  'clever',
  'wobbly',
  'speedy',
  'crimson',
  'jolly',
  'mossy',
  'tiny',
  'cosmic',
  'silver',
  'lucky',
  'fuzzy',
  'bouncy'
];

const nouns = [
  'meeple',
  'dragon',
  'dice',
  'penguin',
  'wizard',
  'token',
  'pirate',
  'robot',
  'llama',
  'card',
  'otter',
  'knight',
  'walrus',
  'comet',
  'pawn',
  'badger'
];

const pick = <T>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];

export const randomAliasName = (): string => `${pick(adjectives)} ${pick(nouns)}`;
