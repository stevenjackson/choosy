<script lang="ts">
  import { resolve } from '$app/paths';
  import Cover from '#lib/components/Cover.svelte';
  import { timeLabel } from '#lib/core/setup';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();
</script>

<svelte:head>
  <title>What about? · Choosy</title>
</svelte:head>

<main class="screen">
  <div class="top">
    <span class="badge">
      {data.setup.players} players, {timeLabel(data.setup.minutes)}
    </span>
  </div>

  <h2>What about?</h2>

  {#if data.game}
    <form method="POST" class="card">
      <input type="hidden" name="game" value={data.game.id} />
      <div class="art">
        <Cover name={data.game.name} />
        <h1 class="title">{data.game.name}</h1>
        <button type="button" class="how" disabled>How it plays</button>
      </div>

      <p class="pitch">A short, snappy description goes here.</p>

      <p class="hint">Tap a fact to change it</p>
      <div class="facts">
        {#each data.facts as fact (fact.fact)}
          {#if fact.fact === 'playtime'}
            <button type="button" class="fact">
              <span class="value">{timeLabel(Math.round(fact.value))}</span>
              <span class="prompt">Shorter, longer?</span>
            </button>
          {/if}
        {/each}
      </div>

      <div class="answers">
        <button type="submit" name="choice" value="no" class="nope">Nope</button>
        <button type="submit" name="choice" value="yes" class="yes">Yes</button>
      </div>
    </form>
  {:else}
    <p class="empty">No games fit this setup. <a href={resolve('/new')}>Change the setup</a></p>
  {/if}
</main>

<style>
  .screen {
    box-sizing: border-box;
    min-height: 100dvh;
    max-width: 390px;
    margin: 0 auto;
    padding: 1.5rem 1.25rem 1.5rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .top {
    display: flex;
    align-items: center;
  }
  .badge {
    padding: 0.5rem 1rem;
    border-radius: 999px;
    background: #fff3cf;
    font-size: 0.9375rem;
    font-weight: 700;
  }

  h2 {
    margin: 0.5rem 0 0;
    font-size: 1.75rem;
    font-weight: 900;
    line-height: 1.1;
  }

  .card {
    display: flex;
    flex-direction: column;
    flex: 1;
    background: #ffffff;
    border-radius: 24px;
    overflow: hidden;
  }

  .art {
    position: relative;
    height: 240px;
    flex-shrink: 0;
  }
  .title {
    position: absolute;
    top: 1rem;
    left: 1.25rem;
    right: 1.25rem;
    margin: 0;
    color: #ffffff;
    font-size: 1.75rem;
    font-weight: 900;
    line-height: 1.05;
    text-shadow: 0 2px 8px rgb(0 0 0 / 0.35);
  }
  .how {
    position: absolute;
    left: 1rem;
    bottom: 1rem;
    min-height: 44px;
    padding: 0 1rem;
    border: 0;
    border-radius: 999px;
    background: #ffffff;
    color: #1d1a2b;
    font: inherit;
    font-size: 0.9375rem;
    font-weight: 500;
  }

  .pitch {
    margin: 0;
    padding: 1rem 1.25rem;
    font-size: 1.0625rem;
    font-weight: 500;
    line-height: 1.4;
  }

  .hint {
    margin: 0;
    padding: 0 1rem;
    font-size: 0.9375rem;
    font-weight: 700;
  }
  .facts {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.5rem;
    margin-top: 0.5rem;
    padding: 0 1rem;
  }
  .fact {
    min-height: 88px;
    padding: 0.5rem;
    border: 0;
    border-radius: 20px;
    background: #fff3cf;
    color: #1d1a2b;
    font: inherit;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.25rem;
    cursor: pointer;
  }
  .fact .value {
    font-size: 1rem;
    font-weight: 800;
  }
  .fact .prompt {
    font-size: 0.8125rem;
    font-weight: 500;
  }

  .answers {
    display: flex;
    gap: 0.75rem;
    margin-top: auto;
    padding: 0 1rem 1rem;
  }
  .answers button {
    flex: 1;
    min-height: 56px;
    border: 0;
    border-radius: 999px;
    font: inherit;
    font-size: 1rem;
    font-weight: 700;
    cursor: pointer;
  }
  .nope {
    background: #eceaf2;
    color: #1d1a2b;
  }
  .yes {
    background: #1d1a2b;
    color: #ffffff;
  }

  .empty {
    font-size: 1rem;
  }
</style>
