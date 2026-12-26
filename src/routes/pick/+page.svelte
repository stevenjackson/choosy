<script lang="ts">
  import { tick } from 'svelte';
  import { resolve } from '$app/paths';
  import Cover from '#lib/components/Cover.svelte';
  import PreferenceChoices from '#lib/components/PreferenceChoices.svelte';
  import FactButton from '#lib/components/FactButton.svelte';
  import type { FactName } from '#lib/core/facts';
  import { timeLabel } from '#lib/core/setup';
  import { factLabels } from '#lib/core/fact-labels';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();

  // The fact being answered, if any. Its answers replace the facts and Yes/Nope.
  let openFact = $state<FactName | null>(null);
  const labelled = $derived(data.facts.map((fact) => ({ name: fact.fact, labels: factLabels(fact) })));
  const open = $derived(labelled.find((fact) => fact.name === openFact));

  // The answer is posted from a hidden form, so the choices themselves stay plain buttons.
  let answerValue = $state('');
  let preferenceForm = $state<HTMLFormElement>();
  async function answer(value: string) {
    answerValue = value;
    await tick();
    preferenceForm?.requestSubmit();
  }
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
    <form method="POST" class="pick">
      <input type="hidden" name="game" value={data.game.id} />
      <div class="card">
        <div class="art">
          <div class="cover"><Cover name={data.game.name} /></div>
          <h1 class={['title', { long: data.game.name.length > 24 }]}>{data.game.name}</h1>
          <button type="button" class="how" disabled>How it plays</button>
        </div>

        <p class="pitch">A short, snappy description goes here.</p>
      </div>

      {#if open}
        <PreferenceChoices labels={open.labels} onchoose={answer} />
      {:else}
        <p class="hint">Tap a fact to change it</p>
        <div class="facts">
          {#each labelled as { name, labels } (name)}
            <FactButton
              value={labels.value}
              prompt={labels.prompt}
              onclick={() => (openFact = name)}
            />
          {/each}
        </div>

        <div class="answers">
          <button type="submit" formaction="?/choice" name="choice" value="no" class="nope">Nope</button>
          <button type="submit" formaction="?/choice" name="choice" value="yes" class="yes">Yes</button>
        </div>
      {/if}
    </form>
    <form bind:this={preferenceForm} method="POST" action="?/preference" hidden>
      <input type="hidden" name="game" value={data.game.id} />
      <input type="hidden" name="fact" value={openFact ?? ''} />
      <input type="hidden" name="value" value={answerValue} />
    </form>
  {:else}
    <p class="empty">No games fit this setup. <a href={resolve('/new')}>Change the setup</a></p>
  {/if}
</main>

<style>
  .screen {
    box-sizing: border-box;
    /* Fills a phone screen, but stops the cover stretching in a tall desktop window. */
    min-height: min(100dvh, 932px);
    max-width: 390px;
    margin: 0 auto;
    padding: 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.8125rem;
  }

  .top {
    display: flex;
    align-items: center;
  }
  .badge {
    display: flex;
    align-items: center;
    height: 44px;
    padding: 0 0.875rem;
    border-radius: 999px;
    background: rgb(255 255 255 / 0.55);
    font-size: 0.9375rem;
    font-weight: 500;
  }

  h2 {
    margin: 0;
    font-size: 1.0625rem;
    font-weight: 700;
    line-height: 1.3;
  }

  .pick {
    display: flex;
    flex-direction: column;
    flex: 1;
    gap: 0.8125rem;
  }
  .card {
    display: flex;
    flex-direction: column;
    flex: 1;
    background: #ffffff;
    border-radius: 24px;
    box-shadow: 0 8px 0 rgb(29 26 43 / 0.18);
    overflow: hidden;
  }

  .art {
    position: relative;
    flex: 1;
    min-height: 220px;
  }
  .cover {
    position: absolute;
    inset: 0;
  }
  .title {
    position: absolute;
    top: 1rem;
    left: 1.125rem;
    right: 1.125rem;
    margin: 0;
    color: #ffffff;
    font-size: 2.375rem;
    font-weight: 900;
    line-height: 1;
    letter-spacing: -0.02em;
    text-shadow: 0 2px 8px rgb(0 0 0 / 0.35);
  }
  .title.long {
    font-size: 1.75rem;
  }
  .how {
    position: absolute;
    left: 0.875rem;
    bottom: 0.875rem;
    padding: 0.375rem 0.75rem;
    border: 0;
    border-radius: 14px;
    background: #ffffff;
    color: #1d1a2b;
    font: inherit;
    font-size: 0.875rem;
    font-weight: 700;
  }

  .pitch {
    margin: 0;
    padding: 0.875rem 1rem;
    font-size: 1.0625rem;
    font-weight: 500;
    line-height: 1.3;
  }

  .hint {
    /* Clears the card's 8px shadow, and sits closer to the facts than to the card. */
    margin: 0.5rem 0 -0.3125rem;
    font-size: 0.9375rem;
    font-weight: 500;
    line-height: 1.3;
  }
  .facts {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.5rem;
  }

  .answers {
    display: flex;
    gap: 0.625rem;
  }
  .answers button {
    min-height: 64px;
    border: 0;
    border-radius: 999px;
    font: inherit;
    cursor: pointer;
  }
  .answers .nope {
    flex: 1;
    background: #ffffff;
    color: #1d1a2b;
    font-size: 1.125rem;
    font-weight: 700;
  }
  .answers .yes {
    flex: 2;
    background: #1d1a2b;
    color: #ffffff;
    font-size: 1.5rem;
    font-weight: 900;
  }

  .empty {
    font-size: 1rem;
  }
</style>
