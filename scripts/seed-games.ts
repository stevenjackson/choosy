// Load data/games.json into the games table. Safe to re-run after a new BG Stats export:
// rows are keyed by bgg_id, so existing games are updated in place, never duplicated.
// Remote: CHOOSY_D1_ID=<uuid> node scripts/seed-games.ts [path/to/games.json] [--dry-run]
// Local:  node scripts/seed-games.ts --local [path/to/games.json]
//         Writes to the local D1 SQLite file that `pnpm dev` and Playwright use. Run db:migrate first.

import { execFile } from 'node:child_process';
import { readdir, readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { promisify } from 'node:util';
import type { Game } from '../src/lib/import/parseBgStatsExport.ts';

const DEFAULT_INPUT = 'data/games.json';
const LOCAL_D1_DIR = '.cloudflare/state/v3/d1';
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

// Miniflare keeps each local D1 database as one SQLite file under LOCAL_D1_DIR, named by a hash.
// Its metadata.sqlite files are bookkeeping, not databases, so skip them.
async function findLocalDatabaseFile(): Promise<string> {
  const paths = (await readdir(LOCAL_D1_DIR, { recursive: true }).catch(() => [])).filter(
    (path) => path.endsWith('.sqlite') && !path.endsWith('metadata.sqlite')
  );
  if (paths.length !== 1) {
    throw new Error(
      `Expected one local D1 database under ${LOCAL_D1_DIR}, found ${paths.length}. Run pnpm db:migrate first.`
    );
  }
  return `${LOCAL_D1_DIR}/${paths[0]}`;
}

async function seedLocal(games: Game[]) {
  const db = new DatabaseSync(await findLocalDatabaseFile());
  try {
    const hasTable = db
      .prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'games'`)
      .get();
    if (!hasTable) throw new Error('No games table in local D1. Run pnpm db:migrate first.');

    const upsert = db.prepare(UPSERT);
    db.exec('BEGIN');
    try {
      for (const { params } of buildBatch(games)) upsert.run(...params);
      db.exec('COMMIT');
    } catch (cause) {
      db.exec('ROLLBACK');
      throw cause;
    }
  } finally {
    db.close();
  }
}

async function seedRemote(games: Game[], databaseId: string, dryRun: boolean) {
  const batch = buildBatch(games);
  const cliArgs = ['d1', 'query', databaseId, '--batch', JSON.stringify(batch)];
  if (dryRun) cliArgs.push('--dry-run');

  const { stdout } = await promisify(execFile)('cf', cliArgs, { maxBuffer: 16 * 1024 * 1024 });
  console.log(stdout);
}

const args = process.argv.slice(2);
const local = args.includes('--local');
const dryRun = args.includes('--dry-run');
const inputPath = args.find((arg) => !arg.startsWith('--')) ?? DEFAULT_INPUT;

const games = JSON.parse(await readFile(inputPath, 'utf8')) as Game[];
if (!Array.isArray(games) || games.length === 0) {
  throw new Error(`${inputPath} has no games`);
}

if (local) {
  await seedLocal(games);
  console.log(`Seeded ${games.length} games into local D1 from ${inputPath}`);
} else {
  const databaseId = process.env.CHOOSY_D1_ID;
  if (!databaseId) {
    throw new Error('CHOOSY_D1_ID is not set. Run through db:seed:prod, or set it in .env.deploy.');
  }
  await seedRemote(games, databaseId, dryRun);
  console.log(`${dryRun ? 'Would upsert' : 'Upserted'} ${games.length} games from ${inputPath}`);
}
