<script lang="ts">
  import { resolve } from '$app/paths';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();
</script>

<svelte:head>
  <title>Leaders · Choosy</title>
</svelte:head>

<main class="screen">
  <h1>Leaders</h1>

  {#if data.leaders.length > 0}
    <ol class="list">
      {#each data.leaders as row (row.game.id)}
        <li>
          <span class="name">{row.game.name}</span>
          <span class="count">{row.yes} yes</span>
        </li>
      {/each}
    </ol>
  {:else}
    <p class="empty">Nobody has said yes to a game yet.</p>
  {/if}

  <a class="again" href={resolve('/new')}>New session</a>
</main>

<style>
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
    font-size: 1.75rem;
    font-weight: 900;
  }

  .list {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }
  .list li {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    padding: 1rem 1.25rem;
    border-radius: 16px;
    background: #ffffff;
    font-weight: 700;
  }
  .count {
    font-weight: 500;
  }

  .empty {
    font-size: 1rem;
  }

  .again {
    align-self: center;
    min-height: 56px;
    display: flex;
    align-items: center;
    padding: 0 1.5rem;
    border-radius: 999px;
    background: #1d1a2b;
    color: #ffffff;
    font-weight: 700;
    text-decoration: none;
  }
</style>
