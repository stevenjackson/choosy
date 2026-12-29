<script lang="ts">
  import { resolve } from '$app/paths';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();

  // "Mo", "Mo and Priya", "Mo, Priya and Jun"
  const joinNames = (names: string[]) =>
    names.length <= 1
      ? names.join('')
      : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
</script>

<svelte:head>
  <title>Hunches done · Choosy</title>
</svelte:head>

{#if data.others.length > 0}
  <main class="screen">
    <div class="count">
      <p class="number">{data.gamesLeft}</p>
      <p class="caption">
        games left.{#if data.total > 0}
          {' '}I called {data.called} of {data.total}.{/if}
      </p>
    </div>

    <div class="turn">
      <h1>Now pick a champion</h1>
      <p class="body">
        One game goes to the finale with your name on it. {joinNames(
          data.others.map((other) => other.name)
        )} each send one too.
      </p>
      <a class="deal" href={resolve('/champion')}>Deal me three</a>
    </div>
  </main>
{:else}
  <main class="screen king">
    <div class="count">
      <p class="number">{data.gamesLeft}</p>
      <p class="caption">
        games left.{#if data.total > 0}
          {' '}I called {data.called} of {data.total}.{/if}
      </p>
    </div>

    <div class="turn">
      <h1>King of the hill</h1>
      <p class="body">
        Five games, two at a time. Tap the one you would rather play. Whoever is left on the hill is
        tonight's game.
      </p>
      <a class="deal" href={resolve('/king')}>Start the climb</a>
    </div>
  </main>
{/if}

<style>
  .screen {
    box-sizing: border-box;
    min-height: min(100dvh, 932px);
    max-width: 390px;
    margin: 0 auto;
    padding: 1.5rem 1.25rem 1.25rem;
    display: flex;
    flex-direction: column;
    background: #c8432f;
    color: #ffffff;
  }

  .count {
    margin: 0;
  }
  .number {
    margin: 0;
    font-size: 8.5rem;
    font-weight: 900;
    line-height: 0.85;
    letter-spacing: -0.04em;
  }
  .caption {
    margin: 0.75rem 0 0;
    font-size: 1.0625rem;
    font-weight: 500;
  }

  .turn {
    margin-top: auto;
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }
  h1 {
    margin: 0;
    font-size: 2.75rem;
    font-weight: 900;
    line-height: 1;
    letter-spacing: -0.02em;
  }
  .body {
    margin: 0;
    font-size: 1.0625rem;
    font-weight: 500;
    line-height: 1.4;
  }

  .deal {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 64px;
    border: 0;
    text-decoration: none;
    background: #ffffff;
    color: #1d1a2b;
    font: inherit;
    font-size: 1.375rem;
    font-weight: 900;
    cursor: pointer;
  }

  .king {
    background: #c5dfe8;
    color: #1d1a2b;
  }
  .king .deal {
    background: #1d1a2b;
    color: #ffffff;
  }
</style>
