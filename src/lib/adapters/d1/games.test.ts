import { readFileSync } from 'node:fs';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { d1GameCatalog, resetGameCache } from './games';

type Statement = { all: () => Promise<{ results: unknown[] }> };

// D1 is SQLite, so run the real SQL against an in-memory database, through the few D1 calls the catalog makes.
const asD1 = (sqlite: DatabaseSync) =>
  ({
    prepare: (sql: string) => {
      const statement = (values: SQLInputValue[]) => ({
        bind: (...bound: SQLInputValue[]) => statement(bound),
        all: () => Promise.resolve({ results: sqlite.prepare(sql).all(...values) })
      });
      return statement([]);
    },
    batch: (statements: Statement[]) => Promise.all(statements.map((statement) => statement.all()))
  }) as unknown as D1Database;

const MINUTE = 60 * 1000;

describe('caching the game list', () => {
  let sqlite: DatabaseSync;
  let db: D1Database;

  const addGame = (name: string) =>
    sqlite
      .prepare(
        `INSERT INTO games (bgg_id, name, min_players, max_players, min_minutes, max_minutes, min_age)
         VALUES (1, ?, 2, 4, 60, 90, 10)`
      )
      .run(name);
  // Changes the database behind the catalog's back, as another Worker instance would.
  const renameElsewhere = (name: string) => sqlite.prepare('UPDATE games SET name = ?').run(name);
  const names = async (cacheMs?: number) =>
    (await d1GameCatalog(db, cacheMs).listGames()).map((game) => game.name);

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    resetGameCache();
    sqlite = new DatabaseSync(':memory:');
    for (const file of ['0001_create_games', '0005_create_game_traits']) {
      sqlite.exec(readFileSync(`migrations/${file}.sql`, 'utf8'));
    }
    db = asD1(sqlite);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('reuses the list for 10 minutes, then reads it again', async () => {
    addGame('Root');
    await names();
    renameElsewhere('Azul');

    vi.advanceTimersByTime(10 * MINUTE - 1);
    expect(await names()).toEqual(['Root']);

    vi.advanceTimersByTime(1);
    expect(await names()).toEqual(['Azul']);
  });

  it('always reads D1 when the cache time is 0', async () => {
    addGame('Root');
    await names();
    renameElsewhere('Azul');

    expect(await names(0)).toEqual(['Azul']);
  });

  it('never reads again when the cache time is Infinity', async () => {
    addGame('Root');
    await names(Infinity);
    renameElsewhere('Azul');

    vi.advanceTimersByTime(365 * 24 * 60 * MINUTE);
    expect(await names(Infinity)).toEqual(['Root']);
  });

  it('shows an edit right away', async () => {
    addGame('Root');
    const [game] = await d1GameCatalog(db).listGames();

    await d1GameCatalog(db).saveTraits(game.id, [{ trait: 'maxPlayers', value: '6' }]);

    expect(await d1GameCatalog(db).listGames()).toMatchObject([{ name: 'Root', maxPlayers: 6 }]);
  });

  it("doesn't keep an empty list, so a fresh seed shows up", async () => {
    expect(await names()).toEqual([]);
    addGame('Root');
    expect(await names()).toEqual(['Root']);
  });
});
