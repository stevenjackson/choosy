<script lang="ts">
  import { goto } from '$app/navigation';
  const {
    value,
    options,
    hrefFor
  }: {
    value: number;
    options: readonly number[];
    hrefFor: (minutes: number) => string;
  } = $props();

  // While the finger is down, show the slider's position. The page only changes when it lifts.
  let dragIndex = $state<number | null>(null);
  $effect(() => {
    void value;
    dragIndex = null;
  });

  const timeLabel = (minutes: number) => {
    if (minutes === 240) return '4+ hours';
    if (minutes < 60) return `${minutes} min`;
    const hours = minutes / 60;
    const text = Number.isInteger(hours) ? String(hours) : hours.toFixed(1);
    return hours === 1 ? '1 hour' : `${text} hours`;
  };

  const shownIndex = $derived(dragIndex ?? options.indexOf(value));
  const shownLabel = $derived(timeLabel(options[shownIndex]));

  function onInput(event: Event) {
    dragIndex = Number((event.currentTarget as HTMLInputElement).value);
  }

  function onCommit(event: Event) {
    const minutes = options[Number((event.currentTarget as HTMLInputElement).value)];
    if (minutes !== value) {
      goto(hrefFor(minutes), { reset: false, replace: true });
    }
  }
</script>

<div class="time">
  <div class="head">
    <span id="time-slider-label">Time we have</span>
    <output for="time-slider" aria-live="polite">{shownLabel}</output>
  </div>
  <input
    id="time-slider"
    type="range"
    min="0"
    max={options.length - 1}
    step="1"
    value={shownIndex}
    aria-labelledby="time-slider-label"
    aria-valuetext={shownLabel}
    oninput={onInput}
    onchange={onCommit}
  />
</div>

<style>
  .time {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .head span {
    font-size: 1rem;
    font-weight: 700;
  }
  .head output {
    font-size: 1.25rem;
    font-weight: 900;
  }
  input[type='range'] {
    box-sizing: border-box;
    width: 100%;
    height: 44px;
    margin: 0;
    accent-color: #1d1a2b;
    cursor: pointer;
  }
  input[type='range']:focus-visible {
    outline: 3px solid #1d1a2b;
    outline-offset: 2px;
  }
</style>
