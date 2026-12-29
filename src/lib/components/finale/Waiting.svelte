<script lang="ts">
  // Shown on finale until every voter has chosen a champion. Not blocking: anyone can advance anyway.
  export type WaitingVoter = { id: string; name: string };

  const {
    waiting,
    onadvance
  }: { waiting: WaitingVoter[]; onadvance?: () => void } = $props();
</script>

<main class="screen">
  <h1>Hold on!</h1>

  <p class="status">Waiting on...</p>

  <ul class="people">
    {#each waiting as voter (voter.id)}
      <li class="person">{voter.name}</li>
    {/each}
  </ul>

  <button type="button" class="advance" onclick={onadvance}>Open the trapdoor anyway</button>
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
    background: #1d1a2b;
    color: #ffffff;
  }

  h1 {
    margin: 1.5rem 0 0;
    font-size: 2.75rem;
    font-weight: 900;
    line-height: 1;
    letter-spacing: -0.02em;
  }

  .status {
    margin: 1.25rem 0 0;
    font-size: 1.2rem;
    font-weight: 500;
    line-height: 1.4;
  }

  .people {
    list-style: none;
    margin: 1.5rem 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .person {
    padding: 1.1rem 1.25rem;
    border-radius: 12px;
    background: #664f99;
    font-size: 1.1rem;
    font-weight: 900;
  }

  .advance {
    width: 100%;
    min-height: 64px;
    margin-top: auto;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: #f5c451;
    font: inherit;
    font-size: 1.1rem;
    font-weight: 700;
    cursor: pointer;
  }
</style>
