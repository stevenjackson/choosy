<script lang="ts">
  import { invalidate } from '$app/navigation';
  import Lineup from '#lib/components/finale/Lineup.svelte';
  import Waiting from '#lib/components/finale/Waiting.svelte';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();

  // While anyone is still waiting, re-run the server load so the screen follows the shared state.
  $effect(() => {
    if (data.waiting.length === 0) return;
    const timer = setInterval(() => invalidate('finale:state'), 3000);
    return () => clearInterval(timer);
  });
</script>

<svelte:head>
  <title>Final Battle · Choosy</title>
</svelte:head>

{#if data.waiting.length > 0}
  <Waiting waiting={data.waiting} />
{:else}
  <Lineup players={data.setup.players} minutes={data.setup.minutes} champions={data.champions} />
{/if}
