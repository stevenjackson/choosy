import type { Champion } from './champion';
import type { GameSummary } from './game';
import { groupFit } from './matches';
import type { GroupInput } from './input';
import type { Vote } from './votes';
import { voters, type Voter } from './voters';

// One row on the finale page: one game. id is the game id, so it is unique.
// senders are the person ids who sent it, in the order they picked it. Empty for the extras.
// source says where the row came from. The server turns this into the label people see.
export type FinaleRow = {
  id: number;
  gameName: string;
  senders: string[];
  source: Finalist['source'];
};

// The game a person chose in a finale round. time is milliseconds since epoch.
export type Move = { person: string; game: number; time: number };

export type Finalist = { game: number; source: 'champion' | 'wildcard' | 'house' };

// A round that has started. knife is the person id of whoever holds it, or null in round 1, the trapdoor.
// It's a secret, so a round must never be sent to a phone.
export type Round = { started: number; knife: string | null; moves: Move[] };

// A finale that has started, with everything needed to replay it.
export type Finale = {
  finalists: Finalist[]; // in position order
  rounds: Round[]; // in order: the trapdoor, then any knife rounds. Never empty
};

// Each champion counts as a yes on its game, so the group fit sees what the group chose.
// "I'm easy" adds nothing. A person who already has a yes or no on their champion isn't counted twice.
// Not stored: these exist only for the calculation. Time doesn't affect fit, so it is fixed.
export function championVotes(champions: Champion[], votes: Vote[]): Vote[] {
  return champions.flatMap(({ person, pick }) => {
    if (!pick) return [];
    const alreadyVoted = votes.some(
      (vote) => vote.person === person && vote.game === pick.game && vote.trait === null
    );
    if (alreadyVoted) return [];
    return [
      {
        id: `champion-${person}-${pick.game}`,
        person,
        game: pick.game,
        trait: null,
        value: 'yes',
        time: new Date(0)
      }
    ];
  });
}

// The wildcard: the highest group fit among games nobody has voted on. Null when every game has a vote.
// Champions count as votes once the caller adds them to input.votes, so a champion is never the wildcard.
export function wildcard(input: GroupInput): GameSummary | null {
  const voted = new Set(input.votes.map((vote) => vote.game));
  return groupFit(input).find(({ game }) => !voted.has(game.id))?.game ?? null;
}

// The house pick: the highest group fit among games not in exclude. The caller passes the champion
// games and the wildcard, so the house never repeats a game the group already has. Null when none is left.
export function housePick(input: GroupInput, exclude: number[]): GameSummary | null {
  const hidden = new Set(exclude);
  return groupFit(input).find(({ game }) => !hidden.has(game.id))?.game ?? null;
}

// Every row the finale shows: the champion games, then the wildcard and the house pick when they exist.
// The wildcard and house pick use the group fit with champions counted as yes votes.
export function lineup(input: GroupInput, champions: Champion[]): FinaleRow[] {
  const full = { ...input, votes: [...input.votes, ...championVotes(champions, input.votes)] };
  const rows = revealChampions(champions, input.games);

  const won = wildcard(full);
  const sent = champions.flatMap(({ pick }) => (pick ? [pick.game] : []));
  const house = housePick(full, won ? [...sent, won.id] : sent);

  const extras: FinaleRow[] = [];
  if (won) extras.push({ id: won.id, gameName: won.name, senders: [], source: 'wildcard' });
  if (house) extras.push({ id: house.id, gameName: house.name, senders: [], source: 'house' });
  return [...rows, ...extras];
}

// The order games come up in round 1: the wildcard, then lowest group fit first.
export function trapdoorOrder(rows: FinaleRow[], input: GroupInput): FinaleRow[] {
  const fit = new Map(groupFit(input).map(({ game, score }) => [game.id, score]));
  const wildcardRows = rows.filter((row) => row.source === 'wildcard');
  const rest = rows.filter((row) => row.source !== 'wildcard');
  const lowestFirst = [...rest].sort((a, b) => fit.get(a.id)! - fit.get(b.id)!);
  return [...wildcardRows, ...lowestFirst];
}

// The finalists in trapdoor order, ready to save when round 1 starts. Fit counts the champions as yes votes, the same as lineup.
export function finalists(input: GroupInput, champions: Champion[]): FinaleRow[] {
  const counted = { ...input, votes: [...input.votes, ...championVotes(champions, input.votes)] };
  return trapdoorOrder(lineup(input, champions), counted);
}

// The rows for a finale that has started, in position order. Built from the saved finalists, so late votes can't change them.
// A game that has left the catalog has no row.
export function finalistRows(
  saved: Finalist[],
  champions: Champion[],
  games: GameSummary[]
): FinaleRow[] {
  const names = new Map(games.map((game) => [game.id, game.name]));
  return saved.flatMap(({ game, source }) => {
    const gameName = names.get(game);
    if (gameName === undefined) return [];
    const senders = champions.filter(({ pick }) => pick?.game === game).map(({ person }) => person);
    return [{ id: game, gameName, senders, source }];
  });
}

// One row per game that was sent, in the order the games were first sent. "I'm easy" people have no row.
// A game that has left the catalog has no row.
export function revealChampions(champions: Champion[], games: GameSummary[]): FinaleRow[] {
  const gamesById = new Map(games.map((game) => [game.id, game]));
  const byGame = new Map<number, { game: GameSummary; senders: string[] }>();

  for (const { person, pick } of champions) {
    if (!pick) continue;
    const game = gamesById.get(pick.game);
    if (!game) continue;
    const entry = byGame.get(game.id) ?? { game, senders: [] };
    entry.senders.push(person);
    byGame.set(game.id, entry);
  }

  return [...byGame.values()].map(({ game, senders }) => ({
    id: game.id,
    gameName: game.name,
    senders,
    source: 'champion'
  }));
}

// The voters who haven't picked a champion yet. Same order as voters().
export function waitingVoters(
  votes: Vote[],
  champions: { person: string }[],
  names: Map<string, string>
): Voter[] {
  const chosen = new Set(champions.map((champion) => champion.person));
  return voters(votes, names).filter((voter) => !chosen.has(voter.id));
}
