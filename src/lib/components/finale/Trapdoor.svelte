<script lang="ts">
  import { enhance } from '$app/forms';
  import Doors from '#lib/components/finale/Doors.svelte';
  import GameCard from '#lib/components/finale/GameCard.svelte';
  import Rope from '#lib/components/finale/Rope.svelte';
  import Screen from '#lib/components/finale/Screen.svelte';
  import TimeBar from '#lib/components/finale/TimeBar.svelte';
  import { coverColor } from '#lib/components/cover-color';
  import { COUNTDOWN_MS } from '#lib/core/finale/round-one';

  // One game in the finale. holder is who sent it, reading "Yours" for the viewer's own champion.
  export type TrapdoorFinalist = { id: number; game: string; holder: string };

  // What is happening right now. doomed means nobody can save the game, so there's no countdown. by is who saved the game: a name, or "You".
  export type TrapdoorStage =
    | { kind: 'up'; game: number; youCanSave: boolean; doomed: boolean; msLeft: number }
    | { kind: 'saved'; game: number; by: string; msLeft: number }
    | { kind: 'fell'; game: number; msLeft: number }
    | { kind: 'over' };

  const {
    finalists,
    stage,
    saved,
    fallen,
    yourSave,
    pollMs
  }: {
    // In the order they come up.
    finalists: TrapdoorFinalist[];
    stage: TrapdoorStage;
    saved: { game: number; by: string }[];
    fallen: number[];
    // The game you used your save on, or null if you still have it.
    yourSave: number | null;
    pollMs: number;
  } = $props();

  const current = $derived(
    stage.kind === 'over' ? undefined : finalists.find(({ id }) => id === stage.game)
  );
  const savedBy = $derived(new Map(saved.map(({ game, by }) => [game, by])));
  const yourSaveName = $derived(finalists.find(({ id }) => id === yourSave)?.game);

  // Only a game someone can save has a countdown.
  const countdown = $derived(stage.kind === 'up' && !stage.doomed ? stage.msLeft : 0);

  // True from the tap until the server answers, so the tap shows right away.
  let throwing = $state(false);

  const headline = $derived.by(() => {
    if (stage.kind === 'saved') return `${stage.by} saved it!`;
    if (stage.kind === 'fell') return 'Gone.';
    if (stage.kind === 'over') return 'The trapdoor is closed';
    return stage.doomed ? 'Nobody can save it' : 'On the trapdoor';
  });

  const cannotSave = $derived.by(() => {
    if (yourSaveName) return { label: 'Rope used', note: `It's on ${yourSaveName}.` };
    if (stage.kind !== 'up') return { label: 'Save it', note: 'You still have your rope' };
    if (current?.holder === 'Yours') {
      return { label: 'Not this one', note: 'Someone else has to save your champion' };
    }
    return { label: 'Just watching', note: 'This finale started without you' };
  });
</script>

<Screen>
  <ol class="queue" aria-label="Fall order">
    {#each finalists as finalist, index (finalist.id)}
      <li
        class={[
          'tile',
          {
            now: finalist.id === current?.id,
            out: fallen.includes(finalist.id),
            roped: savedBy.has(finalist.id)
          }
        ]}
        style:background={fallen.includes(finalist.id) ? undefined : coverColor(finalist.game)}
      >
        <span class="place">{index + 1}</span>
        <span class="tile-name">{finalist.game}</span>
        {#if savedBy.has(finalist.id)}
          <span class="tile-rope"><Rope label={savedBy.get(finalist.id) ?? ''} /></span>
        {:else}
          <span class="holder">{fallen.includes(finalist.id) ? 'Fell' : finalist.holder}</span>
        {/if}
      </li>
    {/each}
  </ol>

  <h1 role="status">{headline}</h1>

  <div class="stage">
    {#if current}
      {#key current.id}
        <div class={['slot', stage.kind]}>
          <GameCard game={current.game} holder={current.holder} />
          {#if stage.kind === 'saved'}
            <span class="band"><Rope label={stage.by} big /></span>
          {/if}
        </div>
      {/key}
    {/if}
    <div class="floor"><Doors open={stage.kind === 'fell'} /></div>
  </div>

  {#key current?.id}
    <TimeBar msLeft={countdown} totalMs={COUNTDOWN_MS} {pollMs} />
  {/key}

  {#if stage.kind === 'up' && stage.youCanSave}
    <form
      method="POST"
      action="?/save"
      {@attach enhance(() => {
        throwing = true;
        return async ({ update }) => {
          try {
            await update();
          } finally {
            throwing = false;
          }
        };
      })}
    >
      <input type="hidden" name="game" value={stage.game} />
      <button type="submit" class={['save', { throwing }]} disabled={throwing}>
        <span class="label">{throwing ? 'Throwing...' : 'Save it'}</span>
        <span class="note">{throwing ? 'Hold on' : 'Throw your rope'}</span>
      </button>
    </form>
  {:else}
    <button type="button" class="save" disabled>
      <span class="label">{cannotSave.label}</span>
      <span class="note">{cannotSave.note}</span>
    </button>
  {/if}
</Screen>

<style>
  .queue {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }
  .tile {
    position: relative;
    box-sizing: border-box;
    min-height: 54px;
    padding: 5px 7px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: space-between;
    gap: 4px;
    border: 3px solid transparent;
    border-radius: 10px;
    background: #664f99;
    font-size: 0.8125rem;
    line-height: 1.15;
  }
  .tile.roped {
    border-color: #e8c48a;
  }
  .tile.now {
    border-color: #ffffff;
  }
  .tile.out {
    background: #2a263b;
    color: #a9a4bd;
  }
  .place {
    position: absolute;
    right: 7px;
    bottom: 5px;
    font-weight: 900;
  }
  .tile-name {
    max-width: 100%;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 1;
    line-clamp: 1;
    overflow: hidden;
    overflow-wrap: break-word;
    font-weight: 700;
  }
  .out .tile-name {
    text-decoration: line-through;
  }
  .holder {
    max-width: calc(100% - 14px);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tile-rope {
    display: flex;
    max-width: calc(100% - 14px);
  }

  h1 {
    margin: 0;
    text-align: center;
    font-size: 1.625rem;
    font-weight: 900;
    line-height: 1.15;
  }

  /* The stage is the space left over. It measures itself so the card can shrink to fit a short phone. */
  .stage {
    position: relative;
    flex: 1 0 160px;
    container-type: size;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    padding-bottom: 14px;
    overflow: hidden;
  }
  .slot {
    position: relative;
    /* Leaves 20px above the card for the hop when it's saved. */
    --side: min(280px, calc(100cqh - 20px));
    width: var(--side);
    height: var(--side);
  }
  .slot.saved {
    transform: translateY(-20px);
    transition: transform 300ms ease-out;
  }
  .slot.fell {
    animation: fall 650ms cubic-bezier(0.6, 0, 0.9, 0.4) 120ms forwards;
  }
  .band {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 52px;
    height: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: repeating-linear-gradient(90deg, #e8c48a 0 8px, #8a5a2b 8px 10px);
    animation: tie 250ms ease-out;
  }

  .floor {
    position: absolute;
    inset: auto 0 0;
  }

  .save {
    width: 100%;
    /* Same height as the Deal button and the rope panel, so all three line up. */
    min-height: 104px;
    padding: 0 1.25rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    border: 4px solid #ffffff;
    border-radius: 26px;
    background: #f5c451;
    color: #1d1a2b;
    font: inherit;
    cursor: pointer;
    touch-action: manipulation;
    transition: transform 80ms;
  }
  .save:active:enabled,
  .save.throwing {
    transform: scale(0.96);
    background: #dba936;
  }
  .save:disabled:not(.throwing) {
    border-color: #3a3550;
    background: #2a263b;
    color: #ffffff;
    cursor: default;
  }
  .label {
    font-size: 1.5rem;
    font-weight: 900;
    line-height: 1.1;
  }
  .note {
    font-size: 0.95rem;
    font-weight: 500;
  }

  @keyframes fall {
    to {
      transform: translateY(420px) rotate(9deg);
    }
  }
  @keyframes tie {
    from {
      transform: scaleX(0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .slot.saved,
    .save {
      transition: none;
    }
    .band {
      animation: none;
    }
    .slot.fell {
      animation: none;
      visibility: hidden;
    }
  }
</style>
