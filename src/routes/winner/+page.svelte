<script lang="ts">
  import { gameFacts } from '#lib/core/game';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();
</script>

<svelte:head>
  <title>Winner · Choosy</title>
</svelte:head>

<main class="screen">
  <section class="top">
    <p class="source">{data.source}</p>
    <h1>{data.game?.name}</h1>

    <div class="sun" aria-hidden="true">
      <div class="halo"></div>
      <div class="disc"></div>
    </div>
  </section>

  {#if data.game}
    <section class="bottom">
      {#if data.game.pitch}<p class="pitch">{data.game.pitch}</p>{/if}
      <p class="facts">{gameFacts(data.game)}</p>
    </section>
  {/if}
</main>

<style>
  .screen {
    box-sizing: border-box;
    min-height: 100vh;
    background: #1a1d2c;
    color: #ffffff;
    font-family: 'Rubik', system-ui, sans-serif;
  }

  .top {
    position: relative;
    overflow: hidden;
    height: 62vh;
    padding: 2rem 1.5rem 0;
    background: #26395c;
  }

  .bottom {
    padding: 2rem 1.5rem;
  }

  .pitch {
    margin: 0 0 0.75rem;
    font-size: 1.375rem;
    font-weight: 700;
    line-height: 1.3;
  }

  .facts {
    margin: 0;
    font-size: 1.125rem;
    font-weight: 500;
  }

  .source {
    margin: 0;
    font-size: 1.125rem;
    font-weight: 600;
  }

  h1 {
    margin: 0.5rem 0 0;
    font-size: 3rem;
    font-weight: 800;
    line-height: 1.05;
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
