<script lang="ts">
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
</script>

<h1>choosy</h1>
<p>Signed in as <strong>{data.person.name}</strong></p>
