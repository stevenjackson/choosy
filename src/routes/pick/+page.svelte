<script lang="ts">
  import { enhance } from '$app/forms';
  import type { PageProps } from './$types';

  let { data, form }: PageProps = $props();

  // After a click, the action's result is the current game. Before that, the one picked on load.
  const game = $derived(form ? form.game : data.game);
</script>

<h1>choosy</h1>
<p>Signed in as <strong>{data.person.name}</strong></p>

{#if game}
  <p data-testid="recommendation">{game.name}</p>
{/if}

<form method="POST" {@attach enhance()}>
  <button type="submit">Next game</button>
</form>

{#if form?.error}
  <p role="alert">{form.error}</p>
{/if}
