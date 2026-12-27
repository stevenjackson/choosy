import type { GameSummary } from './game';
import type { PlaytimeOption } from './traits/playtime';



export const TRAITS = {
  playtime: {
    kind: 'playtime',
    value: ['shorter', 'longer']
  },
  teamMode: {
    kind: 'choice',
    label: 'Team Mode',
    values: ['co-op', 'teams', 'free-for-all'],
    missPenalty: 2
  }
  //meanness: { kind: 'scale', label: 'Meanness', values: ['gentle', 'mild', 'pointed', 'mean', 'brutal'] },
  //deckBuilding: { kind: 'flag', label: 'Deck building' }
} as const;



// A direction offered for a trait
// fits counts games that fit the session.
// left counts the unvoted ones.
// direction is -1 for a lower bucket (shorter) and 1 for a higher one (longer). Choices have no order, so they leave it out.
export type TraitDirection<V extends string = string> = {
  value: V;
  direction?: -1 | 1;
  fits: number;
  left: number;
};

export type TraitPrompt =
  | { trait: 'playtime'; value: number; options: TraitDirection<PlaytimeOption>[] }
  | { trait: 'teamMode'; value: TeamMode; options: TraitDirection<TeamMode>[] };

export type TraitName = TraitPrompt['trait'];

// One answer a person can give about a trait. matches says whether a game lies in that answer.
export type TraitOption = {
  value: string;
  direction?: -1 | 1;
  matches: (game: GameSummary) => boolean;
};

export type TeamMode = 'co-op' | 'free-for-all' | 'teams';

// export const promptFor(game: GameSummary, trait: keyof TRAITS) {
//   return {
//    trait: trait,
//    value: game[trait],
//    options: availableOptions<>('teamMode', game, pool, input.personId)
//   }
// }