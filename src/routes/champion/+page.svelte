<script lang="ts">
  import PickForUsButton from '#lib/components/PickForUsButton.svelte';
  import { estimatedMinutes, timeLabel } from '#lib/core/setup';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();

  const LABELS = {
    best: 'Your best match',
    group: 'Matches group',
    'long-shot': 'Long shot'
  } as const;

  let selectedId = $state<number | null>(null);
  const selected = $derived(data.champions.find((card) => card.game.id === selectedId) ?? null);

  const pick = (id: number) => {
    selectedId = selectedId === id ? null : id;
  };
</script>

<svelte:head>
  <title>Champion · Choosy</title>
</svelte:head>

<main class="screen">
  <div class="top">
    <span class="badge">
      {data.setup.players} players, {timeLabel(data.setup.minutes)}
    </span>
    <PickForUsButton />
  </div>

  <h1>Who fights for you?</h1>

  <ul class="cards">
    {#each data.champions as card (card.game.id)}
      <li class={['card', card.kind, { open: selectedId === card.game.id }]}>
        <button
          type="button"
          class="pick"
          aria-expanded={selectedId === card.game.id}
          onclick={() => pick(card.game.id)}
        >
          <span class="label">{LABELS[card.kind]}</span>
          <h2>{card.game.name}</h2>
        </button>
        {#if selectedId === card.game.id}
          <div class="details">
            {#if card.game.pitch}
              <p class="pitch">{card.game.pitch}</p>
            {/if}
            <p class="time">{timeLabel(estimatedMinutes(card.game))}</p>
          </div>
        {/if}
      </li>
    {/each}
  </ul>

  {#if data.champions.length === 0}
    <p class="empty">Nothing left to deal. Send in "I'm easy" to sit this one out.</p>
  {/if}

  {#if data.champions.length > 0}
    <form class="footer" method="POST" action="?/submit">
      <input type="hidden" name="game" value={selected?.game.id ?? ''} />
      <input type="hidden" name="kind" value={selected?.kind ?? ''} />
      <button type="submit" class="tap" disabled={!selected}>
        {selected ? `Send in ${selected.game.name}` : 'Tap a game'}
      </button>
    </form>

    <form class="redeal" method="POST" action="?/redeal">
      <input
        type="hidden"
        name="seen"
        value={[...data.seen, ...data.champions.map((card) => card.game.id)].join(',')}
      />
      <button type="submit" class="easy-button">Deal three more</button>
    </form>
  {/if}

  <form class="easy" method="POST" action="?/submit">
    <button type="submit" class="easy-button">I'm easy</button>
  </form>
</main>

<style>
  .screen {
    box-sizing: border-box;
    min-height: min(100dvh, 932px);
    max-width: 390px;
    margin: 0 auto;
    padding: 1.25rem 1.25rem 1.25rem;
    display: flex;
    flex-direction: column;
    background: #c8432f;
    color: #ffffff;
  }

  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .badge {
    font-size: 1rem;
    font-weight: 500;
  }

  h1 {
    margin: 1.5rem 0 0;
    font-size: 2.25rem;
    font-weight: 900;
    line-height: 1;
    letter-spacing: -0.02em;
  }

  .cards {
    list-style: none;
    margin: 1.5rem -1.25rem 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .card {
    background: #664f99;
  }
  .pick {
    display: block;
    width: 100%;
    padding: 1.25rem;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .details {
    padding: 0 1.25rem 1.25rem;
  }
  .pitch {
    margin: 0;
    font-size: 1rem;
    font-weight: 500;
    line-height: 1.4;
  }
  .time {
    margin: 0.75rem 0 0;
    font-size: 1rem;
    font-weight: 700;
  }
  .card.group {
    background: #243656;
  }
  .label {
    display: inline-block;
    padding: 0.25rem 0.75rem;
    border-radius: 999px;
    background: #ffffff;
    color: #1d1a2b;
    font-size: 0.875rem;
    font-weight: 700;
  }
  h2 {
    margin: 0.75rem 0 0;
    font-size: 1.75rem;
    font-weight: 900;
    line-height: 1.05;
    letter-spacing: -0.02em;
  }

  .footer {
    margin-top: auto;
    padding-top: 1.5rem;
  }
  .tap {
    width: 100%;
    min-height: 64px;
    border: 0;
    border-radius: 12px;
    background: #1d1a2b;
    color: #ffffff;
    font: inherit;
    font-size: 1.375rem;
    font-weight: 900;
    cursor: default;
  }
  .redeal,
  .empty {
    margin: 1.5rem 0 0;
    font-size: 1.0625rem;
    font-weight: 500;
    line-height: 1.4;
  }
  .easy {
    margin-top: 0.75rem;
  }
  .easy-button {
    width: 100%;
    min-height: 56px;
    border: 2px solid #ffffff;
    border-radius: 12px;
    background: none;
    color: #ffffff;
    font: inherit;
    font-size: 1.125rem;
    font-weight: 900;
    cursor: pointer;
  }
</style>
