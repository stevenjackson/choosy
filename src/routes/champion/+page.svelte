<script lang="ts">
  import { timeLabel } from '#lib/core/setup';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();
</script>

<svelte:head>
  <title>Champion · Choosy</title>
</svelte:head>

<main class="screen">
  <div class="top">
    <span class="badge">
      {data.setup.players} players, {timeLabel(data.setup.minutes)}
    </span>
  </div>

  <h1>Who fights for you?</h1>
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
    background: #c8432f;
    color: #ffffff;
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

  h1 {
    margin: 1.5rem 0 0;
    font-size: 2.25rem;
    font-weight: 900;
    line-height: 1;
    letter-spacing: -0.02em;
  }
</style>
