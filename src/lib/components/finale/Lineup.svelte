<script lang="ts">
  import { timeLabel } from '#lib/core/setup';

  // One row per champion: the game that was picked and who is bringing it.
  // "Yours" is the viewer's own champion, "Wildcard" is the game the group didn't choose.
  export type FinaleChampion = { id: number; game: string; holder: string };

  const {
    players,
    minutes,
    champions
  }: { players: number; minutes: number; champions: FinaleChampion[] } = $props();
</script>

<main class="screen">
  <div class="top">
    <span class="badge">{players} players, {timeLabel(minutes)}</span>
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
    min-height: min(100dvh, 932px);
    max-width: 390px;
    margin: 0 auto;
    padding: 1.25rem;
    display: flex;
    flex-direction: column;
    background: #1d1a2b;
    color: #ffffff;
  }

  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .badge {
    font-size: 1rem;
    font-weight: 700;
  }

  h1 {
    margin: 1.5rem 0 0;
    font-size: 2.75rem;
    font-weight: 900;
    line-height: 1;
    letter-spacing: -0.02em;
  }

  .champions {
    list-style: none;
    margin: 1.5rem 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .champion {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 1.1rem 1.25rem;
    border-radius: 12px;
    background: #243656;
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
    margin: 1.5rem 0 0;
    padding: 0.9rem 1rem;
    border-left: 4px solid #f5c451;
    border-radius: 8px;
    background: rgb(245 196 81 / 0.12);
  }
  .tip-label {
    margin: 0 0 0.25rem;
    font-size: 0.875rem;
    font-weight: 900;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #f5c451;
  }
  .tip p {
    margin: 0;
    font-size: 1.05rem;
    font-weight: 500;
    line-height: 1.4;
  }

  .warning {
    margin: 1.25rem 0 0;
    padding: 0.9rem 1rem;
    border-left: 4px solid #c8432f;
    border-radius: 8px;
    background: rgb(200 67 47 / 0.15);
  }
  .warning-label {
    margin: 0 0 0.25rem;
    font-size: 0.875rem;
    font-weight: 900;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #ff8a78;
  }
  .warning p {
    margin: 0;
    font-size: 1.05rem;
    line-height: 1.4;
  }

  .start {
    margin-top: auto;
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
