// Load data/games.json into the D1 games table. Safe to re-run after a new BG Stats export:
// rows are keyed by bgg_id, so existing games are updated in place, never duplicated.
// Usage: CHOOSY_D1_ID=<uuid> node scripts/seed-games.ts [path/to/games.json] [--dry-run]

import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import type { Game } from '../src/lib/import/parseBgStatsExport.ts';

const DEFAULT_INPUT = 'data/games.json';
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

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const inputPath = args.find((arg) => !arg.startsWith('--')) ?? DEFAULT_INPUT;
const databaseId = process.env.CHOOSY_D1_ID;

if (!databaseId) {
  throw new Error('CHOOSY_D1_ID is not set. Run through db:seed:prod, or set it in .env.deploy.');
}

const games: Game[] = JSON.parse(await readFile(inputPath, 'utf8'));
if (!Array.isArray(games) || games.length === 0) {
  throw new Error(`${inputPath} has no games`);
}

const batch = buildBatch(games);
const cliArgs = ['d1', 'query', databaseId, '--batch', JSON.stringify(batch)];
if (dryRun) cliArgs.push('--dry-run');

const { stdout } = await promisify(execFile)('cf', cliArgs, { maxBuffer: 16 * 1024 * 1024 });
console.log(stdout);
console.log(`${dryRun ? 'Would upsert' : 'Upserted'} ${games.length} games from ${inputPath}`);
