<script lang="ts">
  // msLeft is 0 when nothing is being timed, which leaves the bar empty.
  const { msLeft, totalMs, pollMs }: { msLeft: number; totalMs: number; pollMs: number } = $props();

  // Where the bar should be by the next poll. It slides there over one poll, so it moves smoothly
  // and corrects itself every time the server answers.
  const percent = $derived(Math.max(0, ((msLeft - pollMs) / totalMs) * 100));
</script>

<div class="time" aria-hidden="true">
  <div class="bar" style:width="{percent}%" style:transition-duration="{pollMs}ms"></div>
</div>

<style>
  .time {
    height: 12px;
    border-radius: 6px;
    overflow: hidden;
    background: #3a3550;
  }
  .bar {
    height: 100%;
    background: #f5c451;
    transition-property: width;
    transition-timing-function: linear;
  }

  @media (prefers-reduced-motion: reduce) {
    .bar {
      transition: none;
    }
  }
</style>
