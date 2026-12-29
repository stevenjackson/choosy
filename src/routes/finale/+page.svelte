<script lang="ts">
  import { invalidate } from '$app/navigation';
  import Lineup from '#lib/components/finale/Lineup.svelte';
  import Waiting from '#lib/components/finale/Waiting.svelte';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();

  // Support impatient players
  let leftBehind = $state(false);

  const waitingOnPlayers = $derived(data.waiting.length > 0 && !leftBehind);

  // While anyone is still waiting, re-run the server load so the screen follows the shared state.
  $effect(() => {
    if (!waitingOnPlayers) return;
    const timer = setInterval(() => void invalidate('finale:state'), 3000);
    return () => clearInterval(timer);
  });
</script>

<svelte:head>
  <title>Final Battle · Choosy</title>
</svelte:head>

{#if waitingOnPlayers}
  <Waiting waiting={data.waiting} onadvance={() => (leftBehind = true)} />
{:else}
  <Lineup players={data.setup.players} minutes={data.setup.minutes} champions={data.champions} />
{/if}
