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

  // Stand-in until the server sends the shelf. Spine color and ink are placeholders for real covers.
  const SAMPLE_SHELF: { name: string; color: string; ink: string; fits: boolean }[] = [
    { name: 'Ticket to Ride', color: '#C8402F', ink: '#FFFFFF', fits: true },
    { name: 'Pandemic', color: '#1D3557', ink: '#FFFFFF', fits: true },
    { name: 'Dominion', color: '#6A4C9C', ink: '#FFFFFF', fits: true },
    { name: 'The Crew', color: '#14213D', ink: '#FFFFFF', fits: true },
    { name: 'Azul', color: '#EAF2F8', ink: '#1D1A2B', fits: true },
    { name: 'Codenames', color: '#EADBC0', ink: '#1D1A2B', fits: true },
    { name: 'Root', color: '#E07A3A', ink: '#1D1A2B', fits: true },
    { name: 'Wingspan', color: '#BFE0EA', ink: '#1D1A2B', fits: true },
    { name: 'Sushi Go!', color: '#F4A7A0', ink: '#1D1A2B', fits: true },
    { name: 'Clank!', color: '#2E2456', ink: '#FFFFFF', fits: true },
    { name: 'King of Tokyo', color: '#F6C02B', ink: '#1D1A2B', fits: true },
    { name: "Aeon's End", color: '#3B1A34', ink: '#FFFFFF', fits: true },
    { name: 'Decrypto', color: '#D9E4D0', ink: '#1D1A2B', fits: true },
    { name: 'Catan', color: '#F0A830', ink: '#1D1A2B', fits: true },
    { name: 'Just One', color: '#FF7F6B', ink: '#1D1A2B', fits: true },
    { name: 'Cosmic Encounter', color: '#2B2767', ink: '#FFFFFF', fits: true },
    { name: 'Spirit Island', color: '#F2E3A0', ink: '#1D1A2B', fits: false }
  ];

  // First pass: the first 16 games, in two rows of eight.
  const shelf = SAMPLE_SHELF.slice(0, 16);
</script>

<svelte:head>
  <link
    rel="stylesheet"
    href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;700;900&display=swap"
  />
</svelte:head>

<main class="screen">
  <h1>What are we<br />playing?</h1>

  <Shelf games={shelf} />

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
