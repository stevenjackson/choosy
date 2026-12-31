<script lang="ts">
  import './layout.css';
  import type { LayoutProps } from './$types';

  let { children }: LayoutProps = $props();
</script>

<svelte:head>
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <link
    rel="stylesheet"
    href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;700;900&display=swap"
  />
</svelte:head>

{@render children()}
