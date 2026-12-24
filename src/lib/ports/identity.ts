import type { RequestEvent } from '@sveltejs/kit';

export type Person = {
  id: string;
  name: string;
  email?: string;
};

export interface Identity {
  whoIs(event: RequestEvent): Promise<Person>;
}
