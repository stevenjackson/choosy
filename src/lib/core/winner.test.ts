import { describe, expect, it } from 'vitest';
import type { GameSummary } from './game';
import type { GroupInput } from './input';
import { groupFit } from './matches';
import { topSixByGroupFit, winnerOf } from './winner';

const game = (id: number, name: string): GameSummary => ({
  id,
  name,
  minPlayers: 2,
  maxPlayers: 4,
  minMinutes: 60,
  maxMinutes: 60,
  complexity: 2,
  teamMode: 'co-op'
});

const games = [
  game(1, 'Azul'),
  game(2, 'Beasts'),
  game(3, 'Carcassonne'),
  game(4, 'Dominion'),
  game(5, 'Everdell'),
  game(6, 'Flash Point'),
  game(7, 'Gloomhaven'),
  game(8, 'Hanabi')
];

const input: GroupInput = { session: { players: 4, minutes: 240 }, games, votes: [] };

const idsOf = (list: GameSummary[]) => list.map((g) => g.id);

describe('topSixByGroupFit', () => {
  it('returns the six best fitting games in group fit order', () => {
    const expected = idsOf(groupFit(input).map(({ game }) => game)).slice(0, 6);
    expect(idsOf(topSixByGroupFit(input))).toEqual(expected);
    expect(topSixByGroupFit(input)).toHaveLength(6);
  });

  it('leaves out skipped games and still returns six games', () => {
    const skipped = topSixByGroupFit(input)[0];
    const result = idsOf(topSixByGroupFit(input, [skipped]));
    expect(result).toHaveLength(6);
    expect(result).not.toContain(skipped.id);
    expect(result).toEqual(
      idsOf(groupFit(input).map(({ game }) => game))
        .filter((id) => id !== skipped.id)
        .slice(0, 6)
    );
  });

  it('ignores skipped games that are not in the games', () => {
    const elsewhere = game(999, 'Not In Library');
    expect(idsOf(topSixByGroupFit(input, [elsewhere]))).toEqual(idsOf(topSixByGroupFit(input)));
  });

  it('returns every game when there are fewer than six', () => {
    const few = { ...input, games: games.slice(0, 4) };
    expect(topSixByGroupFit(few)).toHaveLength(4);
  });
});

describe('winnerOf', () => {
  it('returns the chosen game as the chosen winner, with no votes needed', () => {
    expect(winnerOf({ chosenGameId: 3 }, [], [], games)).toEqual({
      game: games[2],
      kind: 'chosen'
    });
  });

  it('returns null with no chosen game and no king of the hill', () => {
    expect(winnerOf({ chosenGameId: null }, [], [], games)).toBeNull();
  });

  it('ignores a chosen id that is not in the games', () => {
    expect(winnerOf({ chosenGameId: 999 }, [], [], games)).toBeNull();
  });
});
