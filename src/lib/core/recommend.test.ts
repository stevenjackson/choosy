import { describe, expect, it } from 'vitest';
import {
  traitsFor,
  makeRecommendation,
  recommendationTiers,
  type RecommendationInput
} from './recommend';
import type { GameSummary } from './game';
import type { Vote } from './votes';

const personId = 'p1';
const game = (id: number, overrides: Partial<GameSummary> = {}): GameSummary => ({
  id,
  name: `Game ${id}`,
  minPlayers: 2,
  maxPlayers: 4,
  minMinutes: 30,
  maxMinutes: 60,
  ...overrides
});
const vote = (game: number, overrides: Partial<Vote> = {}): Vote => ({
  id: `v${game}`,
  person: 'p1',
  game,
  trait: null,
  value: 'yes',
  time: new Date('2026-12-26T10:00:00Z'),
  ...overrides
});
const input = (
  games: GameSummary[],
  session = { players: 3, minutes: 60 }
): RecommendationInput => ({
  personId,
  session,
  games,
  votes: []
});
const tierIds = (value: RecommendationInput) =>
  recommendationTiers(value).map((tier) => tier.map((g) => g.id));

describe('recommendationTiers', () => {
  it('is empty when there are no games', () => {
    expect(tierIds(input([]))).toEqual([]);
  });

  it('only holds games that fit the session', () => {
    const tooManyPlayers = game(1, { minPlayers: 4, maxPlayers: 6 });
    const tooLong = game(2, { minMinutes: 90, maxMinutes: 120 });
    const fits = game(3);
    expect(tierIds(input([tooManyPlayers, tooLong, fits]))).toEqual([[3]]);
  });

  it('leaves out games the person has already voted on', () => {
    const games = [game(1), game(2), game(3)];
    expect(tierIds({ ...input(games), votes: [vote(3)] })).toEqual([[1, 2]]);
  });

  it('ignores votes that belong to someone else', () => {
    const games = [game(1), game(2), game(3)];
    expect(tierIds({ ...input(games), votes: [vote(2, { person: 'p2' })] })).toEqual([[1, 2, 3]]);
  });

  it('puts shorter games first once the person has said shorter, then the nearest misses', () => {
    const games = [
      game(1, { minMinutes: 30, maxMinutes: 50 }), // estimate 40, bucket 45
      game(2, { minMinutes: 50, maxMinutes: 70 }), // estimate 60, bucket 60: the game they said shorter on
      game(3, { minMinutes: 90, maxMinutes: 120 }), // estimate 105, bucket 120: misses by 3
      game(4, { minMinutes: 10, maxMinutes: 30 }), // estimate 20, bucket 20: shorter, misses by 0
      game(5, { minMinutes: 50, maxMinutes: 70 }) // estimate 60, bucket 60: same bucket, misses by 1
    ];
    const said = {
      ...input(games, { players: 3, minutes: 240 }),
      votes: [vote(2, { trait: 'playtime', value: 'shorter' })]
    };
    expect(tierIds(said)).toEqual([[1, 4], [5], [3]]);
  });

  it('puts games in the same bucket first once the person has said just right, then the nearest either way', () => {
    const games = [
      game(1, { minMinutes: 30, maxMinutes: 50 }), // estimate 40, bucket 45: misses by 1
      game(2, { minMinutes: 50, maxMinutes: 70 }), // estimate 60, bucket 60: the game they said just right on
      game(3, { minMinutes: 90, maxMinutes: 120 }), // estimate 105, bucket 120: misses by 2
      game(4, { minMinutes: 10, maxMinutes: 30 }), // estimate 20, bucket 20: misses by 3
      game(5, { minMinutes: 50, maxMinutes: 70 }) // estimate 60, bucket 60: same bucket, misses by 0
    ];
    const said = {
      ...input(games, { players: 3, minutes: 240 }),
      votes: [vote(2, { trait: 'playtime', value: 'just-right' })]
    };
    expect(tierIds(said)).toEqual([[5], [1], [3], [4]]);
  });

  it('puts longer games first once the person has said longer, then the nearest misses', () => {
    const games = [
      game(1, { minMinutes: 30, maxMinutes: 50 }), // estimate 40, bucket 45: the game they said longer on
      game(2, { minMinutes: 50, maxMinutes: 70 }), // estimate 60, bucket 60: longer, misses by 0
      game(3, { minMinutes: 90, maxMinutes: 120 }), // estimate 105, bucket 120: longer, misses by 0
      game(4, { minMinutes: 10, maxMinutes: 30 }) // estimate 20, bucket 20: misses by 3
    ];
    const said = {
      ...input(games, { players: 3, minutes: 240 }),
      votes: [vote(1, { trait: 'playtime', value: 'longer' })]
    };
    expect(tierIds(said)).toEqual([[2, 3], [4]]);
  });

  it('reads the latest vote by time, even when it is listed first', () => {
    const games = [
      game(1, { minMinutes: 10, maxMinutes: 30 }), // estimate 20, bucket 20
      game(2, { minMinutes: 30, maxMinutes: 50 }), // estimate 40, bucket 45: said shorter on, earlier
      game(3, { minMinutes: 50, maxMinutes: 70 }), // estimate 60, bucket 60: said longer on, later
      game(4, { minMinutes: 90, maxMinutes: 120 }) // estimate 105, bucket 120: longer than game 3
    ];
    const outOfOrder = {
      ...input(games, { players: 3, minutes: 240 }),
      votes: [
        vote(3, {
          id: 'v-longer',
          trait: 'playtime',
          value: 'longer',
          time: new Date('2026-12-26T12:00:00Z')
        }),
        vote(2, {
          id: 'v-shorter',
          trait: 'playtime',
          value: 'shorter',
          time: new Date('2026-12-26T11:00:00Z')
        })
      ]
    };
    expect(tierIds(outOfOrder)).toEqual([[4], [1]]);
  });

  it('follows the latest playtime vote even when an earlier one points the other way', () => {
    const games = [
      game(1, { minMinutes: 10, maxMinutes: 30 }), // estimate 20, bucket 20: shorter than game 2, so the earlier vote allows it
      game(2, { minMinutes: 30, maxMinutes: 50 }), // estimate 40, bucket 45: said shorter on first
      game(3, { minMinutes: 50, maxMinutes: 70 }), // estimate 60, bucket 60: said longer on last
      game(4, { minMinutes: 90, maxMinutes: 120 }) // estimate 105, bucket 120: longer than game 3, the latest vote
    ];
    const conflicting = {
      ...input(games, { players: 3, minutes: 240 }),
      votes: [
        vote(2, { id: 'v-shorter', trait: 'playtime', value: 'shorter' }),
        vote(3, { id: 'v-longer', trait: 'playtime', value: 'longer' })
      ]
    };
    expect(tierIds(conflicting)).toEqual([[4], [1]]);
  });

  it('splits games that suit the latest vote equally by their total miss', () => {
    const games = [
      game(1, { minMinutes: 80, maxMinutes: 100 }), // estimate 90, bucket 90: misses shorter by 2
      game(2, { minMinutes: 50, maxMinutes: 70 }), // estimate 60, bucket 60: said shorter on first
      game(3, { minMinutes: 30, maxMinutes: 50 }), // estimate 40, bucket 45: said longer on last
      game(4, { minMinutes: 50, maxMinutes: 70 }) // estimate 60, bucket 60: misses shorter by 1
    ];
    const answered = {
      ...input(games, { players: 3, minutes: 240 }),
      votes: [
        vote(2, { id: 'v-shorter', trait: 'playtime', value: 'shorter' }),
        vote(3, { id: 'v-longer', trait: 'playtime', value: 'longer' })
      ]
    };
    expect(tierIds(answered)).toEqual([[4], [1]]);
  });
});

describe('makeRecommendation', () => {
  it('returns null when there are no games', () => {
    expect(makeRecommendation(input([]))).toBeNull();
  });

  it('picks the game the random number lands on', () => {
    const games = [game(1), game(2), game(3)];
    expect(makeRecommendation(input(games), () => 0)?.id).toBe(1);
    expect(makeRecommendation(input(games), () => 0.5)?.id).toBe(2);
    expect(makeRecommendation(input(games), () => 0.999)?.id).toBe(3);
  });

  it('prefers the game that misses the playtime answers least when the latest vote is not a shorter or longer answer', () => {
    const games = [
      game(1, { minMinutes: 80, maxMinutes: 100 }), // estimate 90, bucket 90: one step longer than the 60 said shorter on
      game(2, { minMinutes: 50, maxMinutes: 70 }), // estimate 60, bucket 60: the game said shorter on
      game(3, { minMinutes: 30, maxMinutes: 50 }), // estimate 40, bucket 45: shorter, misses by 0
      game(4, { minMinutes: 30, maxMinutes: 50 }) // voted yes below, so it can't be picked
    ];
    const answered = {
      ...input(games, { players: 3, minutes: 240 }),
      votes: [
        vote(2, { id: 'v-shorter', trait: 'playtime', value: 'shorter' }),
        vote(4, { id: 'v-yes', value: 'yes' })
      ]
    };
    expect(makeRecommendation(answered, () => 0)?.id).toBe(3);
  });

  it('penalises a just right answer on both sides, so the nearest buckets either way win', () => {
    const games = [
      game(1, { minMinutes: 20, maxMinutes: 30 }), // estimate 25, bucket 30: 2 steps below 60
      game(2, { minMinutes: 50, maxMinutes: 70 }), // estimate 60, bucket 60: the game said just right on
      game(3, { minMinutes: 30, maxMinutes: 50 }), // estimate 40, bucket 45: 1 step below, misses by 1
      game(4, { minMinutes: 90, maxMinutes: 120 }), // estimate 105, bucket 120: 2 steps above, misses by 2
      game(5, { minMinutes: 80, maxMinutes: 100 }), // estimate 90, bucket 90: 1 step above, misses by 1
      game(6, { minMinutes: 30, maxMinutes: 50 }) // voted yes below, so it can't be picked
    ];
    const answered = {
      ...input(games, { players: 3, minutes: 240 }),
      votes: [
        vote(2, { id: 'v-just-right', trait: 'playtime', value: 'just-right' }),
        vote(6, { id: 'v-yes', value: 'yes' })
      ]
    };
    expect(makeRecommendation(answered, () => 0)?.id).toBe(3);
    expect(makeRecommendation(answered, () => 0.999)?.id).toBe(5);
  });

  it('picks from the nearest bucket when just right leaves no game in the same one', () => {
    const games = [
      game(1, { minMinutes: 10, maxMinutes: 30 }), // estimate 20, bucket 20: misses by 3
      game(2, { minMinutes: 50, maxMinutes: 70 }), // estimate 60, bucket 60: the game said just right on
      game(3, { minMinutes: 30, maxMinutes: 50 }) // estimate 40, bucket 45: misses by 1
    ];
    const answered = {
      ...input(games),
      votes: [vote(2, { trait: 'playtime', value: 'just-right' })]
    };
    expect(makeRecommendation(answered, () => 0)?.id).toBe(3);
  });

  it('ranks by team mode miss: the answered mode first, a different mode or unset (scored as free-for-all) last', () => {
    const games = [
      game(1, { teamMode: 'co-op' }), // voted co-op below, so it can't be picked
      game(2, { teamMode: 'co-op' }), // matches the answer, misses by 0
      game(3), // no team mode set, scores as free-for-all so misses by 2
      game(4, { teamMode: 'teams' }) // a different team mode, misses by 2
    ];
    const answered = {
      ...input(games),
      votes: [vote(1, { id: 'v-co-op', trait: 'teamMode', value: 'co-op' })]
    };
    expect(tierIds(answered)).toEqual([[2], [3, 4]]);
  });

  it('reads just right on team mode as the mode of the game it was tapped on', () => {
    const games = [
      game(1, { teamMode: 'co-op' }), // just right was tapped here
      game(2, { teamMode: 'free-for-all' }),
      game(3, { teamMode: 'co-op' }),
      game(4, { teamMode: 'teams' })
    ];
    const answered = {
      ...input(games),
      votes: [vote(1, { trait: 'teamMode', value: 'just-right' })]
    };
    expect(tierIds(answered)).toEqual([[3], [2, 4]]);
  });

  it('learns nothing from just right on a game that has left the catalog', () => {
    const answered = {
      ...input([game(2, { teamMode: 'co-op' }), game(3, { teamMode: 'teams' })]),
      votes: [vote(1, { trait: 'teamMode', value: 'just-right' })]
    };
    expect(tierIds(answered)).toEqual([[2, 3]]);
  });
});

describe('recommended players', () => {
  // Solo session. Game A is the one on screen, and the person tapped Longer on it at 30 min.
  const solo = { players: 1, minutes: 240 };
  const shownA = game(1, { minPlayers: 1, maxPlayers: 6, minMinutes: 25, maxMinutes: 35 }); // estimate 30, bucket 30
  const longerOnA = vote(1, { id: 'v-longer', trait: 'playtime', value: 'longer' });

  it('puts a game the session is too small for behind one that is fine, even when the latest answer favours it', () => {
    const games = [
      shownA,
      game(2, { minPlayers: 1, maxPlayers: 6, minMinutes: 50, maxMinutes: 70 }), // B: estimate 60, longer than 30, recommended 6 players
      game(3, { minPlayers: 1, maxPlayers: 4, minMinutes: 15, maxMinutes: 25 }) // C: estimate 20, shorter than 30, recommended 1 player
    ];
    const answered = { ...input(games, solo), votes: [longerOnA] };
    // B matches Longer (answer miss 0) but is 5 players short, so it only counts in the total: 0/5.
    // C is shorter than Longer (answer miss 2) and fine for one player: 2/2.
    // Latest answer comes first, so B still wins because the player miss isn't in the latest miss.
    expect(tierIds(answered)).toEqual([[2], [3]]);
  });

  it('shows the fine-for-solo game first when both games are longer and only the player count differs', () => {
    const games = [
      shownA,
      game(2, {
        minPlayers: 1,
        maxPlayers: 6,
        minMinutes: 50,
        maxMinutes: 70,
        recommendedMinPlayers: 6
      }), // B: 60 min, recommended 6
      game(3, {
        minPlayers: 1,
        maxPlayers: 4,
        minMinutes: 50,
        maxMinutes: 70,
        recommendedMinPlayers: 1
      }) // C: 60 min, recommended 1
    ];
    const answered = { ...input(games, solo), votes: [longerOnA] };
    // Both are Longer, so the answer misses 0 for each. Only the total differs: B 0/5, C 0/0.
    expect(tierIds(answered)).toEqual([[3], [2]]);
    expect(makeRecommendation(answered, () => 0)?.id).toBe(3);
  });

  it('counts a missing recommendation as no player miss', () => {
    const games = [
      shownA,
      game(2, { minPlayers: 1, maxPlayers: 6, minMinutes: 50, maxMinutes: 70 }) // B: 60 min, no recommendation set
    ];
    const answered = { ...input(games, solo), votes: [longerOnA] };
    expect(tierIds(answered)).toEqual([[2]]);
  });
});

describe('traitsFor', () => {
  it('includes a playtime trait at the estimated minutes, offering only real neighbours', () => {
    const shown = game(1, { minMinutes: 30, maxMinutes: 50 });
    const games = [shown, game(2, { minMinutes: 50, maxMinutes: 70 })];
    expect(traitsFor(shown, input(games))).toEqual([
      {
        trait: 'playtime',
        value: 40,
        options: [
          { value: 'shorter', fits: 0, left: 0 },
          { value: 'longer', fits: 1, left: 1 }
        ]
      }
    ]);
  });

  it('adds a team mode trait offering the other modes only when the game has one set', () => {
    const shown = game(1, { minMinutes: 30, maxMinutes: 50, teamMode: 'co-op' });
    const games = [shown, game(2, { teamMode: 'teams' }), game(3, { teamMode: 'teams' })];
    expect(traitsFor(shown, input(games)).filter((trait) => trait.trait === 'teamMode')).toEqual([
      {
        trait: 'teamMode',
        value: 'co-op',
        options: [
          { value: 'teams', fits: 2, left: 2 },
          { value: 'free-for-all', fits: 0, left: 0 }
        ]
      }
    ]);
    const unset = game(4, { minMinutes: 30, maxMinutes: 50 });
    expect(traitsFor(unset, input([unset])).map((trait) => trait.trait)).toEqual(['playtime']);
  });

  it('keeps the playtime trait with zero-fit options when no game is in another bucket', () => {
    const shown = game(1, { minMinutes: 30, maxMinutes: 50 });
    const games = [shown, game(2, { minMinutes: 35, maxMinutes: 45 })];
    expect(traitsFor(shown, input(games))).toEqual([
      {
        trait: 'playtime',
        value: 40,
        options: [
          { value: 'shorter', fits: 0, left: 0 },
          { value: 'longer', fits: 0, left: 0 }
        ]
      }
    ]);
  });
});
