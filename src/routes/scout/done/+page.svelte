<script lang="ts">
  import { resolve } from '$app/paths';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();
</script>

<svelte:head>
  <title>Scout done · Choosy</title>
</svelte:head>

<main class="screen" data-page="purple">
  <div class="count">
    <p class="number">{data.gamesLeft}</p>
    <p class="caption">games left, down from {data.gamesStart}</p>
  </div>

  <div class="turn">
    <h1>My turn to guess</h1>
    <p class="body">
      I have a read on you now. Three games, three sealed guesses. Answer honestly and we'll see if
      I'm right.
    </p>
    <div class="actions">
      <a class="test" href={resolve('/hunch')}>Test me</a>
      <!-- Goes straight to Scout: pick would send them back here, since the round is over. -->
      {#if data.extraGames > 0}
        <a class="more" href={resolve(`/scout?until=${data.until}`)}>
          Wait! Ask me {data.extraGames} more
        </a>
      {/if}
    </div>
  </div>
</main>

<style>
  .screen {
    box-sizing: border-box;
    min-height: min(var(--screen, 100dvh), 932px);
    max-width: 390px;
    margin: 0 auto;
    padding: 1.5rem 1.25rem 1.25rem;
    display: flex;
    flex-direction: column;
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

  .actions {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .actions a {
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .test {
    min-height: 64px;
    background: #ffffff;
    color: #1d1a2b;
    font-size: 1.375rem;
    font-weight: 900;
    text-decoration: none;
  }
  .more {
    min-height: 44px;
    color: inherit;
    font-size: 1.0625rem;
    font-weight: 700;
    text-decoration: underline;
  }
</style>
