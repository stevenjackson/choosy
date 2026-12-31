<script lang="ts">
  import { PLAYER_MAX } from '#lib/core/setup';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();

  // Each phone is laid out at this size, then shrunk so they all fit on screen.
  const PHONE = { width: 390, height: 844 };
  const LABEL_HEIGHT = 28;
  const GAP = 12;

  // Two is the fewest that can save each other's games.
  const counts = Array.from({ length: PLAYER_MAX - 1 }, (_, index) => index + 2);

  let width = $state(0);
  let height = $state(0);

  // Tries every number of columns and keeps the one that shows the phones biggest, never above full size.
  const layout = $derived.by(() => {
    const total = data.phones.length;
    let best = { columns: 1, scale: 0 };
    for (let columns = 1; columns <= total; columns++) {
      const rows = Math.ceil(total / columns);
      const scale = Math.min(
        1,
        (width - GAP * (columns - 1)) / columns / PHONE.width,
        ((height - GAP * (rows - 1)) / rows - LABEL_HEIGHT) / PHONE.height
      );
      if (scale > best.scale) best = { columns, scale };
    }
    return best;
  });
</script>

<svelte:head>
  <title>Test finale · Choosy</title>
</svelte:head>

<main>
  <!-- A full reload, so every phone starts over even when the count stays the same. -->
  <form method="GET" data-sveltekit-reload>
    <label>
      Players
      <select name="players" onchange={(event) => event.currentTarget.form?.requestSubmit()}>
        {#each counts as count (count)}
          <option value={count} selected={count === data.phones.length}>{count}</option>
        {/each}
      </select>
    </label>
    <button type="submit">New game</button>
  </form>

  <div class="area" bind:clientWidth={width} bind:clientHeight={height}>
    <div
      class="phones"
      style:gap="{GAP}px"
      style:grid-template-columns="repeat({layout.columns}, {PHONE.width * layout.scale}px)"
    >
      {#each data.phones as phone (phone.id)}
        <section>
          <h2 style:height="{LABEL_HEIGHT}px">{phone.name}</h2>
          <div class="frame" style:height="{PHONE.height * layout.scale}px">
            <iframe
              src={phone.src}
              title="{phone.name}'s phone"
              width={PHONE.width}
              height={PHONE.height}
              style:transform="scale({layout.scale})"
            ></iframe>
          </div>
        </section>
      {/each}
    </div>
  </div>
</main>

<style>
  main {
    box-sizing: border-box;
    height: 100dvh;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    background: #ffffff;
    color: #1d1a2b;
  }
  form {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  select,
  button {
    padding: 4px 12px;
    border: 1px solid #1d1a2b;
    border-radius: 6px;
    background: #ffffff;
    font: inherit;
  }
  button {
    cursor: pointer;
  }
  .area {
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }
  .phones {
    display: grid;
    justify-content: center;
  }
  h2 {
    margin: 0;
    font-size: 1rem;
    font-weight: 700;
  }
  .frame {
    overflow: hidden;
    border-radius: 12px;
  }
  iframe {
    display: block;
    border: 0;
    transform-origin: top left;
  }
</style>
