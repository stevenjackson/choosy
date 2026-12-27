<script lang="ts">
  // One trait on a card: its current value, with a prompt underneath. A link, so it opens the answers without JavaScript.
  import type { ResolvedPathname } from '$app/types';

  const { value, prompt, href }: { value: string; prompt: string; href: ResolvedPathname } =
    $props();
</script>

<a class="trait" {href}>
  <span class="value">{value}</span>
  <span class="prompt">{prompt}</span>
</a>

<style>
  .trait {
    min-height: 72px;
    padding: 0.25rem;
    border-radius: 18px;
    background: #ffffff;
    color: #1d1a2b;
    text-decoration: none;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.3125rem;
    text-align: center;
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
