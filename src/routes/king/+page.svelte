<script lang="ts">
  import PickForUsButton from '#lib/components/PickForUsButton.svelte';
  import { estimatedMinutes, OPEN_ENDED_MINUTES, timeLabel } from '#lib/core/setup';
  import { gameFacts, type GameSummary } from '#lib/core/game';
  import { enhance } from '$app/forms';
  import { untrack } from 'svelte';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();

  // Weakest first: the first contender starts on the hill, the rest queue up as challengers.
  let king = $state(untrack(() => data.contenders[0]));
  let queue = $state(untrack(() => data.contenders.slice(1)));
  const challenger = $derived(queue[0]);
  // Once no challengers are left, the king is the winner.
  const winner = $derived(queue.length === 0 ? king : null);

  // Which card is falling during a duel: the challenger on hold, the king on take.
  let lost = $state<'king' | 'challenger' | null>(null);
  const DUEL_MS = 480;
  // The artboard's moves: the challenger drops down, the king is knocked to the side.
  const kingMove = $derived(lost === 'king' ? 'translateX(430px) rotate(14deg)' : 'none');
  const challengerMove = $derived(
    lost === 'challenger' ? 'translateY(420px) rotate(6deg)' : 'none'
  );
  const motion = $derived(lost ? 'transform 420ms cubic-bezier(.5,0,.9,.5)' : 'none');

  // Hold the hill: the challenger is eliminated and the king stays.
  const hold = () => {
    if (lost) return;
    lost = 'challenger';
    setTimeout(() => {
      queue = queue.slice(1);
      lost = null;
    }, DUEL_MS);
  };

  // Take the hill: the king is eliminated and the challenger becomes king.
  const take = () => {
    if (lost) return;
    lost = 'king';
    setTimeout(() => {
      king = queue[0];
      queue = queue.slice(1);
      lost = null;
    }, DUEL_MS);
  };

  // "1 h 25 min", "2 h", "40 min"
  const hoursMinutes = (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h === 0) return `${m} min`;
    if (m === 0) return `${h} h`;
    return `${h} h ${m} min`;
  };

  // How much of the evening the game leaves for more games.
  const leaves = (game: GameSummary) => {
    if (data.setup.minutes >= OPEN_ENDED_MINUTES) return 'Leaves room for more.';
    const left = data.setup.minutes - Math.round(estimatedMinutes(game));
    if (left <= 0) return 'Takes the whole evening.';
    return `Leaves ${hoursMinutes(left)} for more.`;
  };
</script>

<svelte:head>
  <title>King of the hill · Choosy</title>
</svelte:head>

<main class="screen">
  <div class="top">
    <span class="badge">
      {data.setup.players} players, {timeLabel(data.setup.minutes)}
    </span>
    <PickForUsButton />
  </div>

  <div class="heading">
    <h1>Who holds the hill?</h1>
    <p class="challengers">{queue.length} challengers left</p>
  </div>

  <div class="slot king-slot">
    <svg class="crown" viewBox="0 0 80 48" aria-hidden="true">
      <path d="M4 44 L10 6 L28 26 L40 2 L52 26 L70 6 L76 44 Z" fill="#f5c451" />
    </svg>
    <section class="card king" style:transform={kingMove} style:transition={motion}>
      <div class="deco deco-dark" aria-hidden="true"></div>
      <div class="deco deco-gold" aria-hidden="true"></div>
      <p class="role">First on the hill</p>
      <h2>{king.name}</h2>
      {#if king.pitch}<p class="pitch">{king.pitch}</p>{/if}
      <p class="facts">{gameFacts(king)}</p>
      <p class="facts">{leaves(king)}</p>
      {#if !winner}<button type="button" class="action king-action" onclick={hold}>
          Hold the hill
        </button>{/if}
    </section>
  </div>

  {#if winner}
    <form class="crown-form" method="POST" action="?/crown">
      <input type="hidden" name="game" value={winner.id} />
      <button type="submit" class="action king-action">Crown {winner.name}</button>
    </form>
  {:else}
    <div class="slot challenger-slot">
      <div class="hill" aria-hidden="true"></div>
      <section class="card challenger" style:transform={challengerMove} style:transition={motion}>
        <div class="deco deco-dark" aria-hidden="true"></div>
        <div class="deco deco-white" aria-hidden="true"></div>
        <p class="role">Challenger</p>
        <h2>{challenger.name}</h2>
        {#if challenger.pitch}<p class="pitch">{challenger.pitch}</p>{/if}
        <p class="facts">{gameFacts(challenger)}</p>
        <p class="facts">{leaves(challenger)}</p>
        <form
          method="POST"
          action="?/take"
          {@attach enhance(() => () => {})}
          onsubmit={(event) => {
            // A duel is already running: don't record a second take.
            if (lost) return event.preventDefault();
            take();
          }}
        >
          <input type="hidden" name="game" value={challenger.id} />
          <button type="submit" class="action challenger-action">Take the hill</button>
        </form>
      </section>
    </div>
  {/if}
</main>

<style>
  .screen {
    box-sizing: border-box;
    position: relative;
    min-height: min(100dvh, 932px);
    max-width: 390px;
    margin: 0 auto;
    padding: 1.25rem 1.25rem 0;
    display: flex;
    flex-direction: column;
    background: #c5dfe8;
    color: #1d1a2b;
    overflow: hidden;
  }

  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .badge {
    font-size: 1rem;
    font-weight: 500;
  }

  .heading {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
    margin-top: 1.5rem;
  }
  h1 {
    margin: 0;
    font-size: 2.25rem;
    font-weight: 900;
    line-height: 1;
    letter-spacing: -0.02em;
  }
  .challengers {
    margin: 0.25rem 0 0;
    font-size: 1rem;
    font-weight: 500;
    white-space: nowrap;
  }

  .slot {
    position: relative;
  }
  .king-slot {
    margin-top: 2.5rem;
  }
  .challenger-slot {
    margin-top: 2.25rem;
    padding-bottom: 1.25rem;
  }

  .crown {
    position: absolute;
    top: -2.5rem;
    left: 50%;
    width: 4.5rem;
    height: auto;
    transform: translateX(-50%);
    z-index: 1;
  }

  /* The green hill the challenger sits on */
  .hill {
    position: absolute;
    top: -2rem;
    left: -1.25rem;
    right: -1.25rem;
    bottom: -4rem;
    border-radius: 50% 50% 0 0 / 3rem 3rem 0 0;
    background: #3d7a67;
  }

  .card {
    position: relative;
    box-sizing: border-box;
    overflow: hidden;
    padding: 1.25rem 1.25rem 1.25rem;
    border-radius: 1.5rem;
    border: 3px solid #ffffff;
    min-height: 15rem;
  }
  .card.king {
    background: #22345a;
    color: #ffffff;
    border-color: #f5c451;
  }
  .card.challenger {
    background: #634f96;
    color: #ffffff;
    z-index: 1;
  }

  /* Two overlapping circles, cut off by the card edge */
  .deco {
    position: absolute;
    border-radius: 50%;
    pointer-events: none;
  }
  .deco-dark {
    width: 9rem;
    height: 9rem;
    right: -2.25rem;
    bottom: -2.25rem;
    background: #1e2f50;
  }
  .card.challenger .deco-dark {
    background: #4e3a7a;
  }
  .deco-gold {
    width: 4.25rem;
    height: 4.25rem;
    right: -0.75rem;
    bottom: 1.5rem;
    background: #f5c451;
  }
  .deco-white {
    width: 4.25rem;
    height: 4.25rem;
    right: -0.75rem;
    bottom: 1.5rem;
    background: #ffffff;
  }

  .role {
    position: relative;
    margin: 0;
    font-size: 1rem;
    font-weight: 500;
  }
  h2 {
    position: relative;
    margin: 0.25rem 0 0;
    font-weight: 900;
    line-height: 1.1;
  }
  .card.king h2 {
    font-size: 1.85rem;
  }
  .card.challenger h2 {
    font-size: 1.3rem;
  }
  .pitch {
    position: relative;
    margin: 0.5rem 0 0;
    font-size: 1.05rem;
    line-height: 1.35;
  }
  .facts {
    position: relative;
    margin: 0.5rem 0 0;
    font-size: 1rem;
    font-weight: 500;
    line-height: 1.35;
  }

  .action {
    position: relative;
    margin-top: 1.25rem;
    padding: 0.7rem 1.5rem;
    border: 0;
    border-radius: 999px;
    font: inherit;
    font-size: 1.1rem;
    font-weight: 900;
    color: #1d1a2b;
    cursor: pointer;
  }
  /* Stretch the card's action button over the whole card, so the card itself is clickable */
  .card .action {
    position: static;
  }
  .card .action::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    cursor: pointer;
  }
  @media (prefers-reduced-motion: reduce) {
    .card {
      transition: none !important;
    }
  }
  .crown-form {
    display: flex;
    justify-content: center;
    margin-top: 2.5rem;
  }
  .king-action {
    background: #f5c451;
  }
  .challenger-action {
    background: #ffffff;
  }
</style>
