<script lang="ts">
  import { untrack } from 'svelte';
  import { SvelteURLSearchParams } from 'svelte/reactivity';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import {
    FILTERS,
    hasFilter,
    PLAYER_MAX,
    PLAYER_MIN,
    TIME_OPTIONS,
    withFilter,
    type FilterName,
    type Setup
  } from '#lib/core/setup';
  import Shelf from '#lib/components/Shelf.svelte';
  import Stepper from '#lib/components/Stepper.svelte';
  import TimeSlider from '#lib/components/TimeSlider.svelte';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();

  // The session that was current when this page opened. Changing the setup reloads the data, so keep the first one:
  // if it's no longer the current session when they press Start, someone else has started one.
  const openedWith = untrack(() => data.sessionId);

  // The setup lives in the query string, so each control links to the page with its own value changed.
  // Filters are only written when some are on, so the default setup keeps a plain URL.
  const FILTER_NAMES = Object.keys(FILTERS) as FilterName[];

  const setupHref = (setup: Setup) => {
    const params = new SvelteURLSearchParams({
      players: String(setup.players),
      time: String(setup.minutes)
    });
    const on = FILTER_NAMES.filter((name) => hasFilter(setup, name));
    if (on.length > 0) params.set('filters', on.join(','));
    return resolve(`/new?${params}`);
  };

  // A switch change reloads the page with that one filter flipped.
  const toggleFilter = (name: FilterName, on: boolean) =>
    goto(setupHref({ ...data.setup, filters: withFilter(data.setup, name, on) }));

  // Back can restore this page from memory with an old openedWith. Going back to change the setup should start over, so reload.
  function reloadIfRestored(event: PageTransitionEvent) {
    if (event.persisted) location.reload();
  }
</script>

<svelte:window onpageshow={reloadIfRestored} />

<main class="screen">
  <h1>What are we playing?</h1>

  <Shelf games={data.shelf} />

  <div class="panel">
    <div class="row">
      <span class="label">Players</span>
      <Stepper
        name="players"
        value={data.setup.players}
        min={PLAYER_MIN}
        max={PLAYER_MAX}
        hrefFor={(players: number) => setupHref({ ...data.setup, players })}
      />
    </div>

    <TimeSlider
      value={data.setup.minutes}
      options={TIME_OPTIONS}
      hrefFor={(minutes: number) => setupHref({ ...data.setup, minutes })}
    />

    <details class="advanced">
      <summary>Advanced</summary>
      {#each FILTER_NAMES as name (name)}
        <button
          type="button"
          class="row filter"
          role="switch"
          aria-checked={hasFilter(data.setup, name)}
          onclick={() => toggleFilter(name, !hasFilter(data.setup, name))}
        >
          <span class="label">{FILTERS[name].label}</span>
          <span class="switch {hasFilter(data.setup, name) ? 'on' : ''}" aria-hidden="true">
            <span class="knob"></span>
          </span>
        </button>
      {/each}
    </details>
  </div>

  <!-- The setup travels in the URL, so the first pick starts from the same numbers. -->
  {#if data.fitCount > 0}
    <form method="POST" class="start-form">
      <input type="hidden" name="openedWith" value={openedWith ?? ''} />
      <button type="submit" class="start">Start with {data.fitCount} games</button>
    </form>
  {:else}
    <button type="button" class="start" disabled>No games fit</button>
  {/if}

  <!-- Home finds the current session, or comes back here if there isn't one. It never creates one. -->
  <a class="join" href={resolve('/')}>
    {data.sessionId ? 'Rejoin session' : 'Join existing session'}
  </a>
</main>

<style>
  .screen {
    box-sizing: border-box;
    min-height: min(var(--screen, 100dvh), 932px);
    max-width: 390px;
    margin: 0 auto;
    padding: 1rem 1.25rem 0.5rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  h1 {
    margin: 0;
    font-size: 1.75rem;
    font-weight: 900;
    line-height: 1;
    letter-spacing: -0.01em;
    white-space: nowrap;
  }

  .panel {
    box-sizing: border-box;
    background: #ffffff;
    border-radius: 24px;
    padding: 0.5rem 1.25rem;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .label {
    font-size: 1rem;
    font-weight: 700;
  }
  .advanced summary {
    box-sizing: border-box;
    width: 100%;
    min-height: 56px;
    display: flex;
    align-items: center;
    font-size: 1rem;
    font-weight: 700;
    cursor: pointer;
    list-style: none;
  }
  .advanced summary::-webkit-details-marker {
    display: none;
  }
  /* A chevron on the right says the summary opens, and turns when it's open. */
  .advanced summary::after {
    content: '▸';
    margin-left: auto;
    font-size: 1.75rem;
    line-height: 1;
    transition: transform 0.2s;
  }
  .advanced[open] summary::after {
    transform: rotate(90deg);
  }
  .filter {
    box-sizing: border-box;
    width: 100%;
    min-height: 44px;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  .switch {
    position: relative;
    flex: none;
    width: 51px;
    height: 31px;
    border-radius: 999px;
    background: #d1d1d6;
    transition: background 0.2s;
  }
  .switch.on {
    background: #1d1a2b;
  }
  .knob {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 27px;
    height: 27px;
    border-radius: 50%;
    background: #ffffff;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
    transition: transform 0.2s;
  }
  .switch.on .knob {
    transform: translateX(20px);
  }
  .start-form {
    margin-top: auto;
  }
  .start {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    min-height: 56px;
    text-decoration: none;
    margin-top: auto;
    border: 0;
    border-radius: 999px;
    background: #1d1a2b;
    color: #ffffff;
    font: inherit;
    font-size: 1rem;
    font-weight: 700;
    cursor: pointer;
  }
  .start:disabled {
    opacity: 0.6;
    cursor: default;
  }
  .join {
    min-height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-top: -0.5rem;
    color: inherit;
    font-weight: 700;
  }
</style>
