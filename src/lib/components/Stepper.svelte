<script lang="ts">
  import type { ResolvedPathname } from '$app/types';

  const {
    name,
    value,
    min,
    max,
    hrefFor
  }: {
    name: string;
    value: number;
    min: number;
    max: number;
    hrefFor: (value: number) => ResolvedPathname;
  } = $props();

  const atMin = $derived(value <= min);
  const atMax = $derived(value >= max);
</script>

<div class="stepper">
  <a
    class="step"
    href={hrefFor(Math.max(min, value - 1))}
    aria-label="Decrease {name}"
    aria-disabled={atMin}
    tabindex={atMin ? -1 : undefined}
    onclick={(event) => atMin && event.preventDefault()}
    data-sveltekit-reset="false"
    data-sveltekit-replacestate
  >
    <span aria-hidden="true">−</span>
  </a>
  <output class="value" aria-live="polite">{value}</output>
  <a
    class="step"
    href={hrefFor(Math.min(max, value + 1))}
    aria-label="Increase {name}"
    aria-disabled={atMax}
    tabindex={atMax ? -1 : undefined}
    onclick={(event) => atMax && event.preventDefault()}
    data-sveltekit-reset="false"
    data-sveltekit-replacestate
  >
    <span aria-hidden="true">+</span>
  </a>
</div>

<style>
  .stepper {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }
  .step {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    border-radius: 999px;
    background: #eceaf2;
    color: #1d1a2b;
    font-size: 1.5rem;
    font-weight: 700;
    text-decoration: none;
  }
  .step[aria-disabled='true'] {
    opacity: 0.4;
    cursor: default;
  }
  .step:focus-visible {
    outline: 3px solid #1d1a2b;
    outline-offset: 2px;
  }
  .value {
    min-width: 2ch;
    text-align: center;
    font-size: 1.75rem;
    font-weight: 900;
  }
</style>
