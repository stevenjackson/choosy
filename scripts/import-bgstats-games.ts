// One-off import: BG Stats export -> data/games.json
// Usage: node scripts/import-bgstats-games.ts [path/to/BGStatsExport.json]

import { readFile, writeFile } from 'node:fs/promises';
import { parseBgStatsExport, type RawGame } from '../src/lib/import/parseBgStatsExport.ts';

const DEFAULT_INPUT = 'data/private/bgstats/BGStatsExport-2026-12-24.json';
const OUTPUT = 'data/games.json';

const inputPath = process.argv[2] ?? DEFAULT_INPUT;

const exportFile = JSON.parse(await readFile(inputPath, 'utf8')) as { games?: RawGame[] };
const games = parseBgStatsExport(exportFile);

await writeFile(OUTPUT, JSON.stringify(games, null, 2) + '\n');

console.log(`Wrote ${games.length} games to ${OUTPUT}`);
