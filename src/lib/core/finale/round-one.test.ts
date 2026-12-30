import { describe, expect, it } from 'vitest';
import type { Champion } from '../champion';
import type { Move } from '../finale';
import { COUNTDOWN_MS, DOOMED_MS, PAUSE_MS, replayRoundOne } from './round-one';

const START = 1_000_000;
const WILD = 1;
const MARS = 2;
const TREK = 3;

const sent = (person: string, game: number): Champion => ({
  person,
  pick: { game, kind: 'best' }
});
const easy = (person: string): Champion => ({ person, pick: null });
const move = (person: string, game: number, after: number): Move => ({
  person,
  game,
  time: START + after
});

// Three finalists: the wildcard, then Priya's and Mo's champions. Jun is easy, so Jun can save anything.
const champions = [sent('priya', MARS), sent('mo', TREK), easy('jun')];
const at = (
  after: number,
  moves: Move[] = [],
  players = champions,
  finalists = [WILD, MARS, TREK]
) => replayRoundOne({ finalists, champions: players, moves, started: START, now: START + after });

describe('replayRoundOne', () => {
  it('starts with the first finalist up and a full countdown', () => {
    expect(at(0)).toEqual({
      stage: { kind: 'up', game: WILD, canSave: ['priya', 'mo', 'jun'], msLeft: COUNTDOWN_MS },
      saved: [],
      fallen: []
    });
  });

  it('counts down while nobody saves', () => {
    expect(at(5000).stage).toMatchObject({ kind: 'up', game: WILD, msLeft: 2000 });
  });

  it('drops the game when the countdown runs out, then pauses', () => {
    expect(at(COUNTDOWN_MS)).toEqual({
      stage: { kind: 'fell', game: WILD, msLeft: PAUSE_MS },
      saved: [],
      fallen: [WILD]
    });
  });

  it('puts the next game up after the pause', () => {
    expect(at(COUNTDOWN_MS + PAUSE_MS).stage).toMatchObject({
      kind: 'up',
      game: MARS,
      msLeft: COUNTDOWN_MS
    });
  });

  it('ends the countdown as soon as someone saves', () => {
    const moves = [move('mo', WILD, 3000)];
    expect(at(3500, moves)).toEqual({
      stage: { kind: 'saved', game: WILD, person: 'mo', msLeft: PAUSE_MS - 500 },
      saved: [{ game: WILD, person: 'mo' }],
      fallen: []
    });
    expect(at(3000 + PAUSE_MS, moves).stage).toMatchObject({ kind: 'up', game: MARS });
  });

  it('leaves out people who used their save, and the only person who sent the game', () => {
    const stage = at(3000 + PAUSE_MS, [move('mo', WILD, 3000)]).stage;
    expect(stage).toMatchObject({ kind: 'up', game: MARS, canSave: ['jun'] });
  });

  it('lets anyone who sent a game save it when two people sent it', () => {
    const both = [sent('priya', MARS), sent('mo', MARS)];
    expect(at(0, [], both, [MARS, WILD]).stage).toMatchObject({ canSave: ['priya', 'mo'] });
  });

  it('shows a game nobody can save for a moment, then drops it', () => {
    const alone = [sent('priya', MARS)];
    const stageAt = (after: number) => at(after, [], alone, [MARS, WILD, TREK]).stage;

    expect(stageAt(0)).toEqual({ kind: 'up', game: MARS, canSave: [], msLeft: DOOMED_MS });
    expect(stageAt(DOOMED_MS)).toEqual({ kind: 'fell', game: MARS, msLeft: PAUSE_MS });
  });

  it('ignores a save that came too late', () => {
    expect(at(COUNTDOWN_MS, [move('mo', WILD, COUNTDOWN_MS)]).fallen).toEqual([WILD]);
  });

  it('ends early when only one game has not fallen', () => {
    const twoFalls = 2 * (COUNTDOWN_MS + PAUSE_MS);
    expect(at(twoFalls)).toEqual({ stage: { kind: 'over' }, saved: [], fallen: [WILD, MARS] });
  });

  it('is over with several saved once every finalist has been up', () => {
    const second = 1000 + PAUSE_MS;
    const third = second + 1000 + PAUSE_MS;
    const moves = [
      move('mo', WILD, 1000),
      move('jun', MARS, second + 1000),
      move('priya', TREK, third + 1000)
    ];
    expect(at(third + 1000 + PAUSE_MS, moves)).toEqual({
      stage: { kind: 'over' },
      saved: [
        { game: WILD, person: 'mo' },
        { game: MARS, person: 'jun' },
        { game: TREK, person: 'priya' }
      ],
      fallen: []
    });
  });
});
