import type { Person } from '#lib/core/person';

export interface PeopleStore {
  // The stored person with this email, or null if nobody has it.
  findByEmail(email: string): Promise<Person | null>;
  // Saves a new person. If a person with this id already exists, leaves them as they are.
  create(person: Person): Promise<void>;
}
