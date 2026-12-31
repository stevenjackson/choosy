<script lang="ts">
  import { enhance } from '$app/forms';
  import GameCard from '#lib/components/finale/GameCard.svelte';

  // The games still standing after the last round, shown as the same cards as the trapdoor.
  export type IntermissionGame = { id: number; game: string; holder: string };

  const { remaining, nextRound }: { remaining: IntermissionGame[]; nextRound: number } = $props();

  const words = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  const count = $derived(words[remaining.length] ?? String(remaining.length));

  // Always two columns. Rows follow the card count.
  const rows = $derived(Math.ceil(remaining.length / 2));
  let dealing = $state(false);
</script>

<main class="screen">
  <h1>{count} saved. One wins.</h1>
  <p class="sub">Everyone gets a new rope. One is secretly a knife.</p>

  <!-- Cards are square, as big as the space allows, and sit on the doors at the bottom. -->
  <div class="board">
    <ul class="saved" aria-label="Remaining games" style:--rows={rows}>
      {#each remaining as game (game.id)}
        <li class="slot">
          <GameCard game={game.game} holder={game.holder} />
        </li>
      {/each}
    </ul>
  </div>

  <div class="doors" aria-hidden="true">
    <span class="door left"></span>
    <span class="door right"></span>
  </div>

  <form
    method="POST"
    action="?/deal"
    class="deal-form"
    {@attach enhance(() => {
      dealing = true;
      return async ({ update }) => {
        try {
          await update();
        } finally {
          dealing = false;
        }
      };
    })}
  >
    <input type="hidden" name="round" value={nextRound} />
    <button type="submit" class={['deal', { dealing }]} disabled={dealing}>
      <span class="label">Deal</span>
      <span class="note">Everyone Ready?</span>
    </button>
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
    gap: 1rem;
    background: #1d1a2b;
    color: #ffffff;
  }

  h1 {
    margin: 1rem 0 0;
    text-align: center;
    font-size: 1.75rem;
    font-weight: 900;
    line-height: 1.15;
  }
  .sub {
    margin: 0;
    text-align: center;
    color: #a9a4bd;
    font-size: 0.95rem;
    font-weight: 600;
  }

  /* The board is the space left under the headline. It measures itself so the cards can size to it. */
  .board {
    flex: 1 0 380px;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    container-type: size;
  }
  /* Each card is a square: as wide as half the board, or as tall as the rows allow, whichever is smaller. */
  .saved {
    --gap: 12px;
    --side: min(
      calc((100cqw - var(--gap)) / 2),
      calc((100cqh - (var(--rows) - 1) * var(--gap)) / var(--rows))
    );
    margin: 0.5rem 0 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: var(--gap);
    grid-template-columns: repeat(2, var(--side));
    grid-template-rows: repeat(var(--rows), var(--side));
    justify-content: center;
    align-content: end;
  }
  .slot {
    width: var(--side);
    height: var(--side);
  }

  .doors {
    height: 12px;
    margin-top: auto;
    display: flex;
    gap: 2px;
  }
  .door {
    flex: 1;
    background: #f5c451;
  }

  .deal-form {
    margin: 0;
  }
  .deal {
    width: 100%;
    min-height: 120px;
    padding: 0 1.25rem;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 6px;
    border: 4px solid #ffffff;
    border-radius: 26px;
    background: #f5c451;
    color: #1d1a2b;
    font: inherit;
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
    transition: transform 80ms;
  }
  .deal:active:enabled,
  .deal.dealing {
    transform: scale(0.96);
    background: #dba936;
  }
  .deal:disabled:not(.dealing) {
    cursor: default;
  }
  .label {
    font-size: 2.25rem;
    font-weight: 900;
    line-height: 1;
  }
  .note {
    font-size: 1.1rem;
    font-weight: 600;
  }

  @media (prefers-reduced-motion: reduce) {
    .deal {
      transition: none;
    }
  }
</style>
