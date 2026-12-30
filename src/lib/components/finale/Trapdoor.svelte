<script lang="ts">
  import { enhance } from '$app/forms';
  import Cover from '#lib/components/Cover.svelte';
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

  // Where the bar should be by the next poll. It slides there over one poll, so it moves smoothly
  // and corrects itself every time the server answers.
  const barPercent = $derived(
    stage.kind === 'up' && !stage.doomed
      ? Math.max(0, ((stage.msLeft - pollMs) / COUNTDOWN_MS) * 100)
      : 0
  );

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

<main class="screen">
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
      >
        <span class="place">{index + 1}</span>
        <span class="tile-name">{finalist.game}</span>
        {#if savedBy.has(finalist.id)}
          <span class="rope">{savedBy.get(finalist.id)}</span>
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
        <div class={['card', stage.kind]}>
          <Cover name={current.game} />
          <span class="card-name">{current.game}</span>
          <span class="card-holder">{current.holder}</span>
          {#if stage.kind === 'saved'}
            <span class="band"><span class="rope">{stage.by}</span></span>
          {/if}
        </div>
      {/key}
    {/if}
    <div class={['doors', { open: stage.kind === 'fell' }]} aria-hidden="true">
      <span class="door left"></span>
      <span class="door right"></span>
    </div>
  </div>

  <div class="time" aria-hidden="true">
    {#key current?.id}
      <div class="bar" style:width="{barPercent}%" style:transition-duration="{pollMs}ms"></div>
    {/key}
  </div>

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
</main>

<style>
  .screen {
    box-sizing: border-box;
    min-height: min(100dvh, 932px);
    max-width: 390px;
    margin: 0 auto;
    padding: 1.25rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
    overflow: hidden;
    background: #1d1a2b;
    color: #ffffff;
  }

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
    min-height: 72px;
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
    -webkit-line-clamp: 2;
    line-clamp: 2;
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

  .rope {
    max-width: calc(100% - 14px);
    box-sizing: border-box;
    padding: 2px 8px;
    border: 1.5px solid #8a5a2b;
    border-radius: 999px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    background: #f3ddb0;
    color: #1d1a2b;
    font-size: 0.8125rem;
    font-weight: 700;
  }

  h1 {
    margin: 0;
    text-align: center;
    font-size: 1.625rem;
    font-weight: 900;
    line-height: 1.15;
  }

  .stage {
    position: relative;
    flex: 1;
    min-height: 320px;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    padding-bottom: 14px;
    overflow: hidden;
  }
  .card {
    position: relative;
    width: 280px;
    height: 280px;
    border-radius: 14px;
    overflow: hidden;
  }
  .card-name {
    position: absolute;
    top: 14px;
    left: 14px;
    right: 14px;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 4;
    line-clamp: 4;
    overflow: hidden;
    font-size: 1.75rem;
    font-weight: 900;
    line-height: 1.05;
  }
  .card-holder {
    position: absolute;
    left: 14px;
    right: 14px;
    bottom: 9px;
    font-size: 0.95rem;
    font-weight: 700;
  }
  .card.saved {
    transform: translateY(-20px);
    transition: transform 300ms ease-out;
  }
  .card.fell {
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
  .band .rope {
    max-width: 80%;
    padding: 4px 14px;
    font-size: 1rem;
  }

  .doors {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 10px;
    display: flex;
    gap: 2px;
  }
  .door {
    flex: 1;
    background: #f5c451;
    transition: transform 220ms;
  }
  .left {
    transform-origin: left top;
  }
  .right {
    transform-origin: right top;
  }
  .open .left {
    transform: rotate(80deg);
  }
  .open .right {
    transform: rotate(-80deg);
  }

  .time {
    height: 12px;
    border-radius: 6px;
    overflow: hidden;
    background: #3a3550;
  }
  .bar {
    height: 100%;
    background: #f5c451;
    transition-property: width;
    transition-timing-function: linear;
  }

  .save {
    width: 100%;
    min-height: 96px;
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
    .card.saved,
    .door,
    .save,
    .bar {
      transition: none;
    }
    .band {
      animation: none;
    }
    .card.fell {
      animation: none;
      visibility: hidden;
    }
  }
</style>
