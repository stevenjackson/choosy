import { describe, expect, it } from 'vitest';
import { cardCount, gameVotes, personVotes, type Vote } from './votes';

const ME = 'p1';
const OTHER = 'p2';

const vote = (overrides: Partial<Vote> = {}): Vote => ({
  id: 'v',
  person: ME,
  game: 1,
  trait: null,
  value: 'yes',
  time: new Date(0),
  ...overrides
});

describe('personVotes', () => {
  it('keeps only this person’s votes, in order', () => {
    const first = vote({ id: 'a' });
    const theirs = vote({ id: 'b', person: OTHER });
    const second = vote({ id: 'c' });
    expect(personVotes([first, theirs, second], ME)).toEqual([first, second]);
  });

  it('is empty when the person has not voted', () => {
    expect(personVotes([vote({ person: OTHER })], ME)).toEqual([]);
  });

  it('is empty with no votes', () => {
    expect(personVotes([], ME)).toEqual([]);
  });
});

describe('gameVotes', () => {
  it('keeps only votes on this game, from everyone', () => {
    const mine = vote({ id: 'a', game: 1 });
    const theirs = vote({ id: 'b', game: 1, person: OTHER });
    const elsewhere = vote({ id: 'c', game: 2 });
    expect(gameVotes([mine, elsewhere, theirs], 1)).toEqual([mine, theirs]);
  });

  it('is empty when nobody has voted on the game', () => {
    expect(gameVotes([vote({ game: 2 })], 1)).toEqual([]);
  });
});

describe('cardCount', () => {
  it('counts yes, nope and direction votes as cards', () => {
    const votes = [
      vote({ value: 'yes' }),
      vote({ value: 'no' }),
      vote({ trait: 'playtime', value: 'shorter' })
    ];
    expect(cardCount(votes, ME)).toBe(3);
  });

  it('does not count just right as a card', () => {
    const justRight = vote({ trait: 'playtime', value: 'just-right' });
    expect(cardCount([justRight, justRight], ME)).toBe(0);
    expect(cardCount([vote(), justRight], ME)).toBe(1);
  });

  it('only counts this person’s cards', () => {
    expect(cardCount([vote(), vote({ person: OTHER })], ME)).toBe(1);
  });

  it('is zero with no votes', () => {
    expect(cardCount([], ME)).toBe(0);
  });
});
