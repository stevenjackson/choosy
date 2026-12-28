// Load data/games.json into the games table, then data/traits.json into the game_traits table.
// Safe to re-run after a new BG Stats export or a new traits export: rows are keyed by bgg_id (games)
// and by (game, trait) (game_traits), so existing rows are updated in place, never duplicated.
// Traits refer to games by bgg_id, so every trait must belong to a game in the games file.
// A missing traits.json is skipped with a message. Traits in the DB but not in the file are left alone.
// Remote: CHOOSY_D1_ID=<uuid> node scripts/seed-games.ts [path/to/games.json] [--dry-run]
// Local:  node scripts/seed-games.ts --local [path/to/games.json]
//         Writes to the local D1 SQLite file that `pnpm dev` and Playwright use. Run db:migrate first.

import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { promisify } from 'node:util';
import type { Game } from '../src/lib/import/parseBgStatsExport.ts';
import { findLocalDatabaseFile } from './local-d1.ts';

const DEFAULT_INPUT = 'data/games.json';
const TRAITS_INPUT = 'data/traits.json';
const UPSERT = `
INSERT INTO games (bgg_id, name, min_players, max_players, min_minutes, max_minutes, min_age)
VALUES (?, ?, ?, ?, ?, ?, ?)
ON CONFLICT (bgg_id) DO UPDATE SET
  name = excluded.name,
  min_players = excluded.min_players,
  max_players = excluded.max_players,
  min_minutes = excluded.min_minutes,
  max_minutes = excluded.max_minutes,
  min_age = excluded.min_age`;
// Looks up the internal game id from bgg_id, so the traits file never needs to know it.
const TRAIT_UPSERT = `
INSERT INTO game_traits (game, trait, value)
SELECT id, ?, ? FROM games WHERE bgg_id = ?
ON CONFLICT (game, trait) DO UPDATE SET value = excluded.value`;

// One row of data/traits.json, as written by scripts/export-traits.ts.
export type TraitRow = { bgg_id: number; trait: string; value: string };

// One statement per game, sent as a batch so D1 runs them in a single transaction.
export function buildBatch(games: Game[]) {
  return games.map((game) => ({
    sql: UPSERT,
    params: [
      String(game.bggId),
      game.name,
      String(game.minPlayers),
      String(game.maxPlayers),
      String(game.minMinutes),
      String(game.maxMinutes),
      String(game.minAge)
    ]
  }));
}

// Same transaction as the games batch, so a failed trait row rolls back the whole seed.
export function buildTraitBatch(traits: TraitRow[]) {
  return traits.map((trait) => ({
    sql: TRAIT_UPSERT,
    params: [trait.trait, trait.value, String(trait.bgg_id)]
  }));
}

function checkTraitsBelongToGames(traits: TraitRow[], games: Game[]) {
  const gameIds = new Set(games.map((game) => game.bggId));
  const orphans = traits.filter((trait) => !gameIds.has(trait.bgg_id));
  if (orphans.length > 0) {
    const ids = [...new Set(orphans.map((trait) => trait.bgg_id))].join(', ');
    throw new Error(`traits.json has traits for bgg_ids not in the games file: ${ids}`);
  }
}

async function seedLocal(games: Game[], traits: TraitRow[]) {
  const db = new DatabaseSync(await findLocalDatabaseFile());
  try {
    const hasTable = db
      .prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'games'`)
      .get();
    if (!hasTable) throw new Error('No games table in local D1. Run pnpm db:migrate first.');

    const upsert = db.prepare(UPSERT);
    const traitUpsert = db.prepare(TRAIT_UPSERT);
    db.exec('BEGIN');
    try {
      for (const { params } of buildBatch(games)) upsert.run(...params);
      for (const { params } of buildTraitBatch(traits)) traitUpsert.run(...params);
      db.exec('COMMIT');
    } catch (cause) {
      db.exec('ROLLBACK');
      throw cause;
    }
  } finally {
    db.close();
  }
}

async function seedRemote(games: Game[], traits: TraitRow[], databaseId: string, dryRun: boolean) {
  const batch = [...buildBatch(games), ...buildTraitBatch(traits)];
  const cliArgs = ['d1', 'query', databaseId, '--batch', JSON.stringify(batch)];
  if (dryRun) cliArgs.push('--dry-run');

  const { stdout } = await promisify(execFile)('cf', cliArgs, { maxBuffer: 16 * 1024 * 1024 });
  console.log(stdout);
}

async function readTraits(): Promise<TraitRow[]> {
  try {
    return JSON.parse(await readFile(TRAITS_INPUT, 'utf8')) as TraitRow[];
  } catch (cause) {
    if ((cause as NodeJS.ErrnoException).code === 'ENOENT') {
      console.log(`No ${TRAITS_INPUT}, skipping traits`);
      return [];
    }
    throw cause;
  }
}

const args = process.argv.slice(2);
const local = args.includes('--local');
const dryRun = args.includes('--dry-run');
const inputPath = args.find((arg) => !arg.startsWith('--')) ?? DEFAULT_INPUT;

const games = JSON.parse(await readFile(inputPath, 'utf8')) as Game[];
if (!Array.isArray(games) || games.length === 0) {
  throw new Error(`${inputPath} has no games`);
}
const traits = await readTraits();
checkTraitsBelongToGames(traits, games);

if (local) {
  await seedLocal(games, traits);
  console.log(
    `Seeded ${games.length} games and ${traits.length} traits into local D1 from ${inputPath}`
  );
} else {
  const databaseId = process.env.CHOOSY_D1_ID;
  if (!databaseId) {
    throw new Error('CHOOSY_D1_ID is not set. Run through db:seed:prod, or set it in .env.deploy.');
  }
  await seedRemote(games, traits, databaseId, dryRun);
  console.log(
    `${dryRun ? 'Would upsert' : 'Upserted'} ${games.length} games and ${traits.length} traits from ${inputPath}`
  );
}
