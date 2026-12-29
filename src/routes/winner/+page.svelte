<script lang="ts">
  import { gameFacts } from '#lib/core/game';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();
  const source = $derived(data.winner.kind === 'solo' ? 'King of the hill' : 'Dunno');
  const game = $derived(data.winner.game);
</script>

<svelte:head>
  <title>Winner · Choosy</title>
</svelte:head>

<main class="screen">
  <section class="top">
    <p class="source">{source}</p>
    <h1>{game.name}</h1>

    <div class="sun" aria-hidden="true">
      <div class="halo"></div>
      <div class="disc"></div>
    </div>
  </section>


  <section class="bottom">
    {#if game.pitch}<p class="pitch">{game.pitch}</p>{/if}
    <p class="facts">{gameFacts(game)}</p>
  </section>

</main>

<style>
  .screen {
    box-sizing: border-box;
    max-width: 390px;
    margin: 0 auto;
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
