<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import PickForUs from '#lib/components/PickForUs.svelte';
  import type { GameSummary } from '#lib/core/game';

  // The "Pick for us" button. On click it asks the server for the group's six best fits and its
  // pick, opens the roll over the page, and goes to the winner's page once the roll lands.
  // skip: game ids to leave out of the pick, e.g. the game just re-rolled away from.
  // label: the button's text. link: show it as a bold underlined text link instead of a pill.
  const {
    skip = [],
    label = 'Pick for us',
    link = false
  }: { skip?: number[]; label?: string; link?: boolean } = $props();

  let open = $state(false);
  let loading = $state(false);
  let failed = $state(false);
  let games = $state<GameSummary[]>([]);
  let target = $state<GameSummary | null>(null);

  async function pick() {
    open = true;
    loading = true;
    failed = false;
    target = null;

    try {
      const response = await fetch('/api/pick-for-us', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ skip })
      });
      if (!response.ok) throw new Error(`Pick failed: ${response.status}`);
      const body: { games: GameSummary[]; winnerId: number } = await response.json();
      games = body.games;
      target = body.games.find((game) => game.id === body.winnerId) ?? null;
      if (!target) throw new Error('Winner not in the list');
    } catch {
      failed = true;
    } finally {
      loading = false;
    }
  }

  // Close the overlay once the winner page has loaded. On the winner page itself the button is
  // not remounted, so without this the overlay would stay open over the new winner.
  // The rejected games travel in the URL, so the winner page can skip them on the next re-roll.
  async function landed(game: GameSummary) {
    const params = { game: String(game.id) };
    const href =
      skip.length > 0
        ? resolve(`/winner/[game]?skip=${skip.join(',')}`, params)
        : resolve('/winner/[game]', params);
    await goto(href);
    open = false;
  }
</script>

<button type="button" class={['pick-button', { link }]} onclick={pick}>{label}</button>

{#if open}
  <div class="overlay" role="dialog" aria-modal="true" aria-label="Pick for us">
    <div class="sheet">
      {#if target}
        <PickForUs {games} {target} onland={landed} />
      {:else if loading}
        <p class="status">Picking for you…</p>
      {:else if failed}
        <p class="status">Couldn't pick. Try again.</p>
        <button type="button" class="retry" onclick={pick}>Try again</button>
      {/if}
    </div>
  </div>
{/if}

<style>
  .pick-button {
    margin-left: auto;
    min-height: 44px;
    padding: 0 1rem;
    border: 2px solid currentColor;
    border-radius: 999px;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 0.9375rem;
    font-weight: 700;
    cursor: pointer;
  }

  .pick-button.link {
    min-height: 0;
    margin-left: 0;
    padding: 0;
    border: 0;
    border-radius: 0;
    font-size: 1rem;
    text-decoration: underline;
  }

  /* Takes over the whole screen, like the artboard's roll. */
  .overlay {
    position: fixed;
    inset: 0;
    z-index: 50;
    display: flex;
    justify-content: center;
    background: #1d1a2b;
  }

  .sheet {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 1rem;
    width: 100%;
    max-width: 390px;
    height: var(--screen, 100dvh);
    overflow: hidden;
    color: #ffffff;
  }
  .sheet :global(.pick) {
    flex: 1;
    min-height: 0;
  }

  .status {
    margin: 0 1.5rem;
    font-size: 1.25rem;
    font-weight: 500;
  }

  .retry {
    align-self: flex-start;
    margin: 0 1.5rem;
    min-height: 44px;
    padding: 0 1rem;
    border: 2px solid currentColor;
    border-radius: 999px;
    background: transparent;
    color: inherit;
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
</style>
