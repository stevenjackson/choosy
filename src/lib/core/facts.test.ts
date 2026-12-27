import { describe, expect, it } from 'vitest';
import { playtimeBucket } from './traits/playtime';
import { availableOptions } from './recommend';
import type { GameCandidate, GameSummary } from './game';

const game = (overrides: Partial<GameSummary>): GameSummary => ({
  id: 1,
  name: 'Game 1',
  minPlayers: 2,
  maxPlayers: 4,
  minMinutes: 30,
  maxMinutes: 50,
  ...overrides
});

describe('playtimeBucket', () => {
  it('puts a game in the smallest time option that covers its estimate', () => {
    // Estimate is 40 minutes; 45 is the smallest setup option that covers it.
    expect(playtimeBucket(game({ minMinutes: 30, maxMinutes: 50 }))).toBe(45);
  });
});

const PERSON = 'me';

// A candidate is a game plus the votes cast on it. votedBy lists who has voted on it.
const candidate = (overrides: Partial<GameSummary>, votedBy: string[] = []): GameCandidate => ({
  ...game(overrides),
  votes: votedBy.map((person, index) => ({
    id: `${overrides.id}-${index}`,
    person,
    game: overrides.id ?? 1,
    trait: null,
    value: 'yes',
    time: new Date(0)
  }))
});

describe('availableOptions', () => {
  it('offers a direction only when a remaining game sits in a bucket that way', () => {
    const picked = game({ id: 1, minMinutes: 30, maxMinutes: 50 }); // bucket 45
    const sameBucket = candidate({ id: 2, minMinutes: 35, maxMinutes: 45 }); // bucket 45
    const longer = candidate({ id: 3, minMinutes: 50, maxMinutes: 70 }); // bucket 60
    const shorter = candidate({ id: 4, minMinutes: 10, maxMinutes: 30 }); // bucket 20

    expect(availableOptions('playtime', picked, [sameBucket, longer], PERSON)).toEqual([
      { value: 'shorter', direction: -1, fits: 0, left: 0 },
      { value: 'longer', direction: 1, fits: 1, left: 1 }
    ]);
    expect(availableOptions('playtime', picked, [sameBucket, shorter], PERSON)).toEqual([
      { value: 'shorter', direction: -1, fits: 1, left: 1 },
      { value: 'longer', direction: 1, fits: 0, left: 0 }
    ]);
    expect(availableOptions('playtime', picked, [sameBucket], PERSON)).toEqual([
      { value: 'shorter', direction: -1, fits: 0, left: 0 },
      { value: 'longer', direction: 1, fits: 0, left: 0 }
    ]);
  });

  it('counts voted games in fits but only unvoted games in left', () => {
    const picked = game({ id: 1, minMinutes: 30, maxMinutes: 50 }); // bucket 45
    const votedLonger = candidate({ id: 2, minMinutes: 50, maxMinutes: 70 }, [PERSON]); // bucket 60, already voted on
    const unvotedLonger = candidate({ id: 3, minMinutes: 50, maxMinutes: 70 }); // bucket 60, not voted on

    expect(availableOptions('playtime', picked, [votedLonger, unvotedLonger], PERSON)).toEqual([
      { value: 'shorter', direction: -1, fits: 0, left: 0 },
      { value: 'longer', direction: 1, fits: 2, left: 1 }
    ]);
  });

  it('treats a game as unvoted when only someone else has voted on it', () => {
    const picked = game({ id: 1, minMinutes: 30, maxMinutes: 50 }); // bucket 45
    const othersVote = candidate({ id: 2, minMinutes: 50, maxMinutes: 70 }, ['someone-else']); // bucket 60

    expect(availableOptions('playtime', picked, [othersVote], PERSON)).toEqual([
      { value: 'shorter', direction: -1, fits: 0, left: 0 },
      { value: 'longer', direction: 1, fits: 1, left: 1 }
    ]);
  });
});
