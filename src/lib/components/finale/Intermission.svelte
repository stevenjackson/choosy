<script lang="ts">
  import { enhance } from '$app/forms';
  import type { BoardGame } from '#lib/components/finale/board-game';
  import GameBoard from '#lib/components/finale/GameBoard.svelte';
  import GameCard from '#lib/components/finale/GameCard.svelte';
  import Screen from '#lib/components/finale/Screen.svelte';
  import { MAX_ROUNDS } from '#lib/core/finale/replay';

  const { remaining, nextRound }: { remaining: BoardGame[]; nextRound: number } = $props();

  const words = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  const count = $derived(words[remaining.length] ?? String(remaining.length));
  const last = $derived(nextRound === MAX_ROUNDS ? 'Last deal. ' : '');

  let dealing = $state(false);
</script>

<Screen>
  <GameBoard
    headline="{count} left"
    sub="{last}Everyone gets a new rope. One is secretly a knife."
    games={remaining}
  >
    {#snippet card(game: BoardGame)}
      <GameCard game={game.game} holder={game.holder} />
    {/snippet}
  </GameBoard>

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
</Screen>

<style>
  .deal-form {
    margin: 0;
  }
  .deal {
    width: 100%;
    /* Same height as the Save it button and the rope panel, so all three line up. */
    min-height: 104px;
    padding: 0 1.25rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    border: 4px solid #ffffff;
    border-radius: 26px;
    background: #f5c451;
    color: #1d1a2b;
    font: inherit;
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
