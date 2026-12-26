<script lang="ts">
  // One fact on a card: its current value, with a prompt underneath. Tapping it opens the answers.
  const { value, prompt, onclick }: { value: string; prompt: string; onclick: () => void } = $props();
</script>

<button type="button" class="fact" {onclick}>
  <span class="value">{value}</span>
  <span class="prompt">{prompt}</span>
</button>

<style>
  .fact {
    min-height: 72px;
    padding: 0.25rem;
    border: 0;
    border-radius: 18px;
    background: #ffffff;
    color: #1d1a2b;
    font: inherit;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.3125rem;
    cursor: pointer;
  }
  .value {
    font-size: 0.9375rem;
    font-weight: 700;
    line-height: 1.1;
  }
  .prompt {
    font-size: 0.8125rem;
    font-weight: 400;
    line-height: 1.1;
  }
</style>
