import { describe, expect, it } from 'vitest';
import type { Champion } from '../champion';
import type { Finale, Move, Round } from '../finale';
import { PICK_MS, REVEAL_MS } from './knife-round';
import { replayFinale } from './replay';
import { COUNTDOWN_MS, PAUSE_MS } from './round-one';

const WILD = 1;
const MARS = 2;
const TREK = 3;
const AZUL = 4;

const move = (person: string, game: number, time: number): Move => ({ person, game, time });

// Everyone is easy, so anyone can save anything. Kit always has the knife.
const champions: Champion[] = ['priya', 'mo', 'jun', 'kit'].map((person) => ({
  person,
  pick: null
}));
const finalists: Finale['finalists'] = [
  { game: WILD, source: 'wildcard' },
  { game: MARS, source: 'champion' },
  { game: TREK, source: 'champion' },
  { game: AZUL, source: 'house' }
];

// The first three games are saved as soon as they're up. Nobody saves Azul.
const trapdoor: Round = {
  started: 0,
  knife: null,
  moves: [move('priya', WILD, 0), move('mo', MARS, PAUSE_MS), move('jun', TREK, 2 * PAUSE_MS)]
};
const TRAPDOOR_OVER = 4 * PAUSE_MS + COUNTDOWN_MS;

// Knife rounds start well apart. Each pick is a person and a game, and they arrive in the order given.
const ROUND_2 = 100_000;
const ROUND_3 = 200_000;
const ROUND_4 = 300_000;
const KNIFE_ROUND_MS = PICK_MS + REVEAL_MS;
const knifeRound = (started: number, picks: [string, number][] = []): Round => ({
  started,
  knife: 'kit',
  moves: picks.map(([person, game], index) => move(person, game, started + index))
});

// Ropes on the wildcard and Mars, so Trek falls.
const trekFalls = knifeRound(ROUND_2, [
  ['priya', WILD],
  ['mo', MARS]
]);

const at = (now: number, ...knifeRounds: Round[]) =>
  replayFinale({ finalists, rounds: [trapdoor, ...knifeRounds] }, champions, now);

describe('replayFinale', () => {
  it('waits while the trapdoor is running', () => {
    expect(at(TRAPDOOR_OVER - 1)).toMatchObject({
      roundOne: { stage: { kind: 'fell', game: AZUL } },
      knifeRound: null,
      next: { kind: 'wait' }
    });
  });

  it('goes to round 2 when several games were saved', () => {
    expect(at(TRAPDOOR_OVER)).toMatchObject({
      standing: [WILD, MARS, TREK],
      fallen: [AZUL],
      next: { kind: 'next-round', round: 2 }
    });
  });

  it('has a winner after the trapdoor when one game is left', () => {
    const nobodySaves: Finale = { finalists, rounds: [{ ...trapdoor, moves: [] }] };
    expect(replayFinale(nobodySaves, champions, ROUND_2)).toMatchObject({
      standing: [AZUL],
      fallen: [WILD, MARS, TREK],
      next: { kind: 'winner', game: AZUL }
    });
  });

  it('keeps every game standing while people pick', () => {
    expect(at(ROUND_2 + PICK_MS - 1, trekFalls)).toMatchObject({
      knifeRound: { stage: { kind: 'picking' }, result: null },
      standing: [WILD, MARS, TREK],
      fallen: [AZUL],
      next: { kind: 'wait' }
    });
  });

  it('drops games when the reveal starts, but waits for it to end', () => {
    expect(at(ROUND_2 + PICK_MS, trekFalls)).toMatchObject({
      knifeRound: { stage: { kind: 'reveal' } },
      standing: [WILD, MARS],
      fallen: [AZUL, TREK],
      next: { kind: 'wait' }
    });
  });

  it('goes to another round when it is still tied', () => {
    expect(at(ROUND_2 + KNIFE_ROUND_MS, trekFalls).next).toEqual({ kind: 'next-round', round: 3 });
  });

  it('has a winner after a knife round leaves one game', () => {
    const marsHolds = knifeRound(ROUND_3, [['priya', MARS]]);
    expect(at(ROUND_3 + KNIFE_ROUND_MS, trekFalls, marsHolds)).toMatchObject({
      standing: [MARS],
      fallen: [AZUL, TREK, WILD],
      next: { kind: 'winner', game: MARS }
    });
  });

  it("doesn't bring back a game that fell in an earlier round", () => {
    const onTrek = knifeRound(ROUND_3, [
      ['priya', TREK],
      ['mo', MARS]
    ]);
    expect(at(ROUND_3 + KNIFE_ROUND_MS, trekFalls, onTrek)).toMatchObject({
      standing: [MARS],
      fallen: [AZUL, TREK, WILD]
    });
  });

  it('goes to contenders when it is still tied after round 4', () => {
    const rounds = [trekFalls, knifeRound(ROUND_3), knifeRound(ROUND_4)];
    expect(at(ROUND_4 + KNIFE_ROUND_MS - 1, ...rounds).next).toEqual({ kind: 'wait' });
    expect(at(ROUND_4 + KNIFE_ROUND_MS, ...rounds)).toMatchObject({
      standing: [WILD, MARS],
      fallen: [AZUL, TREK],
      next: { kind: 'contenders' }
    });
  });

  it('can still have a winner in round 4', () => {
    const rounds = [trekFalls, knifeRound(ROUND_3), knifeRound(ROUND_4, [['mo', WILD]])];
    expect(at(ROUND_4 + KNIFE_ROUND_MS, ...rounds).next).toEqual({ kind: 'winner', game: WILD });
  });
});
