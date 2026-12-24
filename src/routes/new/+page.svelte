<script lang="ts">
  import { PLAYER_MAX, PLAYER_MIN, TIME_OPTIONS } from '#lib/core/setup';
  import Shelf from '#lib/components/Shelf.svelte';
  import Stepper from '#lib/components/Stepper.svelte';
  import TimeSlider from '#lib/components/TimeSlider.svelte';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();

  // The setup lives in the query string, so each control links to the page with its own value changed.
  const setupHref = (players: number, minutes: number) =>
    `?${new URLSearchParams({ players: String(players), time: String(minutes) })}`;
</script>

<svelte:head>
  <link
    rel="stylesheet"
    href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;700;900&display=swap"
  />
</svelte:head>

<main class="screen">
  <h1>What are we<br />playing?</h1>

  <Shelf games={data.shelf} />

  <div class="panel">
    <div class="row">
      <span class="label">Players</span>
      <Stepper
        name="players"
        value={data.setup.players}
        min={PLAYER_MIN}
        max={PLAYER_MAX}
        hrefFor={(players) => setupHref(players, data.setup.minutes)}
      />
    </div>

    <TimeSlider
      value={data.setup.minutes}
      options={TIME_OPTIONS}
      hrefFor={(minutes) => setupHref(data.setup.players, minutes)}
    />
  </div>

  <!-- Starting a session comes next: there is no session to create yet. -->
  <button type="button" class="start" disabled>
    Start with {data.fitCount} games
  </button>
</main>

<style>
  :global(body) {
    margin: 0;
    background: #ffc531;
    color: #1d1a2b;
    font-family: 'Rubik', system-ui, sans-serif;
  }

  .screen {
    box-sizing: border-box;
    min-height: 100dvh;
    max-width: 390px;
    margin: 0 auto;
    padding: 2rem 1.25rem 1.5rem;
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }

  h1 {
    margin: 0;
    font-size: 2.5rem;
    font-weight: 900;
    line-height: 1.05;
    letter-spacing: -0.01em;
  }

  .panel {
    box-sizing: border-box;
    background: #ffffff;
    border-radius: 24px;
    padding: 1rem 1.25rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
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
  .start {
    box-sizing: border-box;
    width: 100%;
    min-height: 56px;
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
</style>
