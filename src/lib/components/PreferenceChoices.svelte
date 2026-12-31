<script lang="ts">
  import type { TraitLabels } from '#lib/core/traits';
  import { fitStatus } from '#lib/core/traits/fit-status';

  // The choices for one open trait: an answer for each option the trait offers, and Just right.
  const { labels, formId }: { labels: TraitLabels; formId: string } = $props();
</script>

<div class="question">
  <span>{labels.value}. What would be better?</span>
</div>
<div class="choices">
  {#if labels.options.length > 0}
    <div class="answers">
      {#each labels.options as option (option.value)}
        <button
          type="submit"
          form={formId}
          name="value"
          value={option.value}
          disabled={fitStatus(option).disabled}
        >
          <p>{option.label}</p>
          <p>{fitStatus(option).subLabel}</p>
        </button>
      {/each}
    </div>
  {/if}
  <button type="submit" form={formId} name="value" value="just-right" class="just-right">
    Just right
  </button>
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
    /* Same height as the traits plus Yes/Nope, so the card doesn't resize. */
    min-height: calc(72px + 0.8125rem + 64px);
  }
  .answers {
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
  .answers button {
    min-height: 72px;
  }
  .answers button p + p {
    font-size: 0.8125rem;
    font-weight: 400;
  }
  .just-right {
    background: #ffe9a8;
  }
</style>
