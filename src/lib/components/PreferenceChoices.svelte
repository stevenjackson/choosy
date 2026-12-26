<script lang="ts">
  import type { FactLabels } from '#lib/core/fact-labels';

  // The choices for one open fact: a direction for each option the fact offers, and Just right.
  // Picking one only reports it; the page decides how to record it.
  const { labels, onchoose }: { labels: FactLabels; onchoose: (value: string) => void } = $props();
</script>

<div class="question">
  <span>{labels.value}. What would be better?</span>
</div>
<div class="choices">
  {#if labels.options.length > 0}
    <div class="directions">
      {#each labels.options as option (option.value)}
        <button type="button" onclick={() => onchoose(option.value)}>{option.label}</button>
      {/each}
    </div>
  {/if}
  <button type="button" class="just-right" onclick={() => onchoose('just-right')}>Just right</button>
</div>

<style>
  .question {
    /* Clears the card's 8px shadow, and sits closer to the choices than to the card. */
    margin: 0.5rem 0 -0.3125rem;
    font-size: 0.9375rem;
    font-weight: 700;
    line-height: 1.3;
    display: flex;
    align-items: center;
    height: 1.3em;
    justify-content: space-between;
  }
  .choices {
    display: flex;
    flex-direction: column;
    gap: 0.8125rem;
    /* Same height as the facts plus Yes/Nope, so the card doesn't resize. */
    min-height: calc(72px + 0.8125rem + 64px);
  }
  .directions {
    display: flex;
    gap: 0.5rem;
  }
  button {
    flex: 1;
    min-height: 64px;
    border: 0;
    border-radius: 18px;
    background: #ffffff;
    color: #1d1a2b;
    font: inherit;
    font-size: 1.0625rem;
    font-weight: 700;
    cursor: pointer;
  }
  .directions button {
    min-height: 72px;
  }
  .just-right {
    background: #ffe9a8;
  }
</style>
