<script lang="ts">
  import Lineup from '#lib/components/finale/Lineup.svelte';
  import Waiting from '#lib/components/finale/Waiting.svelte';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();
</script>

<svelte:head>
  <title>Final Battle · Choosy</title>
</svelte:head>

{#if data.waiting.length > 0}
  <Waiting waiting={data.waiting} />
{:else}
  <Lineup players={data.setup.players} minutes={data.setup.minutes} champions={data.champions} />
{/if}
