<script lang="ts">
  import { PLAYER_MAX, PLAYER_MIN, TIME_OPTIONS } from '#lib/core/setup';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  const PLAYER_CHOICES = Array.from(
    { length: PLAYER_MAX - PLAYER_MIN + 1 },
    (_, i) => PLAYER_MIN + i
  );

  const timeLabel = (minutes: number) => {
    if (minutes === 240) return '4+ hours';
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    if (rest === 0) return hours === 1 ? '1 hour' : `${hours} hours`;
    return `${hours} hr ${rest} min`;
  };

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
  const shelfRows = [shelf.slice(0, 8), shelf.slice(8, 16)];
</script>

<svelte:head>
  <link
    rel="stylesheet"
    href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;700;900&display=swap"
  />
</svelte:head>

<main class="screen">
  <h1>What are we<br />playing?</h1>

  <div class="shelf" aria-hidden="true">
    {#each shelfRows as row, rowIndex (rowIndex)}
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

  <!-- Each control is a radio in one GET form, so every change submits both values and the URL is the setup. -->
  <form method="GET" class="panel" onchange={(event) => event.currentTarget.requestSubmit()}>
    <fieldset>
      <legend>Players</legend>
      <div class="choices">
        {#each PLAYER_CHOICES as players (players)}
          <label class="choice">
            <input
              type="radio"
              name="players"
              value={players}
              checked={players === data.setup.players}
            />
            <span>{players}</span>
          </label>
        {/each}
      </div>
    </fieldset>

    <fieldset>
      <legend>Time we have</legend>
      <div class="choices">
        {#each TIME_OPTIONS as minutes (minutes)}
          <label class="choice">
            <input
              type="radio"
              name="time"
              value={minutes}
              checked={minutes === data.setup.minutes}
            />
            <span>{timeLabel(minutes)}</span>
          </label>
        {/each}
      </div>
    </fieldset>

    <noscript><button type="submit">Update</button></noscript>
  </form>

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

  .panel {
    box-sizing: border-box;
    background: #ffffff;
    border-radius: 24px;
    padding: 1rem 1.25rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }
  fieldset {
    border: 0;
    margin: 0;
    padding: 0;
  }
  legend {
    font-size: 1rem;
    font-weight: 700;
    margin-bottom: 0.5rem;
  }
  .choices {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .choice {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 44px;
    min-height: 44px;
    padding: 0 1rem;
    border-radius: 999px;
    background: #eceaf2;
    font-weight: 500;
    cursor: pointer;
  }
  .choice input {
    position: absolute;
    opacity: 0;
    margin: 0;
    width: 100%;
    height: 100%;
    cursor: pointer;
  }
  .choice:has(input:checked) {
    background: #1d1a2b;
    color: #ffffff;
  }
  .choice:has(input:focus-visible) {
    outline: 3px solid #1d1a2b;
    outline-offset: 2px;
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
