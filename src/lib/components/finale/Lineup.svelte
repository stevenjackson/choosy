<script lang="ts">
  import SetupBadge from '#lib/components/SetupBadge.svelte';

  // One row per champion: the game that was picked and who is bringing it.
  // "Yours" is the viewer's own champion, "Wildcard" is the game the group didn't choose.
  export type FinaleChampion = { id: number; game: string; holder: string };

  const {
    players,
    minutes,
    champions
  }: { players: number; minutes: number; champions: FinaleChampion[] } = $props();
</script>

<main class="screen" data-page="ink">
  <div class="top">
    <SetupBadge {players} {minutes} />
  </div>

  <h1>Final Battle!</h1>

  <ul class="champions">
    {#each champions as champion (champion.id)}
      <li class="champion">
        <span class="game">{champion.game}</span>
        <span class="holder">{champion.holder}</span>
      </li>
    {/each}
  </ul>

  <aside class="tip">
    <p class="tip-label">Tip</p>
    <p>You can save ONE game, but it can't be yours.</p>
  </aside>

  <aside class="warning">
    <p class="warning-label">Warning</p>
    <p><strong>Don't open the trapdoor until everyone is ready.</strong></p>
  </aside>

  <form method="POST" action="?/start" class="start">
    <button type="submit" class="trapdoor">Open the trapdoor</button>
  </form>
</main>

<style>
  .screen {
    box-sizing: border-box;
    max-width: 390px;
    margin: 0 auto;
    padding: 1rem 1.25rem 1.25rem;
    display: flex;
    flex-direction: column;
    height: min(var(--screen, 100dvh), 932px);
  }

  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  h1 {
    margin: 0.75rem 0 0;
    font-size: 2rem;
    font-weight: 900;
    line-height: 1;
    letter-spacing: -0.02em;
  }

  /* A long list scrolls, so the button stays on screen. */
  .champions {
    list-style: none;
    margin: 0.875rem 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
    flex: 0 1 auto;
    min-height: 0;
    overflow-y: auto;
  }
  .champion {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.7rem 1rem;
    border-radius: 12px;
    background: #243656;
    flex: none;
  }
  .champion:nth-child(odd) {
    background: #664f99;
  }
  .game {
    font-size: 1.1rem;
    font-weight: 900;
    line-height: 1.2;
  }
  .holder {
    flex-shrink: 0;
    font-size: 1rem;
    font-weight: 500;
  }

  .tip {
    margin: 0.75rem 0 0;
    padding: 0.5rem 0.875rem;
    border-left: 4px solid #f5c451;
    border-radius: 8px;
    background: rgb(245 196 81 / 0.12);
  }
  .tip-label {
    margin: 0;
    font-size: 0.75rem;
    font-weight: 900;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #f5c451;
  }
  .tip p {
    margin: 0;
    font-size: 0.9375rem;
    font-weight: 500;
    line-height: 1.3;
  }

  .warning {
    margin: 0.75rem 0 0;
    padding: 0.5rem 0.875rem;
    border-left: 4px solid #c8402f;
    border-radius: 8px;
    background: rgb(200 67 47 / 0.15);
  }
  .warning-label {
    margin: 0;
    font-size: 0.75rem;
    font-weight: 900;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #ff8a78;
  }
  .warning p {
    margin: 0;
    font-size: 0.9375rem;
    line-height: 1.3;
  }

  .start {
    margin-top: auto;
    padding-top: 0.875rem;
  }

  .trapdoor {
    width: 100%;
    min-height: 64px;
    border: 0;
    border-radius: 999px;
    background: #f5c451;
    color: #1d1a2b;
    font: inherit;
    font-size: 1.375rem;
    font-weight: 900;
    cursor: pointer;
  }
</style>
