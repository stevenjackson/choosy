<script lang="ts">
  import { resolve } from '$app/paths';
  import ChoicePicker from '#lib/components/ChoicePicker.svelte';
  import { TRAITS } from '#lib/core/traits';
  import type { PageProps } from './$types';

  const { data, form }: PageProps = $props();
</script>

<svelte:head>
  <title>Edit {data.game.name} · Choosy</title>
</svelte:head>

<main class="screen">
  <a class="back" href={resolve('/games')}>← Games</a>

  <h1>{data.game.name}</h1>

  <form class="fields" method="POST">
    {#if form?.message}
      <p class="error">{form.message}</p>
    {/if}

    <label>
      Name
      <input type="text" name="name" value={data.game.name} />
    </label>

    <label>
      Pitch
      <textarea name="pitch">{data.game.pitch ?? ''}</textarea>
    </label>

    <div class="row">
      <label>
        Min players
        <input type="number" name="minPlayers" min="1" value={data.game.minPlayers} />
      </label>
      <label>
        Max players
        <input type="number" name="maxPlayers" min="1" value={data.game.maxPlayers} />
      </label>
    </div>

    <label>
      Recommended players
      <input
        type="number"
        name="recommendedMinPlayers"
        min="1"
        value={data.game.recommendedMinPlayers ?? ''}
      />
    </label>

    <div class="row">
      <label>
        Min minutes
        <input type="number" name="minMinutes" min="0" value={data.game.minMinutes} />
      </label>
      <label>
        Max minutes
        <input type="number" name="maxMinutes" min="0" value={data.game.maxMinutes} />
      </label>
    </div>

    <ChoicePicker name="teamMode" trait={TRAITS.teamMode} selected={data.game.teamMode} />

    <button type="submit" class="save">Save</button>
  </form>
</main>

<style>
  .screen {
    box-sizing: border-box;
    min-height: var(--screen, 100dvh);
    max-width: 390px;
    margin: 0 auto;
    padding: 2rem 1.25rem 1.5rem;
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }

  .back {
    color: inherit;
    font-weight: 700;
    text-decoration: none;
  }

  h1 {
    margin: 0;
    font-size: 1.75rem;
    font-weight: 900;
  }

  .fields {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }
  label {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    flex: 1;
    font-weight: 700;
  }
  input,
  textarea {
    box-sizing: border-box;
    width: 100%;
    min-height: 48px;
    padding: 0 0.9rem;
    border: 1px solid #d6d0e3;
    border-radius: 12px;
    background: #ffffff;
    font: inherit;
    font-weight: 500;
  }
  textarea {
    min-height: 96px;
    padding: 0.7rem 0.9rem;
    resize: vertical;
  }
  .row {
    display: flex;
    gap: 0.75rem;
  }
  .error {
    margin: 0;
    font-weight: 700;
    color: #b00020;
  }
  .save {
    align-self: center;
    min-height: 56px;
    padding: 0 1.5rem;
    border: none;
    border-radius: 999px;
    background: #1d1a2b;
    color: #ffffff;
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
</style>
