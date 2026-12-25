// Open the local dev D1 SQLite file in the sqlite3 shell. Same file that `pnpm dev` and seed-games --local use.
// Usage: pnpm db:console                 (interactive shell)
//        pnpm db:console "SELECT ..."    (run one statement and exit)
// Run db:migrate first so the tables exist.

import { spawn } from 'node:child_process';
import { findLocalDatabaseFile } from './local-d1.ts';

const file = await findLocalDatabaseFile();
const child = spawn('sqlite3', [file, ...process.argv.slice(2)], { stdio: 'inherit' });
child.on('exit', (code) => process.exit(code ?? 1));
