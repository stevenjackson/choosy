<script lang="ts" module>
  import type { BoardGame } from '#lib/components/finale/board-game';

  // A knife round as one phone sees it. It never says who has the knife, or whose rope is whose.
  export type KnifeView = {
    games: BoardGame[];
    lastRound: boolean;
    msLeft: number;
    // Null for someone who's only watching.
    youHold: 'rope' | 'knife' | null;
    yourPick: number | null;
    players: { name: string; picked: boolean }[];
    // Null while people pick. ropes counts the ropes on each game before the cut.
    reveal: {
      ropes: { game: number; count: number }[];
      cut: number | null;
      yourRopeCut: boolean;
      fallen: number[];
    } | null;
  };
</script>

<script lang="ts">
  import { enhance } from '$app/forms';
  import GameBoard from '#lib/components/finale/GameBoard.svelte';
  import GameCard from '#lib/components/finale/GameCard.svelte';
  import Rope from '#lib/components/finale/Rope.svelte';
  import Screen from '#lib/components/finale/Screen.svelte';
  import TimeBar from '#lib/components/finale/TimeBar.svelte';
  import { PICK_MS } from '#lib/core/finale/knife-round';

  const { view, pollMs }: { view: KnifeView; pollMs: number } = $props();

  // The reveal has three beats: every rope shows, the knife cuts one, then the games with no rope fall.
  // These are how much of the reveal is left when the second and third start.
  const CUT_AT = 3300;
  const DROP_AT = 1300;
  const beat = $derived.by(() => {
    if (!view.reveal) return 'pick';
    if (view.msLeft > CUT_AT) return 'show';
    return view.msLeft > DROP_AT ? 'cut' : 'drop';
  });

  // The game the knife is cutting right now.
  const struck = $derived(beat === 'cut' ? view.reveal?.cut : null);

  // The game just tapped, until the server answers, so the tap shows right away.
  let tapped = $state<number | null>(null);
  const pick = $derived(beat === 'pick' ? (tapped ?? view.yourPick) : view.yourPick);
  const pickName = $derived(view.games.find(({ id }) => id === pick)?.game);

  const words = $derived.by((): { headline: string; sub: string } => {
    const { reveal, youHold } = view;
    if (!reveal) {
      const last = view.lastRound ? 'Last deal. ' : '';
      if (youHold === 'knife')
        return { headline: 'Cut a rope', sub: `${last}Tap a game. Don't let on.` };
      if (youHold === 'rope') {
        return { headline: 'Hold a game', sub: `${last}Tap one. Someone here has a knife.` };
      }
      return { headline: 'Everyone is picking', sub: `${last}Someone here has a knife.` };
    }
    if (beat === 'show') return { headline: 'Ropes up!', sub: 'Now for the knife...' };
    if (beat === 'cut') {
      if (reveal.cut === null)
        return { headline: 'The knife hit nothing', sub: 'Every rope holds' };
      return {
        headline: reveal.yourRopeCut ? 'Your rope got cut!' : 'The knife cut a rope',
        sub: 'Who did it?'
      };
    }
    return reveal.fallen.length > 0
      ? { headline: 'No rope, no game', sub: 'Games with no rope fall' }
      : { headline: 'Nothing fell', sub: 'Every game is still up' };
  });

  const hand = $derived.by((): { label: string; note: string } => {
    if (!view.youHold) return { label: 'Just watching', note: 'This finale started without you' };
    const knife = view.youHold === 'knife';
    const label = knife ? "It's the knife" : 'You have a rope';
    if (!pickName) return { label, note: view.reveal ? "You didn't pick" : 'Tap a game above' };
    const doing = `${knife ? 'Cutting' : 'Holding'} ${pickName}.`;
    return { label, note: view.reveal ? doing : `${doing} You can still switch.` };
  });

  // The ropes to draw on a game. The cut one comes first. Yours is marked, but nobody else's is.
  function ropesOn(game: number): { yours: boolean; cut: boolean }[] {
    const { reveal, youHold, yourPick } = view;
    if (!reveal) return [];
    const count = reveal.ropes.find((rope) => rope.game === game)?.count ?? 0;
    const holding = youHold === 'rope' && yourPick === game;
    const yourPlace = reveal.yourRopeCut ? 0 : count - 1;
    return Array.from({ length: count }, (_, index) => ({
      yours: holding && index === yourPlace,
      cut: reveal.cut === game && index === 0 && beat !== 'show'
    }));
  }
</script>

<Screen>
  <form
    method="POST"
    action="?/pick"
    {@attach enhance(({ formData }) => {
      const game = Number(formData.get('game'));
      tapped = game;
      return async ({ update }) => {
        try {
          await update();
        } finally {
          // A later tap may still be on its way.
          if (tapped === game) tapped = null;
        }
      };
    })}
  >
    <GameBoard {...words} games={view.games} falling={beat === 'drop' ? view.reveal?.fallen : []}>
      {#snippet card(game: BoardGame)}
        <button
          name="game"
          value={game.id}
          class={['pick', { chosen: pick === game.id, struck: struck === game.id }]}
          aria-pressed={pick === game.id}
          disabled={beat !== 'pick' || !view.youHold}
        >
          <GameCard game={game.game} holder={game.holder} />
          <span class="ropes">
            {#each ropesOn(game.id) as rope, index (index)}
              <span class={['tie', { cut: rope.cut }]}>
                <Rope label={rope.yours ? 'Yours' : 'A rope'} />
              </span>
            {/each}
          </span>
          {#if struck === game.id}
            <span class="blade">{@render knife()}</span>
          {/if}
        </button>
      {/snippet}
    </GameBoard>
  </form>

  <TimeBar msLeft={view.reveal ? 0 : view.msLeft} totalMs={PICK_MS} {pollMs} />

  <ul class="players" aria-label="Players">
    {#each view.players as player, index (index)}
      <li>
        <span class="name">{player.name}</span>
        <span class="state">{player.picked ? 'Picked' : view.reveal ? 'No pick' : 'Choosing'}</span>
      </li>
    {/each}
  </ul>

  <!-- Last on the page, so it sits where the Deal button was. -->
  <div class={['hand', view.youHold]}>
    {#if view.youHold === 'knife'}
      <span class="held">{@render knife()}</span>
    {:else if view.youHold === 'rope'}
      <span class="held"><Rope label="You" big /></span>
    {/if}
    <div>
      <div class="label">{hand.label}</div>
      <div class="note">{hand.note}</div>
    </div>
  </div>
</Screen>

{#snippet knife()}
  <svg aria-hidden="true" viewBox="0 0 88 28">
    <path d="M4 20 L46 5 Q58 2 62 8 Q60 16 50 20 Z" fill="#FFFFFF" />
    <path d="M4 20 L46 5" stroke="#A9A4BD" stroke-width="2" />
    <rect x="50" y="6" width="34" height="13" rx="6" fill="#FF7F6B" transform="rotate(6 50 12)" />
  </svg>
{/snippet}

<style>
  /* The form only groups the buttons. The board lays itself out as if it weren't there. */
  form {
    display: contents;
  }

  .pick {
    position: relative;
    display: block;
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    padding: 0;
    border: 4px solid transparent;
    border-radius: 18px;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
  }
  .pick:disabled {
    cursor: default;
  }
  .chosen {
    border-color: #ffffff;
  }
  .struck {
    border-color: #ff7f6b;
  }

  /* Sits above the holder's name. Wraps into columns when a small card has a lot of ropes. */
  .ropes {
    position: absolute;
    inset: auto 8px 20%;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 5px;
  }
  .tie {
    display: flex;
    animation: tie 250ms ease-out;
  }
  .cut {
    opacity: 0;
    transform: translateY(70px) rotate(24deg);
    transition:
      transform 500ms ease-in 250ms,
      opacity 500ms 250ms;
  }

  .blade {
    position: absolute;
    right: 0;
    bottom: 26px;
    width: 70%;
    animation: stab 260ms ease-out;
  }
  svg {
    display: block;
    width: 100%;
  }

  .hand {
    box-sizing: border-box;
    /* Room for a two-line note, so the board doesn't move when the note gets shorter. */
    min-height: 104px;
    padding: 0.5rem 1rem;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    border: 4px solid #3a3550;
    border-radius: 26px;
    background: #2a263b;
  }
  .hand.rope {
    border-color: #e8c48a;
  }
  .hand.knife {
    border-color: #ff7f6b;
  }
  .held {
    flex: none;
    width: 68px;
    display: flex;
    justify-content: center;
  }
  .label {
    font-size: 1.375rem;
    font-weight: 900;
    line-height: 1.1;
  }
  .note {
    margin-top: 4px;
    font-size: 0.9rem;
    font-weight: 500;
    line-height: 1.25;
  }

  .players {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
    text-align: center;
  }
  .name,
  .state {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .name {
    font-size: 0.95rem;
    font-weight: 700;
  }
  .state {
    color: #c9c4da;
    font-size: 0.8125rem;
  }

  @keyframes tie {
    from {
      transform: scaleX(0);
    }
  }
  @keyframes stab {
    from {
      transform: translate(90px, -40px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .tie,
    .blade {
      animation: none;
    }
    .cut {
      transition: none;
    }
  }
</style>
