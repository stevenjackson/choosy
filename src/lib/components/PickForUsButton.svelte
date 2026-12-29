<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import PickForUs from '#lib/components/PickForUs.svelte';
  import type { GameSummary } from '#lib/core/game';

  // The "Pick for us" button. On click it asks the server for the group's six best fits and its
  // pick, opens the roll over the page, and goes to the winner's page once the roll lands.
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
      const response = await fetch('/api/pick-for-us', { method: 'POST' });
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

  function landed(game: GameSummary) {
    goto(resolve('/winner/[game]', { game: String(game.id) }));
  }
</script>

<button type="button" class="pick-button" onclick={pick}>Pick for us</button>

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
    height: 100dvh;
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
