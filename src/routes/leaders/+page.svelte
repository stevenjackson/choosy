<script lang="ts">
  import { invalidateAll } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { coverColor } from '#lib/components/cover-color';
  import { timeLabel } from '#lib/core/setup';
  import type { Leader } from '#lib/core/leaders';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();

  const winner = $derived(data.leaders.find((leader) => leader.status === 'winner'));
  const standing = $derived(data.leaders.filter((leader) => leader.status === 'standing'));
  const fallen = $derived(data.leaders.filter((leader) => leader.status === 'fallen'));
  const others = $derived(data.leaders.filter((leader) => leader.status === null));

  const nameOf = (person: string) =>
    person === data.viewer ? 'You' : (data.names[person] ?? 'Someone');

  // Where a game came from: whose champion it was, the wildcard, or the house pick.
  const roleOf = (leader: Leader) => {
    if (leader.source === 'wildcard') return 'Wildcard';
    if (leader.source === 'house') return 'House pick';
    if (leader.source === 'champion') {
      if (leader.senders.length === 1 && leader.senders[0] === data.viewer) return 'Your champion';
      return `${leader.senders.map(nameOf).join(' & ')}'s champion`;
    }
    return null;
  };

  // Refresh once when the phone wakes or the app comes back, so an old board catches up without polling.
  function refreshOnWake() {
    if (document.visibilityState === 'visible') void invalidateAll();
  }
</script>

<svelte:document onvisibilitychange={refreshOnWake} />

<!-- "Play this": active for games still in play, outline for the rest. The winner is already selected and links back to the winner page. -->
{#snippet playButton(game: number, variant: 'active' | 'outline' | 'selected')}
  {#if variant === 'selected'}
    <a class="play selected" href={resolve('/winner')}>Selected</a>
  {:else}
    <form method="POST" action="?/play">
      <input type="hidden" name="game" value={game} />
      <button type="submit" class="play {variant}">Play this</button>
    </form>
  {/if}
{/snippet}

<svelte:head>
  <title>Leaders · Choosy</title>
  <!-- The page takes the winner's ink, so the crown sits on ink. Removed again when leaving the page. -->
  <style>
    body {
      background: #1d1a2b;
      color: #ffffff;
    }
  </style>
</svelte:head>

<main class="screen">
  <div class="top">
    <span class="badge">
      {data.setup.players} players, {timeLabel(data.setup.minutes)}
    </span>
    <a class="again" href={resolve('/new')}>New session</a>
  </div>

  <h1>Leaders</h1>

  {#if winner}
    <section class="card winner" style:background={coverColor(winner.game.name)}>
      <svg class="crown" viewBox="0 0 80 48" aria-hidden="true">
        <path d="M4 44 L10 6 L28 26 L40 2 L52 26 L70 6 L76 44 Z" fill="#f5c451" />
      </svg>
      <p class="role">Winner</p>
      <h2>{winner.game.name}</h2>
      {#if roleOf(winner)}<p class="sub">{roleOf(winner)}</p>{/if}
      {@render playButton(winner.game.id, 'selected')}
    </section>
  {/if}

  {#if standing.length > 0}
    <p class="section">{standing.length > 1 ? 'Still in it' : 'Still in play'}</p>
    <ol class="cards">
      {#each standing as row (row.game.id)}
        <li class="card tie" style:background={coverColor(row.game.name)}>
          <p class="role">{roleOf(row) ?? 'In play'}</p>
          <h2>{row.game.name}</h2>
          <p class="sub">{row.yes} yes</p>
          {@render playButton(row.game.id, 'active')}
        </li>
      {/each}
    </ol>
  {/if}

  {#if fallen.length > 0}
    <p class="section">Fell on the way</p>
    <ol class="list">
      {#each fallen as row (row.game.id)}
        <li>
          <span>
            <span class="name">{row.game.name}</span>
            {#if roleOf(row)}<span class="sub">{roleOf(row)}</span>{/if}
          </span>
          <span class="side">
            {@render playButton(row.game.id, 'outline')}
            <span class="sub">{row.yes} yes</span>
          </span>
        </li>
      {/each}
    </ol>
  {/if}

  {#if others.length > 0}
    <p class="section">Also said yes</p>
    <ol class="list">
      {#each others as row (row.game.id)}
        <li>
          <span class="name">{row.game.name}</span>
          <span class="side">
            {@render playButton(row.game.id, 'outline')}
            <span class="sub">{row.yes} yes</span>
          </span>
        </li>
      {/each}
    </ol>
  {/if}

  {#if data.leaders.length === 0}
    <p class="empty">Nobody has said yes to a game yet.</p>
  {/if}
</main>

<style>
  .screen {
    box-sizing: border-box;
    min-height: 100dvh;
    max-width: 390px;
    margin: 0 auto;
    padding: 2rem 1.25rem 1.5rem;
    background: #1a1d2c;
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }

  h1 {
    margin: 0;
    font-size: 1.75rem;
    font-weight: 900;
  }

  h2 {
    margin: 0;
    font-size: 1.5rem;
    font-weight: 900;
  }

  .section {
    margin: 0;
    font-weight: 700;
  }

  .cards,
  .list {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .list li {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
    padding: 1rem 1.25rem;
    border-radius: 16px;
    background: #ffffff;
    color: #1d1a2b;
    font-weight: 700;
  }
  .list li > span:first-child {
    display: flex;
    flex: 1;
    min-width: 0;
    flex-direction: column;
    gap: 0.125rem;
  }
  .list .side {
    flex: none;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 0.25rem;
  }
  .list .side .sub {
    padding-right: 1.25rem;
  }

  .card {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    padding: 1.25rem;
    border-radius: 20px;
    color: #ffffff;
    background: #2a2638;
  }
  .tie {
    list-style: none;
  }
  .crown {
    position: absolute;
    top: -1.5rem;
    right: 1rem;
    width: 56px;
    height: auto;
  }

  .role {
    margin: 0;
    font-size: 0.9375rem;
    font-weight: 700;
    opacity: 0.85;
  }
  .sub {
    margin: 0;
    font-size: 0.9375rem;
    opacity: 0.8;
  }

  .empty {
    font-size: 1rem;
  }

  .play {
    min-height: 44px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0 1.25rem;
    border-radius: 999px;
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
  .active {
    border: none;
    background: #f5c451;
    color: #1d1a2b;
  }
  .outline {
    border: 2px solid currentColor;
    background: transparent;
    color: inherit;
  }
  .selected {
    border: 2px solid currentColor;
    color: inherit;
    text-decoration: none;
  }
  .card .play {
    align-self: flex-end;
    margin-top: 0.5rem;
  }
  .list li form {
    flex-shrink: 0;
  }

  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: -0.5rem 0 -0.75rem;
  }
  .badge {
    font-size: 1rem;
    font-weight: 500;
  }

  .again {
    min-height: 44px;
    display: flex;
    align-items: center;
    padding: 0 1rem;
    border: 2px solid currentColor;
    border-radius: 999px;
    color: inherit;
    font-size: 0.9375rem;
    font-weight: 700;
    text-decoration: none;
  }
</style>
