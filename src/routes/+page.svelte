<script lang="ts">
  import type { GameSummary } from '#lib/ports/games';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  let game = $state<GameSummary | null>(null);
  let error = $state('');

  async function nextRecommendation() {
    error = '';
    const res = await fetch('/api/recommendation');
    if (!res.ok) {
      error = `Could not get a game (${res.status})`;
      return;
    }
    game = ((await res.json()) as { game: GameSummary }).game;
  }
</script>

<h1>choosy</h1>
<p>Signed in as <strong>{data.person.name}</strong></p>

<button type="button" onclick={nextRecommendation}>Next game</button>

{#if game}
  <p data-testid="recommendation">{game.name}</p>
{/if}
{#if error}
  <p role="alert">{error}</p>
{/if}
