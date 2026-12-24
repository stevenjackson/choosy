<script lang="ts">
  // A shelf of game spines, eight to a row. Games that don't fit the setup fade out.
  type ShelfGame = { name: string; color: string; ink: string; fits: boolean };

  const { games }: { games: ShelfGame[] } = $props();

  const ROW_SIZE = 8;
  const rows = $derived(
    Array.from({ length: Math.ceil(games.length / ROW_SIZE) }, (_, i) =>
      games.slice(i * ROW_SIZE, (i + 1) * ROW_SIZE)
    )
  );
</script>

<div class="shelf" aria-hidden="true">
  {#each rows as row, rowIndex (rowIndex)}
    <div class="row">
      {#each row as game (game.name)}
        <div
          class={['spine', !game.fits && 'spine-out']}
          style:background={game.color}
          style:color={game.ink}
        >
          <span>{game.name}</span>
        </div>
      {/each}
    </div>
  {/each}
</div>

<style>
  .shelf {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .row {
    display: grid;
    grid-template-columns: repeat(8, 1fr);
    gap: 4px;
    height: 160px;
  }
  .spine {
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 6px 6px 0 0;
    overflow: hidden;
    transition: opacity 250ms ease;
  }
  .spine span {
    writing-mode: vertical-rl;
    transform: rotate(180deg);
    font-size: 0.8125rem;
    font-weight: 900;
    white-space: nowrap;
  }
  .spine-out {
    opacity: 0.25;
  }
</style>
