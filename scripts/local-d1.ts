// Finds the local dev D1 SQLite file that `pnpm dev` and Playwright use. Run db:migrate first so it exists.

import { readdir } from 'node:fs/promises';

const LOCAL_D1_DIR = '.cloudflare/state/v3/d1';

// Miniflare keeps each local D1 database as one SQLite file under LOCAL_D1_DIR, named by a hash.
// Its metadata.sqlite files are bookkeeping, not databases, so skip them.
export async function findLocalDatabaseFile(): Promise<string> {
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
