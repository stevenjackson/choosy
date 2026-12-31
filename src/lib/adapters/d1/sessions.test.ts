import { readFileSync } from 'node:fs';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import { d1SessionStore } from './sessions';

// D1 is SQLite, so run the real SQL against an in-memory database, through the few D1 calls the store makes.
const asD1 = (sqlite: DatabaseSync) =>
  ({
    prepare: (sql: string) => {
      const statement = (values: SQLInputValue[]) => ({
        bind: (...bound: SQLInputValue[]) => statement(bound),
        run: () => Promise.resolve(sqlite.prepare(sql).run(...values)),
        first: () => Promise.resolve(sqlite.prepare(sql).get(...values) ?? null)
      });
      return statement([]);
    }
  }) as unknown as D1Database;

const setup = { players: 4, minutes: 60 };

describe('starting a session', () => {
  let sqlite: DatabaseSync;
  let store: ReturnType<typeof d1SessionStore>;

  const count = () => sqlite.prepare('SELECT COUNT(*) AS n FROM sessions').get()?.n;
  const add = (id: string, age: string) =>
    sqlite
      .prepare(
        "INSERT INTO sessions (id, players, minutes, created_at) VALUES (?, 2, 30, datetime('now', ?))"
      )
      .run(id, age);

  beforeEach(() => {
    sqlite = new DatabaseSync(':memory:');
    sqlite.exec('CREATE TABLE games (id INTEGER PRIMARY KEY)');
    for (const file of [
      '0002_create_sessions',
      '0011_add_session_chosen_game',
      '0012_add_session_filters'
    ]) {
      sqlite.exec(readFileSync(`migrations/${file}.sql`, 'utf8'));
    }
    store = d1SessionStore(asD1(sqlite));
  });

  it('keeps the filters the session started with', async () => {
    await store.start({ players: 4, minutes: 60, filters: ['party', 'noDice'] }, null);
    expect((await store.current())?.filters).toEqual(['party', 'noDice']);
  });

  it('starts one when there is none', async () => {
    await store.start(setup, null);
    expect(await store.current()).toMatchObject(setup);
  });

  it('starts only one when everyone presses Start', async () => {
    await Promise.all([1, 2, 3, 4].map((players) => store.start({ ...setup, players }, null)));
    expect(count()).toBe(1);
    expect(await store.current()).toMatchObject({ players: 1 });
  });

  it('starts over when the current session is the one the page opened with', async () => {
    add('old', '-10 minutes');
    await store.start(setup, 'old');
    expect(await store.current()).toMatchObject(setup);
  });

  it('starts over only once when two people do it together', async () => {
    add('old', '-10 minutes');
    await store.start(setup, 'old');
    await store.start({ ...setup, players: 6 }, 'old');
    expect(count()).toBe(2);
    expect(await store.current()).toMatchObject(setup);
  });

  it('starts one when the session the page opened with has expired', async () => {
    add('old', '-4 hours');
    await store.start(setup, 'old');
    expect(await store.current()).toMatchObject(setup);
  });
});
