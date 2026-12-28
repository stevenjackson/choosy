<script lang="ts">
  import Cover from '#lib/components/Cover.svelte';
  import { timeLabel } from '#lib/core/setup';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();
</script>

<svelte:head>
  <title>Hunch · Choosy</title>
</svelte:head>

<main class="screen">
  <div class="top">
    <span class="badge">
      {data.setup.players} players, {timeLabel(data.setup.minutes)}
    </span>
  </div>

  <h2>Sealed envelope</h2>

  <form method="POST" action="?/answer" class="hunch">
    <div class="card">
      <div class="art">
        <div class="cover"><Cover name={data.hunch.game.name} /></div>
        <h1 class="title">{data.hunch.game.name}</h1>
      </div>
      <p class="pitch">{data.hunch.game.pitch ?? "It's a secret to everybody"}</p>
    </div>

    <!-- The guess is sealed: it's sent back on submit, never shown. -->
    <input type="hidden" name="guess" value={data.hunch.guess} />
    <input type="hidden" name="chance" value={data.hunch.chance} />

    <div class="answers">
      <button type="submit" name="choice" value="no" class="nope">Not for me</button>
      <button type="submit" name="choice" value="yes" class="yes">I'd play it</button>
    </div>
  </form>
</main>

<style>
  .screen {
    box-sizing: border-box;
    min-height: min(100dvh, 932px);
    max-width: 390px;
    margin: 0 auto;
    padding: 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.8125rem;
  }

  .top {
    display: flex;
    align-items: center;
  }
  .badge {
    display: flex;
    align-items: center;
    height: 44px;
    padding: 0 0.875rem;
    border-radius: 999px;
    background: rgb(255 255 255 / 0.55);
    font-size: 0.9375rem;
    font-weight: 500;
  }

  h2 {
    margin: 0;
    font-size: 1.0625rem;
    font-weight: 700;
    line-height: 1.3;
  }

  .hunch {
    display: flex;
    flex-direction: column;
    flex: 1;
    gap: 0.8125rem;
  }
  .card {
    display: flex;
    flex-direction: column;
    flex: 1;
    background: #ffffff;
    border-radius: 24px;
    box-shadow: 0 8px 0 rgb(29 26 43 / 0.18);
    overflow: hidden;
  }

  .art {
    position: relative;
    flex: 1;
    min-height: 220px;
  }
  .cover {
    position: absolute;
    inset: 0;
  }
  .title {
    position: absolute;
    top: 1rem;
    left: 1.125rem;
    right: 1.125rem;
    margin: 0;
    color: #ffffff;
    font-size: 2.375rem;
    font-weight: 900;
    line-height: 1;
    letter-spacing: -0.02em;
    text-shadow: 0 2px 8px rgb(0 0 0 / 0.35);
  }

  .pitch {
    margin: 0;
    padding: 0.875rem 1rem;
    font-size: 1.0625rem;
    font-weight: 500;
    line-height: 1.3;
  }

  .answers {
    display: flex;
    gap: 0.625rem;
  }
  .answers button {
    min-height: 64px;
    border: 0;
    border-radius: 999px;
    font: inherit;
    cursor: pointer;
  }
  .answers .nope {
    flex: 1;
    background: #ffffff;
    color: #1d1a2b;
    font-size: 1.125rem;
    font-weight: 700;
  }
  .answers .yes {
    flex: 2;
    background: #1d1a2b;
    color: #ffffff;
    font-size: 1.5rem;
    font-weight: 900;
  }
</style>
