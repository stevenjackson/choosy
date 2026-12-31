<script lang="ts">
  import { invalidateAll } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { coverColor } from '#lib/components/cover-color';
  import PickForUsButton from '#lib/components/PickForUsButton.svelte';
  import { gameFacts } from '#lib/core/game';
  import { OPEN_ENDED_MINUTES, timeLabel } from '#lib/core/setup';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();
  const source = $derived.by(() => {
    switch (data.winner.kind) {
      case 'solo':
        return 'King of the hill';
      case 'group':
        return 'Last game standing';
      case 'recommended':
        return 'Picked for you';
      case 'chosen':
        return 'Chosen by the group';
      default: {
        const unhandled: never = data.winner.kind;
        throw new Error(`Unknown winner kind: ${String(unhandled)}`);
      }
    }
  });

  const game = $derived(data.winner.game);

  // The bar is the whole evening. Each segment is its game's share of it.
  const evening = $derived(data.session.minutes);
  const hues = ['#F4A7A0', '#BFE0EA', '#D9E4D0'];
  const segments = $derived(
    data.picks.map((pick, i) => ({
      game: pick.game,
      bg: i === 0 ? coverColor(pick.game.name) : hues[(i - 1) % hues.length],
      pct: (pick.minutes / evening) * 100
    }))
  );
  const recommended = $derived(
    // The winner is at position 0, remove it
    data.picks.slice(1).map((pick, i) => ({
      game: pick.game,
      bg: hues[i % hues.length],
      time: timeLabel(Math.round(pick.minutes))
    }))
  );
  const title = $derived(
    evening >= OPEN_ENDED_MINUTES
      ? 'Leaves room for more.'
      : data.picks.length === 1
        ? 'Takes the whole evening.'
        : `Then ${timeLabel(Math.round(evening - data.picks[0].minutes))} for more`
  );

  // Refresh once when the phone wakes or the app comes back. If the group chose another game, the load redirects to it.
  function refreshOnWake() {
    if (document.visibilityState === 'visible') void invalidateAll();
  }
</script>

<svelte:document onvisibilitychange={refreshOnWake} />

<svelte:head>
  <title>Winner · Choosy</title>
</svelte:head>

<main class="screen" data-page="ink">
  <section class="top" style:background={coverColor(game.name)}>
    <p class="source">{source}</p>
    <h1 class={{ long: game.name.length > 24 }}>{game.name}</h1>

    <div class="sun" aria-hidden="true">
      <div class="halo"></div>
      <div class="disc"></div>
    </div>
  </section>

  <section class="bottom">
    {#if game.pitch}<p class="pitch">{game.pitch}</p>{/if}
    <p class="facts">{gameFacts(game)}</p>
  </section>

  <section class="next">
    <h2>{title}</h2>
    <div class="bar" aria-hidden="true">
      {#each segments as segment (segment.game.id)}
        <div style="width: {segment.pct}%; background: {segment.bg}"></div>
      {/each}
    </div>
    {#if recommended.length}
      <ul>
        {#each recommended as option (option.game.id)}
          <li>
            <span class="dot" aria-hidden="true" style="background: {option.bg}"></span>
            <span class="name">{option.game.name}</span>
            <span class="time">{option.time}</span>
          </li>
        {/each}
      </ul>
    {/if}
  </section>

  {#if !data.complete}
    <form class="play" method="POST" action="?/choose">
      <button type="submit">We're playing this</button>
    </form>
  {/if}

  <p class="secondary-action">
    {#if data.complete}
      <a href={resolve('/leaders')}>Show leaderboard</a>
    {:else}
      <PickForUsButton skip={[...data.skip, game.id]} label="Groan. Re-roll it" link />
    {/if}
  </p>
</main>

<style>
  .screen {
    box-sizing: border-box;
    max-width: 390px;
    margin: 0 auto;
    min-height: min(var(--screen, 100dvh), 932px);
    font-family: 'Rubik', system-ui, sans-serif;
    display: flex;
    flex-direction: column;
  }

  .top {
    position: relative;
    overflow: hidden;
    padding: 1.25rem 1.5rem 0;
    background: #26395c;
    flex: 1 0 auto;
    min-height: 190px;
  }

  .bottom {
    padding: 1rem 1.5rem;
  }

  .pitch {
    margin: 0 0 0.375rem;
    font-size: 1.125rem;
    font-weight: 700;
    line-height: 1.3;
  }

  .facts {
    margin: 0;
    font-size: 1rem;
    font-weight: 500;
  }

  .next {
    padding: 0 1.5rem 1rem;
  }

  .next h2 {
    margin: 0 0 0.5rem;
    font-size: 1rem;
    font-weight: 700;
  }

  .bar {
    display: flex;
    gap: 2px;
    height: 14px;
    margin-bottom: 0.75rem;
    border-radius: 7px;
    overflow: hidden;
    background: #3a3550;
  }

  .play {
    padding: 0 1.5rem;
    margin-bottom: 0.75rem;
  }

  .play button {
    display: block;
    width: 100%;
    min-height: 64px;
    padding: 0 1rem;
    border: 0;
    border-radius: 999px;
    background: #f5c451;
    color: #1d1a2b;
    font: inherit;
    font-size: 1.5rem;
    font-weight: 800;
    cursor: pointer;
  }

  .secondary-action {
    margin: 0;
    padding: 0 1.5rem 1.25rem;
    text-align: center;
    font-weight: 700;
  }

  .secondary-action a {
    color: inherit;
    font-size: 1rem;
    text-decoration: underline;
  }

  .next ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .next li {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.25rem 0;
    font-size: 1rem;
  }

  .dot {
    width: 12px;
    height: 12px;
    flex: none;
    border-radius: 50%;
  }

  .time {
    flex: none;
    margin-left: auto;
  }

  .name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .source {
    margin: 0;
    font-size: 1.125rem;
    font-weight: 600;
  }

  /* Positioned above the absolute .sun so the title always sits in front of it */
  h1 {
    position: relative;
    z-index: 1;
    margin: 0.5rem 0 0;
    font-size: 2.5rem;
    font-weight: 800;
    line-height: 1.05;
  }

  h1.long {
    font-size: 2rem;
  }

  /* The sun sits low on the right, half cut off by the panel edge */
  .sun {
    position: absolute;
    right: 1.5rem;
    top: 50%;
    width: 16rem;
    height: 16rem;
  }
  .halo,
  .disc {
    position: absolute;
    border-radius: 50%;
  }
  .halo {
    inset: 0;
    background: #1e2a44;
  }
  .disc {
    inset: 3.5rem;
    background: #f5c451;
  }
</style>
