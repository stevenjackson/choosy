<script lang="ts">
  // Scout's shelf: one thin spine for every game that fits the session. Spines fall as games drop out of the running.
  import { coverColor, coverHash } from './cover-color';

  type Spine = { name: string; standing: boolean };

  const { spines }: { spines: Spine[] } = $props();

  const MIN_HEIGHT = 26;
  const HEIGHT_RANGE = 24;
  // Skips the low bits of the hash, which pick the color, so height and color vary separately.
  const spineHeight = (name: string) => MIN_HEIGHT + ((coverHash(name) >>> 8) % HEIGHT_RANGE);

  const standing = $derived(spines.filter((spine) => spine.standing).length);
</script>

<div class="scout-shelf">
  <div class="strip" aria-hidden="true">
    <!-- Keyed by position: the games and their order stay the same for the whole session. -->
    {#each spines as spine, i (i)}
      <div
        class={['spine', !spine.standing && 'fallen']}
        style:height="{spineHeight(spine.name)}px"
        style:background={coverColor(spine.name)}
      ></div>
    {/each}
  </div>
  <p role="status"><strong>{standing}</strong> of {spines.length} games still standing</p>
</div>

<style>
  .scout-shelf {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
  }
  .strip {
    box-sizing: border-box;
    height: 54px;
    display: flex;
    align-items: flex-end;
    border-bottom: 5px solid #1d1a2b;
    overflow: hidden;
  }
  .spine {
    flex: 1;
    border-radius: 1px 1px 0 0;
    transition: transform 600ms cubic-bezier(0.5, 0, 0.8, 0.4);
  }
  /* Slides below the strip, which clips it. The gap it leaves stays open. */
  .fallen {
    transform: translateY(60px);
  }
  p {
    margin: 0;
    font-size: 0.9375rem;
    font-weight: 500;
  }
  strong {
    font-weight: 900;
  }
  /* On a short screen the game's box needs the room more. The count stays.
     Installed on Android, this height includes the menu/home/back bar, so the limit is higher than it looks. */
  @media (max-height: 767px) {
    .strip {
      display: none;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .spine {
      transition: none;
    }
  }
</style>
