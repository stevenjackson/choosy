<script lang="ts">
  import Cover from '#lib/components/Cover.svelte';

  // One game as the finale shows it, everywhere: the name, and whose champion it is.
  // holder is "Yours" for the viewer's own champion.
  const { game, holder }: { game: string; holder: string } = $props();
</script>

<div class="card">
  <Cover name={game} />
  <span class="card-name">{game}</span>
  <span class="card-holder">{holder}</span>
</div>

<style>
  /* Fills whatever box it's placed in. Text scales with the card, so a small card still reads. */
  .card {
    position: relative;
    width: 100%;
    height: 100%;
    container-type: size;
    border-radius: 14px;
    overflow: hidden;
  }
  .card-name {
    position: absolute;
    top: 5cqw;
    left: 5cqw;
    right: 5cqw;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 4;
    line-clamp: 4;
    overflow: hidden;
    font-size: 10cqw;
    font-weight: 900;
    line-height: 1.05;
  }
  .card-holder {
    position: absolute;
    left: 5cqw;
    right: 5cqw;
    bottom: 3cqw;
    font-size: 5.4cqw;
    font-weight: 700;
  }
</style>
