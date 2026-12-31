<script lang="ts">
  import type { Snippet } from 'svelte';

  // The dark, phone-sized page every running finale round sits on.
  const { children }: { children: Snippet } = $props();
</script>

<main>{@render children()}</main>

<style>
  main {
    box-sizing: border-box;
    min-height: min(100dvh, 932px);
    max-width: 390px;
    margin: 0 auto;
    padding: 1.25rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
    overflow: hidden;
    background: #1d1a2b;
    color: #ffffff;
  }
</style>
