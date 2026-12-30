import type { Champion } from '#lib/core/champion';
import type { Move } from '#lib/core/finale';

// How long a game stays up waiting for a save, and the pause after it for the "saved" or "fell" animation.
// These are rules, not styling: every phone's timing is worked out from them.
export const COUNTDOWN_MS = 7000;
export const PAUSE_MS = 1500;
// How long a game stays up when nobody can save it: just long enough to read.
export const DOOMED_MS = 1500;

export type RoundOneInput = {
  // Every finalist's game id, in position order.
  finalists: number[];
  // Everyone who is playing, including people who sent no champion.
  champions: Champion[];
  // Round 1 moves only.
  moves: Move[];
  started: number;
  now: number;
};

// What is happening right now. msLeft is how long until the next thing happens.
export type RoundOneStage =
  // On the trapdoor. canSave lists the people who could save it. Empty means it's about to fall.
  | { kind: 'up'; game: number; canSave: string[]; msLeft: number }
  | { kind: 'saved'; game: number; person: string; msLeft: number }
  | { kind: 'fell'; game: number; msLeft: number }
  | { kind: 'over' };

export type RoundOne = {
  stage: RoundOneStage;
  saved: { game: number; person: string }[];
  fallen: number[];
};

// Replays round 1 from its start up to now. Nothing about the result is stored, so the same input always gives the same answer.
// A game with a move in time was saved. Otherwise it falls when its countdown ends, or after a short look if nobody could save it.
// The round is over when every finalist has been up, or sooner if only one hasn't fallen.
export function replayRoundOne(input: RoundOneInput): RoundOne {
  const { finalists, champions, moves, started, now } = input;
  const saved: RoundOne['saved'] = [];
  const fallen: number[] = [];
  let up = started;

  for (const game of finalists) {
    if (fallen.length === finalists.length - 1) break;

    const canSave = saversOf(game, champions, saved);
    const deadline = up + (canSave.length > 0 ? COUNTDOWN_MS : DOOMED_MS);
    const save = moves.find(
      (move) => move.game === game && move.time >= up && move.time < deadline && move.time <= now
    );

    const end = save?.time ?? deadline;
    if (!save && now < end) {
      return { stage: { kind: 'up', game, canSave, msLeft: end - now }, saved, fallen };
    }

    if (save) saved.push({ game, person: save.person });
    else fallen.push(game);

    up = end + PAUSE_MS;
    if (now < up) {
      const msLeft = up - now;
      const stage: RoundOneStage = save
        ? { kind: 'saved', game, person: save.person, msLeft }
        : { kind: 'fell', game, msLeft };
      return { stage, saved, fallen };
    }
  }

  return { stage: { kind: 'over' }, saved, fallen };
}

// Who could save this game: anyone with their save left, unless they are the only one who sent it.
function saversOf(game: number, champions: Champion[], saved: RoundOne['saved']): string[] {
  const senders = champions.filter(({ pick }) => pick?.game === game);
  return champions
    .map(({ person }) => person)
    .filter((person) => !saved.some((save) => save.person === person))
    .filter((person) => !(senders.length === 1 && senders[0].person === person));
}
