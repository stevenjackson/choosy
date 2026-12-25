import type { Person } from '#lib/core/person';
import type { PeopleStore } from '#lib/ports/people';

type PersonRow = { id: string; name: string; email: string | null };

export const d1PeopleStore = (db: D1Database): PeopleStore => ({
  async findByEmail(email: string) {
    const row = await db
      .prepare('SELECT id, name, email FROM people WHERE email = ?')
      .bind(email)
      .first<PersonRow>();
    return row ? { id: row.id, name: row.name, email: row.email ?? undefined } : null;
  },

  async create(person: Person) {
    await db
      .prepare('INSERT INTO people (id, name, email) VALUES (?, ?, ?) ON CONFLICT (id) DO NOTHING')
      .bind(person.id, person.name, person.email ?? null)
      .run();
  }
});
