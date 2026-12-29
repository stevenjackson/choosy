<script lang="ts">
  import { onMount } from 'svelte';
  import type { GameSummary } from '#lib/core/game';

  // Rolls through the games like tumbling dice, slowing down, then lands on target.
  // Each stop swaps the background to that game's color, same palette as Cover.
  // The roll starts as soon as it mounts. The parent picks target (the server does, for Pick for us).
  const {
    games,
    target,
    onland
  }: { games: GameSummary[]; target: GameSummary; onland?: (game: GameSummary) => void } = $props();

  const PALETTE = ['#C8402F', '#1D3557', '#6A4C9C', '#E07A3A', '#2E7D6B', '#B0365C', '#2B2767'];
  const IDLE_BACKGROUND = '#1D1A2B';
  const STEPS = 14;
  const FIRST_DELAY_MS = 60;
  const DELAY_GROWTH_MS = 9;

  let rolling = $state(false);
  let current = $state<GameSummary | null>(null);
  let landed = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  const background = $derived(current ? colorFor(current.name) : IDLE_BACKGROUND);

  function colorFor(name: string): string {
    const hash = [...name].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);
    return PALETTE[hash % PALETTE.length];
  }

  // Any game but the one just shown, so the roll never sits on the same game twice in a row.
  function pickOther(exclude: GameSummary | null): GameSummary {
    const pool = exclude ? games.filter((game) => game.id !== exclude.id) : games;
    const source = pool.length > 0 ? pool : games;
    return source[Math.floor(Math.random() * source.length)];
  }

  function roll() {
    if (rolling) return;
    rolling = true;
    landed = false;

    let step = 0;

    const tick = () => {
      step += 1;
      if (step >= STEPS) {
        current = target;
        rolling = false;
        landed = true;
        onland?.(target);
        return;
      }
      current = pickOther(current);
      timer = setTimeout(tick, FIRST_DELAY_MS + step * DELAY_GROWTH_MS);
    };
    tick();
  }

  // Stop any pending roll if the component goes away mid-roll.
  $effect(() => () => clearTimeout(timer));

  // onMount, not $effect: roll reads state, and an effect would re-run it on every change.
  onMount(roll);
</script>

<div class="pick" style:background-color={background} aria-busy={rolling}>
  <p class="kicker">
    {#if rolling}Picking for you{:else if landed}Tonight's game{:else}Can't decide?{/if}
  </p>

  <p class={['name', { landed }]}>
    {current?.name ?? 'Roll the dice'}
  </p>
</div>

<style>
  .pick {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 12px;
    min-height: 320px;
    padding: 24px;
    color: #ffffff;
    transition: background-color 90ms linear;
  }

  .kicker {
    margin: 0;
    font-size: 20px;
    font-weight: 500;
  }

  .name {
    margin: 0;
    min-height: 200px;
    font-size: 44px;
    font-weight: 900;
    line-height: 1.02;
    overflow-wrap: anywhere;
  }

  .name.landed {
    animation: land 420ms cubic-bezier(0.2, 0.9, 0.3, 1.2);
  }

  @keyframes land {
    from {
      transform: scale(0.92);
      opacity: 0.4;
    }
    to {
      transform: scale(1);
      opacity: 1;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .pick {
      transition: none;
    }

    .name.landed {
      animation: none;
    }
  }
</style>
