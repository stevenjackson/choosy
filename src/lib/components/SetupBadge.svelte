<script lang="ts">
  import { resolve } from '$app/paths';
  import { SvelteURLSearchParams } from 'svelte/reactivity';
  import { timeLabel } from '#lib/core/setup';

  // The session's setup, top left on every session page. Tap it to change the setup, which starts a new session.
  const { players, minutes }: { players: number; minutes: number } = $props();

  // Opens the setup page on the current numbers, so only the wrong one needs changing.
  const href = $derived(
    resolve(
      `/new?${new SvelteURLSearchParams({ players: String(players), time: String(minutes) })}`
    )
  );
</script>

<a class="badge" {href}>
  {players}
  {players === 1 ? 'player' : 'players'}, {timeLabel(minutes)}
</a>

<style>
  /* Tinted with the text color, so it works on light and dark pages. */
  .badge {
    display: flex;
    align-items: center;
    min-height: 44px;
    padding: 0 0.875rem;
    border-radius: 999px;
    background: color-mix(in srgb, currentColor 12%, transparent);
    color: inherit;
    font-size: 0.9375rem;
    font-weight: 500;
    text-decoration: none;
  }
</style>
