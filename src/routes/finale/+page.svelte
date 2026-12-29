<script lang="ts">
  import Finale from '#lib/components/Finale.svelte';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();
</script>

<svelte:head>
  <title>Final Battle · Choosy</title>
</svelte:head>

<Finale players={data.setup.players} minutes={data.setup.minutes} champions={data.champions} />
