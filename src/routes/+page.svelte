<script lang="ts">
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
</script>

<h1>choosy</h1>
{#if data.email}
  <p>Signed in as <strong>{data.name ?? data.email}</strong></p>
{:else}
  <p>Not signed in. Open this app through Cloudflare Access to see your name.</p>
{/if}
