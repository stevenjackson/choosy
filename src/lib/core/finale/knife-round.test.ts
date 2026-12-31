import { describe, expect, it } from 'vitest';
import type { Move } from '../finale';
import { PICK_MS, REVEAL_MS, SETTLE_MS, replayKnifeRound } from './knife-round';

const START = 1_000_000;
const WILD = 1;
const MARS = 2;
const TREK = 3;

const move = (person: string, game: number, after: number): Move => ({
  person,
  game,
  time: START + after
});

// Four players and three games. Kit has the knife.
const everyone = ['priya', 'mo', 'jun', 'kit'];
const at = (after: number, moves: Move[] = [], players = everyone, games = [WILD, MARS, TREK]) =>
  replayKnifeRound({ games, players, knife: 'kit', moves, started: START, now: START + after });

// Two ropes on Mars, one on Trek, none on the wildcard. Mo's is the last rope on Mars.
const ropes = [move('priya', MARS, 1000), move('jun', TREK, 2000), move('mo', MARS, 3000)];

describe('replayKnifeRound', () => {
  it('starts with nobody picked and a full countdown', () => {
    expect(at(0)).toEqual({
      stage: { kind: 'picking', picked: [], msLeft: PICK_MS },
      result: null
    });
  });

  it('says who has picked, but keeps the picks secret', () => {
    expect(at(4000, ropes)).toEqual({
      stage: { kind: 'picking', picked: ['priya', 'mo', 'jun'], msLeft: PICK_MS - 4000 },
      result: null
    });
  });

  it('reveals when time runs out, then is over', () => {
    expect(at(PICK_MS - 1, ropes).stage).toEqual({
      kind: 'picking',
      picked: ['priya', 'mo', 'jun'],
      msLeft: 1
    });
    expect(at(PICK_MS, ropes).stage).toEqual({ kind: 'reveal', msLeft: REVEAL_MS });
    expect(at(PICK_MS + REVEAL_MS, ropes).stage).toEqual({ kind: 'over' });
  });

  it('reveals early once everyone has picked', () => {
    const moves = [...ropes, move('kit', MARS, 4000)];
    expect(at(4000, moves).stage).toMatchObject({ kind: 'picking', msLeft: SETTLE_MS });
    expect(at(4000 + SETTLE_MS, moves).stage).toEqual({ kind: 'reveal', msLeft: REVEAL_MS });
  });

  it('waits again when someone switches just before the early reveal', () => {
    const switched = [move('priya', WILD, 5000), ...ropes.slice(1), move('kit', MARS, 4000)];
    expect(at(5000, switched).stage).toMatchObject({ kind: 'picking', msLeft: SETTLE_MS });
  });

  it('never reveals later than the countdown', () => {
    const last = PICK_MS - 200;
    expect(at(last, [...ropes, move('kit', MARS, last)]).stage).toMatchObject({ msLeft: 200 });
  });

  it('cuts the last rope tied on, whatever order the moves arrive in', () => {
    const moves = [move('kit', MARS, 500), ...ropes].reverse();
    expect(at(PICK_MS, moves).result).toEqual({
      ropes: [
        { game: MARS, person: 'priya' },
        { game: TREK, person: 'jun' },
        { game: MARS, person: 'mo' }
      ],
      cut: { game: MARS, person: 'mo' },
      standing: [MARS, TREK],
      fallen: [WILD]
    });
  });

  it('drops a game when its only rope is cut', () => {
    expect(at(PICK_MS, [...ropes, move('kit', TREK, 4000)]).result).toMatchObject({
      cut: { game: TREK, person: 'jun' },
      standing: [MARS],
      fallen: [WILD, TREK]
    });
  });

  it('cuts nothing when the knife picks a game with no rope', () => {
    expect(at(PICK_MS, [...ropes, move('kit', WILD, 4000)]).result).toMatchObject({
      cut: null,
      standing: [MARS, TREK],
      fallen: [WILD]
    });
  });

  it('cuts nothing when the knife holder never picks', () => {
    expect(at(PICK_MS, ropes).result).toMatchObject({ cut: null, standing: [MARS, TREK] });
  });

  it('ignores a pick that came too late', () => {
    const moves = [ropes[0], move('jun', TREK, PICK_MS)];
    expect(at(PICK_MS, moves).result).toMatchObject({ standing: [MARS], fallen: [WILD, TREK] });
  });

  it('drops nothing when the only rope is cut', () => {
    const moves = [move('mo', MARS, 1000), move('kit', MARS, 2000)];
    expect(at(PICK_MS, moves, ['mo', 'kit'], [MARS, TREK]).result).toEqual({
      ropes: [{ game: MARS, person: 'mo' }],
      cut: { game: MARS, person: 'mo' },
      standing: [MARS, TREK],
      fallen: []
    });
  });

  it('drops nothing when nobody picks', () => {
    expect(at(PICK_MS).result).toEqual({
      ropes: [],
      cut: null,
      standing: [WILD, MARS, TREK],
      fallen: []
    });
  });
});
