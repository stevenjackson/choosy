<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { BoardGame } from '#lib/components/finale/board-game';
  import Doors from '#lib/components/finale/Doors.svelte';

  // The games still in play, all standing on the trapdoor under a headline. Between rounds and during a knife round.
  const {
    headline,
    sub,
    games,
    falling = [],
    card
  }: {
    headline: string;
    sub: string;
    games: BoardGame[];
    // The games dropping right now. Any at all opens the doors.
    falling?: number[];
    card: Snippet<[BoardGame]>;
  } = $props();

  // Always two columns. Rows follow the card count.
  const rows = $derived(Math.ceil(games.length / 2));
</script>

<header>
  <h1 role="status">{headline}</h1>
  <p>{sub}</p>
</header>

<!-- Cards are square, as big as the space allows, and sit on the doors at the bottom. -->
<div class="board">
  <ul aria-label="Remaining games" style:--rows={rows}>
    {#each games as game (game.id)}
      <li class={{ fell: falling.includes(game.id) }}>{@render card(game)}</li>
    {/each}
  </ul>
</div>
<Doors open={falling.length > 0} />

<style>
  header {
    text-align: center;
  }
  h1 {
    margin: 1rem 0 0.5rem;
    font-size: 1.75rem;
    font-weight: 900;
    line-height: 1.15;
  }
  p {
    margin: 0;
    color: #a9a4bd;
    font-size: 0.95rem;
    font-weight: 600;
  }

  /* The board is the space left over. It measures itself so the cards can size to it, and hides games that fell past the doors. */
  .board {
    flex: 1 0 260px;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    container-type: size;
    overflow: hidden;
  }
  /* Each card is a square: as wide as half the board, or as tall as the rows allow, whichever is smaller. */
  ul {
    --gap: 12px;
    --side: min(
      calc((100cqw - var(--gap)) / 2),
      calc((100cqh - (var(--rows) - 1) * var(--gap)) / var(--rows))
    );
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: var(--gap);
    grid-template-columns: repeat(2, var(--side));
    grid-template-rows: repeat(var(--rows), var(--side));
    justify-content: center;
    align-content: end;
  }
  .fell {
    animation: fall 700ms cubic-bezier(0.6, 0, 0.9, 0.4) 160ms forwards;
  }

  @keyframes fall {
    to {
      transform: translateY(720px) rotate(7deg);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .fell {
      animation: none;
      visibility: hidden;
    }
  }
</style>
