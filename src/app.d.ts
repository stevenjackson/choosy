// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
import type { CurrentSession } from '#lib/ports/sessions';

declare global {
  namespace App {
    // interface Error {}
    interface Locals {
      // The current browser's person id, set by the hook on every request.
      personId: string;
      // The current session, or null if there is none. Read once by the hook, so a whole request sees the same one.
      session: CurrentSession | null;
    }
    // interface PageData {}
    // interface PageState {}
    // interface Platform {}
  }
}

export {};
