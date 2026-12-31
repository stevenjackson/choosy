<script lang="ts">
  import { coverColor } from '#lib/components/cover-color';
  import PickForUsButton from '#lib/components/PickForUsButton.svelte';
  import SetupBadge from '#lib/components/SetupBadge.svelte';
  import { estimatedMinutes, OPEN_ENDED_MINUTES } from '#lib/core/setup';
  import { gameFacts, type GameSummary } from '#lib/core/game';
  import { enhance } from '$app/forms';
  import { untrack } from 'svelte';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();

  // Weakest first: the first contender starts on the hill, the rest queue up as challengers.
  let king = $state(untrack(() => data.contenders[0]));
  let queue = $state(untrack(() => data.contenders.slice(1)));
  const challenger = $derived(queue[0]);
  // Every game knocked off the hill so far, in the order they lost.
  let defeated = $state<GameSummary[]>([]);
  // Once no challengers are left, the king is the winner.
  const winner = $derived(queue.length === 0 ? king : null);

  const heading = $derived(winner ? 'We have a winner!' : 'Who holds the hill?');
  const challengersLeft = $derived(
    queue.length === 1 ? '1 challenger left' : `${queue.length} challengers left`
  );
  const kingRole = $derived.by(() => {
    if (winner) return 'King of the hill';
    return king.id === data.contenders[0].id ? 'First on the hill' : 'Took the hill';
  });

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
      defeated = [...defeated, queue[0]];
      queue = queue.slice(1);
      lost = null;
    }, DUEL_MS);
  };

  // Take the hill: the king is eliminated and the challenger becomes king.
  const take = () => {
    if (lost) return;
    lost = 'king';
    setTimeout(() => {
      defeated = [...defeated, king];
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

<main class="screen" data-page="sky">
  <div class="top">
    <SetupBadge players={data.setup.players} minutes={data.setup.minutes} />
    <PickForUsButton />
  </div>

  <div class="heading">
    <h1>{heading}</h1>
    {#if !winner}<p class="challengers">{challengersLeft}</p>{/if}
  </div>

  <div class="slot king-slot">
    <svg class="crown" viewBox="0 0 80 48" aria-hidden="true">
      <path d="M4 44 L10 6 L28 26 L40 2 L52 26 L70 6 L76 44 Z" fill="#f5c451" />
    </svg>
    <section class="card king" style:transform={kingMove} style:transition={motion}>
      <div class="deco deco-dark" aria-hidden="true"></div>
      <div class="deco deco-gold" aria-hidden="true"></div>
      <p class="role">{kingRole}</p>
      <h2>{king.name}</h2>
      {#if king.pitch}<p class="pitch">{king.pitch}</p>{/if}
      <p class="facts">{gameFacts(king)}</p>
      <p class="facts">{leaves(king)}</p>
      <!-- Crowning takes over the same spot, so the last tap is where the others were. -->
      {#if winner}
        <form method="POST" action="?/crown">
          <input type="hidden" name="game" value={winner.id} />
          <button type="submit" class="action king-action">Crown the winner</button>
        </form>
      {:else}
        <button type="button" class="action king-action" onclick={hold}>Hold the hill</button>
      {/if}
    </section>
  </div>

  <!-- The hill stays once there's a winner, so the king's card doesn't move. -->
  <div class="slot challenger-slot">
    <div class="hill" aria-hidden="true"></div>
    {#if challenger}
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
    {:else}
      <ul class="defeated" aria-label="Defeated games">
        {#each defeated as game (game.id)}
          <li style:background={coverColor(game.name)}><span>{game.name}</span></li>
        {/each}
      </ul>
    {/if}
  </div>
</main>

<style>
  .screen {
    box-sizing: border-box;
    position: relative;
    min-height: min(var(--screen, 100dvh), 932px);
    max-width: 390px;
    margin: 0 auto;
    padding: 1rem 1.25rem 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .heading {
    /* As tall as with the count beside it, so nothing moves when the count goes. */
    min-height: 25px;
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 1rem;
    margin-top: 0.75rem;
  }
  h1 {
    margin: 0;
    font-size: 1.3125rem;
    font-weight: 900;
    line-height: 1;
    letter-spacing: -0.02em;
    white-space: nowrap;
  }
  .challengers {
    margin: 0.25rem 0 0;
    font-size: 0.875rem;
    font-weight: 500;
    white-space: nowrap;
  }

  /* Split the page's height evenly, so the hill reaches the bottom on any screen. */
  .slot {
    flex: 1 0 0;
    display: flex;
    flex-direction: column;
    position: relative;
  }
  /* In front of the hill, so the king stands on it. */
  .king-slot {
    z-index: 1;
    margin-top: 2.25rem;
  }
  .challenger-slot {
    margin-top: 1.75rem;
    padding-bottom: 1rem;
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
    top: -3rem;
    left: -1.25rem;
    right: -1.25rem;
    bottom: -4rem;
    border-radius: 50% 50% 0 0 / 3rem 3rem 0 0;
    background: #3d7a67;
  }

  /* The text grows with the screen, and everything inside is sized from it. */
  .card {
    isolation: isolate;
    font-size: clamp(1rem, calc(1rem + (var(--screen, 100dvh) - 700px) * 0.028), 1.35rem);
    flex: 1 0 auto;
    display: flex;
    flex-direction: column;
    position: relative;
    box-sizing: border-box;
    overflow: hidden;
    padding: 0.75rem 1rem;
    border-radius: 1.5rem;
    border: 3px solid #ffffff;
  }
  .card.king {
    background: #22345a;
    color: #ffffff;
    border-color: #f5c451;
  }
  .card.challenger {
    background: #664f99;
    color: #ffffff;
    z-index: 1;
  }

  /* The losers, strewn over the hill at odd angles as if they'd been knocked down. */
  .defeated {
    position: relative;
    flex: 1;
    margin: 0;
    padding: 1rem 0.5rem 0;
    list-style: none;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.5rem 1.25rem;
    align-content: space-evenly;
  }
  .defeated li {
    --tilt: -13deg;
    box-sizing: border-box;
    min-height: clamp(4rem, 11dvh, 6.5rem);
    padding: 0.5rem 0.75rem;
    display: flex;
    align-items: center;
    /* Some covers are as green as the hill. */
    border: 3px solid #ffffff;
    border-radius: 14px;
    color: #ffffff;
    font-weight: 900;
    line-height: 1.1;
    transform: rotate(var(--tilt));
    animation: topple 450ms cubic-bezier(0.5, 0, 0.8, 0.6) backwards;
  }
  .defeated li:nth-child(4n + 2) {
    --tilt: 17deg;
  }
  .defeated li:nth-child(4n + 3) {
    --tilt: 9deg;
  }
  .defeated li:nth-child(4n) {
    --tilt: -19deg;
  }
  /* An odd one out lands in the middle. */
  .defeated li:last-child:nth-child(odd) {
    grid-column: 1 / -1;
    justify-self: center;
    width: 50%;
  }
  .defeated span {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    overflow: hidden;
  }
  @keyframes topple {
    from {
      transform: translateY(-3rem) rotate(0deg);
      opacity: 0;
    }
  }

  /* Two overlapping circles, cut off by the card edge and behind everything on it */
  .deco {
    z-index: -1;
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
    font-size: 0.875em;
    font-weight: 500;
  }
  h2 {
    position: relative;
    margin: 0;
    font-weight: 900;
    line-height: 1.1;
    font-size: 1.375em;
  }
  .pitch {
    position: relative;
    margin: 0.25em 0 0;
    font-size: 0.9375em;
    line-height: 1.3;
  }
  .facts {
    position: relative;
    margin: 0.25em 0 0;
    font-size: 0.875em;
    font-weight: 500;
    line-height: 1.35;
  }

  .action {
    position: relative;
    padding: 0.55em 1.25em;
    border: 0;
    border-radius: 999px;
    font: inherit;
    font-size: 1em;
    font-weight: 900;
    color: #1d1a2b;
    cursor: pointer;
  }
  /* Stretch the card's action button over the whole card, so the card itself is clickable */
  .card .action {
    position: static;
    align-self: flex-start;
  }
  /* The button sits at the bottom of the card, however tall the card is. */
  .card .king-action,
  .card form {
    margin-top: auto;
  }
  .facts:last-of-type {
    margin-bottom: 0.625rem;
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
    .defeated li {
      animation: none;
    }
  }
  .king-action {
    background: #f5c451;
  }
  .challenger-action {
    background: #ffffff;
  }
</style>
