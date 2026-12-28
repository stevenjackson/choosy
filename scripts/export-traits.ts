// Export the game_traits table as JSON. Each row's internal game id is replaced by the game's bgg_id,
// so the output matches the BGG ids in data/games.json and survives a re-import.
// Output: [{ "bgg_id": 123, "trait": "max_players", "value": "6" }, ...], sorted by bgg_id then trait.
// Remote: CHOOSY_D1_ID=<uuid> node scripts/export-traits.ts > traits.json
// Local:  node scripts/export-traits.ts --local > traits.json
//         Reads the local D1 SQLite file that `pnpm dev` and Playwright use. Run db:migrate first.

import { execFile } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { promisify } from 'node:util';
import { findLocalDatabaseFile } from './local-d1.ts';

const QUERY = `
SELECT games.bgg_id AS bgg_id, game_traits.trait AS trait, game_traits.value AS value
FROM game_traits
JOIN games ON games.id = game_traits.game
ORDER BY games.bgg_id, game_traits.trait`;

interface TraitRow {
  bgg_id: number;
  trait: string;
  value: string;
}

async function readLocal(): Promise<TraitRow[]> {
  const db = new DatabaseSync(await findLocalDatabaseFile());
  try {
    return db.prepare(QUERY).all() as unknown as TraitRow[];
  } finally {
    db.close();
  }
}

// `cf d1 query` returns D1's statement results: an array with one entry per statement, each holding `results`.
async function readRemote(databaseId: string): Promise<TraitRow[]> {
  const { stdout } = await promisify(execFile)('cf', ['d1', 'query', databaseId, '--sql', QUERY], {
    maxBuffer: 64 * 1024 * 1024
  });
  const statements = JSON.parse(stdout) as { results?: TraitRow[] }[];
  if (!Array.isArray(statements))
    throw new Error(`Unexpected output from cf d1 query: ${stdout.slice(0, 200)}`);
  return statements.flatMap((statement) => statement.results ?? []);
}

const local = process.argv.includes('--local');
const rows = local ? await readLocal() : await readRemote(requireDatabaseId());

console.log(JSON.stringify(rows, null, 2));
console.error(`Exported ${rows.length} trait rows from ${local ? 'local' : 'remote'} D1`);

function requireDatabaseId(): string {
  const databaseId = process.env.CHOOSY_D1_ID;
  if (!databaseId)
    throw new Error('CHOOSY_D1_ID is not set. Set it in .env.deploy, or pass --local.');
  return databaseId;
}
