import type { RequestEvent } from '@sveltejs/kit';
import type { Person } from '#lib/core/person';

export interface Identity {
  whoIs(event: RequestEvent): Promise<Person>;
}
