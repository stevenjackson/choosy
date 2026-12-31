<script lang="ts">
  import Cover from '#lib/components/Cover.svelte';
  import PickForUsButton from '#lib/components/PickForUsButton.svelte';
  import PreferenceChoices from '#lib/components/PreferenceChoices.svelte';
  import TraitButton from '#lib/components/TraitButton.svelte';
  import ScoutShelf from '#lib/components/ScoutShelf.svelte';
  import SetupBadge from '#lib/components/SetupBadge.svelte';
  import { traitLabels } from '#lib/core/traits';
  import { enhance } from '$app/forms';
  import { resolve } from '$app/paths';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();

  // The trait being answered, if any (from the URL). Its answers replace the traits and Yes/Nope.
  const labelled = $derived(
    data.traits.map((trait) => ({ name: trait.trait, labels: traitLabels(trait) }))
  );
  const open = $derived(labelled.find((trait) => trait.name === data.openTrait));

  // Only set while playing the extra games they asked for, so those links and forms lead back to more of them.
  const untilQuery = $derived(data.until ? `&until=${data.until}` : '');
  const countdown = $derived(data.extraLeft === 1 ? 'Last one' : `${data.extraLeft} to go`);
</script>

<svelte:head>
  <title>What about? · Choosy</title>
</svelte:head>

<main class="screen">
  <div class="top">
    <SetupBadge players={data.setup.players} minutes={data.setup.minutes} />
    <PickForUsButton />
  </div>

  <ScoutShelf spines={data.shelf} />

  <h2>
    What about?
    {#if data.extraLeft > 0}
      <span class="countdown">{countdown}</span>
    {/if}
  </h2>

  <!-- Enhanced so a vote updates this page in place, which lets the shelf's spines fall. -->
  <form method="POST" class="pick" {@attach enhance()}>
    <input type="hidden" name="until" value={data.until} />
    <div class="card">
      <div class="art">
        <div class="cover"><Cover name={data.game.name} /></div>
        <h1 class={['title', { long: data.game.name.length > 24 }]}>{data.game.name}</h1>
        <button type="button" class="how" disabled>How it plays</button>
      </div>

      <p class="pitch">{data.game.pitch ?? "It's a secret to everybody"}</p>
    </div>

    {#if open}
      <PreferenceChoices labels={open.labels} formId="preference" />
    {:else}
      <p class="hint">Tap a fact to change it</p>
      <div class="traits">
        {#each labelled as { name, labels } (name)}
          <TraitButton
            value={labels.value}
            prompt={labels.prompt}
            href={resolve(`/scout/[game]?trait=${name}${untilQuery}`, {
              game: String(data.game.id)
            })}
          />
        {/each}
      </div>

      <div class="answers">
        <button type="submit" formaction="?/choice" name="choice" value="no" class="nope">
          Nope
        </button>
        <button type="submit" formaction="?/choice" name="choice" value="yes" class="yes">
          Yes
        </button>
      </div>
    {/if}
  </form>
  <!-- The preference choices submit this form by id, so no JavaScript is needed to record them. -->
  <form id="preference" method="POST" action="?/preference" hidden {@attach enhance()}>
    <input type="hidden" name="trait" value={open?.name ?? ''} />
    <input type="hidden" name="until" value={data.until} />
  </form>
</main>

<style>
  .screen {
    box-sizing: border-box;
    /* Fills a phone screen, but stops the cover stretching in a tall desktop window. */
    min-height: min(var(--screen, 100dvh), 932px);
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
    gap: 0.5rem;
  }

  h2 {
    margin: 0;
    font-size: 1.0625rem;
    font-weight: 700;
    line-height: 1.3;
  }

  .countdown {
    font-weight: 500;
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
    min-height: 6.5rem;
    overflow: hidden;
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
    /* Art under 9rem tall only has room for the name, so this drops out of sight below it. */
    bottom: calc(0.875rem - max(0px, 9rem - 100%) * 100);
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
    /* Clears the card's 8px shadow, and sits closer to the traits than to the card. */
    margin: 0.5rem 0 -0.3125rem;
    font-size: 0.9375rem;
    font-weight: 500;
    line-height: 1.3;
  }
  .traits {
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
</style>
