<script lang="ts">
  import { timeLabel } from '#lib/core/setup';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();
</script>

<svelte:head>
  <title>King of the hill · Choosy</title>
</svelte:head>

<main class="screen">
  <div class="top">
    <span class="badge">
      {data.setup.players} players, {timeLabel(data.setup.minutes)}
    </span>
  </div>

  <div class="heading">
    <h1>Who holds the hill?</h1>
    <p class="challengers">{data.challengers} challengers left</p>
  </div>
</main>

<style>
  .screen {
    box-sizing: border-box;
    min-height: min(100dvh, 932px);
    max-width: 390px;
    margin: 0 auto;
    padding: 1.25rem 1.25rem 1.25rem;
    display: flex;
    flex-direction: column;
    background: #c5dfe8;
    color: #1d1a2b;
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
</style>
