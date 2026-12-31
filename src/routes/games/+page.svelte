<script lang="ts">
  import { resolve } from '$app/paths';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();
</script>

<svelte:head>
  <title>Games · Choosy</title>
</svelte:head>

<main class="screen">
  <h1>Games</h1>

  <table>
    <thead>
      <tr>
        <th scope="col">Name</th>
        <th scope="col">Players</th>
        <th scope="col">Minutes</th>
      </tr>
    </thead>
    <tbody>
      {#each data.games as game (game.id)}
        <tr>
          <td>
            <a href={resolve('/games/[id]/edit', { id: String(game.id) })}>{game.name}</a>
          </td>
          <td>{game.minPlayers}–{game.maxPlayers}</td>
          <td>{game.minMinutes}–{game.maxMinutes}</td>
        </tr>
      {/each}
    </tbody>
  </table>
</main>

<style>
  .screen {
    box-sizing: border-box;
    min-height: var(--screen, 100dvh);
    max-width: 720px;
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

  table {
    width: 100%;
    border-collapse: collapse;
    background: #ffffff;
    border-radius: 16px;
    overflow: hidden;
  }
  th,
  td {
    padding: 0.75rem 1rem;
    text-align: left;
    border-bottom: 1px solid #e5e1ee;
  }
  th {
    font-weight: 700;
  }
  td a {
    font-weight: 700;
    color: inherit;
  }
</style>
