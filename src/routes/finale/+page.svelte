<script lang="ts">
  import { invalidate } from '$app/navigation';
  import Lineup from '#lib/components/finale/Lineup.svelte';
  import Trapdoor from '#lib/components/finale/Trapdoor.svelte';
  import Waiting from '#lib/components/finale/Waiting.svelte';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();

  // Support impatient players
  let leftBehind = $state(false);

  const phase = $derived(data.phase === 'waiting' && leftBehind ? 'lineup' : data.phase);

  // Faster once the finale is running, since a game is only up for a few seconds.
  const pollMs = $derived(phase === 'waiting' || phase === 'lineup' ? 3000 : 500);

  // Re-run the server load in every phase, so this phone notices when someone else moves the finale on.
  $effect(() => {
    const timer = setInterval(() => void invalidate('finale:state'), pollMs);
    return () => clearInterval(timer);
  });
</script>

<svelte:head>
  <title>Final Battle · Choosy</title>
</svelte:head>

{#if phase === 'waiting'}
  <Waiting waiting={data.waiting} onadvance={() => (leftBehind = true)} />
{:else if phase === 'lineup'}
  <Lineup players={data.setup.players} minutes={data.setup.minutes} champions={data.champions} />
{:else if data.phase === 'trapdoor'}
  <Trapdoor
    finalists={data.champions}
    stage={data.stage}
    saved={data.saved}
    fallen={data.fallen}
    yourSave={data.yourSave}
    {pollMs}
  />
{/if}
