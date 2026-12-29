<script lang="ts">
  import { gameFacts } from '#lib/core/game';
  import { estimatedMinutes, timeLabel } from '#lib/core/setup';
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

  {#if data.recommended.length}
    <section class="next">
      <h2>Recommended next</h2>
      <ul>
        {#each data.recommended as option (option.id)}
          <li>
            <span class="name">{option.name}</span>
            <span class="time">{timeLabel(Math.round(estimatedMinutes(option)))}</span>
          </li>
        {/each}
      </ul>
    </section>
  {/if}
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

  .next {
    padding: 0 1.5rem 2rem;
  }

  .next h2 {
    margin: 0 0 0.75rem;
    font-size: 1rem;
    font-weight: 700;
  }

  .next ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .next li {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.5rem 0;
    font-size: 1rem;
  }

  .name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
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
