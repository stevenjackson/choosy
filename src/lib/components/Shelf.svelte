<script lang="ts">
  // A shelf of game spines, eight to a row. Games that don't fit the setup fade out.
  // Spine colors are placeholders until real covers: a fixed palette by position, so they don't change between visits.
  type ShelfGame = { name: string; fits: boolean };

  const PALETTE: { color: string; ink: string }[] = [
    { color: '#C8402F', ink: '#FFFFFF' },
    { color: '#1D3557', ink: '#FFFFFF' },
    { color: '#6A4C9C', ink: '#FFFFFF' },
    { color: '#14213D', ink: '#FFFFFF' },
    { color: '#EAF2F8', ink: '#1D1A2B' },
    { color: '#EADBC0', ink: '#1D1A2B' },
    { color: '#E07A3A', ink: '#1D1A2B' },
    { color: '#BFE0EA', ink: '#1D1A2B' },
    { color: '#F4A7A0', ink: '#1D1A2B' },
    { color: '#2E2456', ink: '#FFFFFF' },
    { color: '#F6C02B', ink: '#1D1A2B' },
    { color: '#3B1A34', ink: '#FFFFFF' },
    { color: '#D9E4D0', ink: '#1D1A2B' },
    { color: '#F0A830', ink: '#1D1A2B' },
    { color: '#FF7F6B', ink: '#1D1A2B' },
    { color: '#2B2767', ink: '#FFFFFF' }
  ];

  const { games }: { games: ShelfGame[] } = $props();

  const ROW_SIZE = 8;
  const spines = $derived(games.map((game, i) => ({ ...game, ...PALETTE[i % PALETTE.length] })));
  const rows = $derived(
    Array.from({ length: Math.ceil(spines.length / ROW_SIZE) }, (_, i) =>
      spines.slice(i * ROW_SIZE, (i + 1) * ROW_SIZE)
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
  /* Takes the page's spare height, so the spines grow on a taller phone. */
  .shelf {
    flex: 1 0 8.125rem;
    container-type: size;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .row {
    display: grid;
    grid-template-columns: repeat(8, 1fr);
    gap: 4px;
    flex: 1;
  }
  .spine {
    container-type: size;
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
    /* Grows with the spine, so a long name still fits a short one and a tall one doesn't look empty. */
    font-size: clamp(0.75rem, 8.5cqh, 1.375rem);
    font-weight: 900;
    white-space: nowrap;
  }
  .spine-out {
    opacity: 0.25;
  }

  /* One row when two won't fit. It goes by the shelf's own height, in em, so it also works when the phone's text size is
     turned up and everything around the shelf is bigger. */
  @container (max-height: 16.75em) {
    .row + .row {
      display: none;
    }
  }
</style>
