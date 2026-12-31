<script lang="ts">
  import { enhance } from '$app/forms';
  import { resolve } from '$app/paths';
  import PickForUsButton from '#lib/components/PickForUsButton.svelte';
  import SetupBadge from '#lib/components/SetupBadge.svelte';
  import type { PageProps } from './$types';

  const { data, form }: PageProps = $props();

  // Set once the person has answered: the action returns what they said and what was sealed.
  const called = $derived(form !== null && form !== undefined && form.choice === form.guess);

  // One mark per envelope answered, the one just given included (the page isn't reloaded after it).
  const answered = $derived(form ? [...data.marks, called] : data.marks);
  const hits = $derived(answered.filter(Boolean).length);
  // After the last envelope, the round is over: pick decides where that leads.
  const lastEnvelope = $derived(answered.length >= data.total);
  const dots = $derived(
    Array.from({ length: data.total }, (_, i) => {
      if (i >= answered.length) return 'pending';
      return answered[i] ? 'hit' : 'miss';
    })
  );
</script>

<svelte:head>
  <title>Hunch · Choosy</title>
</svelte:head>

<main class="screen" data-page="purple">
  <div class="top">
    <SetupBadge players={data.setup.players} minutes={data.setup.minutes} />
    <PickForUsButton />
  </div>

  <div class="progress">
    {#if data.belief}
      <div class="belief">
        <span class="belief-label">I think you want</span>
        <ul class="tags">
          {#each data.belief as tag (tag)}
            <li class="tag">{tag}</li>
          {/each}
        </ul>
      </div>
    {/if}
    <div class="marks">
      {#each dots as mark, i (i)}
        <span aria-hidden="true" class={['mark', mark]}></span>
      {/each}
    </div>
    <p class="caption">
      {answered.length ? `Called ${hits} of ${data.total}` : 'Three guesses to prove it'}
    </p>
  </div>

  <!-- Stays on the page after submit: the action returns the answer, and the envelope opens with it. -->
  <form
    method="POST"
    action="?/answer"
    class="hunch"
    {@attach enhance(() => async ({ update }) => {
      await update({ reset: false, invalidateAll: false });
    })}
  >
    <!-- The guess is sealed: it's sent back on submit, never shown. -->
    <input type="hidden" name="guess" value={data.hunch.guess} />
    <input type="hidden" name="chance" value={data.hunch.chance} />

    <div class="envelope">
      <svg
        viewBox="0 0 300 250"
        role="img"
        aria-label={form
          ? `Opened envelope. The guess was ${form.guess}`
          : 'Sealed envelope holding my guess'}
      >
        <rect x="20" y="90" width="260" height="150" rx="12" fill="#4A3373" />
        <!-- The card starts inside and pops up past the pocket when opened. -->
        <g class={['card', { up: form }]}>
          <rect x="50" y="100" width="200" height="126" rx="10" fill="#FFFFFF" />
          <text
            x="150"
            y="156"
            text-anchor="middle"
            font-family="Rubik, sans-serif"
            font-size="46"
            font-weight="900"
            fill="#1D1A2B"
          >
            {form ? (form.guess === 'yes' ? 'Yes' : 'No') : ''}
          </text>
        </g>
        <path
          d="M20 102 L150 186 L280 102 V228 Q280 240 268 240 H32 Q20 240 20 228 Z"
          fill="#F4A7A0"
        />
        <path
          d="M22 236 L128 172 M278 236 L172 172"
          stroke="#C97A78"
          stroke-width="3"
          fill="none"
        />
        <!-- The flap and seal are only there while sealed. -->
        {#if !form}
          <path d="M20 100 Q20 90 32 90 H268 Q280 90 280 100 L150 186 Z" fill="#FFC2BC" />
          <circle cx="150" cy="178" r="17" fill="#C8402F" />
        {/if}
      </svg>
    </div>

    <div class="info">
      <h1 class="title">{data.hunch.game.name}</h1>
      <p class="pitch">{data.hunch.game.pitch ?? "It's a secret to everybody"}</p>
      <p class="line">{data.hunch.line}</p>
    </div>

    {#if form}
      <!-- The whole panel is the link, so there's one big tap target. -->
      <a class={['reveal', { miss: !called }]} href={resolve('/pick')}>
        <h2>{called ? 'Called it' : 'You surprised me'}</h2>
        <span class="next">{lastEnvelope ? 'Move on' : 'Next envelope'}</span>
      </a>
    {:else}
      <div class="answers">
        <button type="submit" name="choice" value="no" class="nope">Not for me</button>
        <button type="submit" name="choice" value="yes" class="yes">I'd play it</button>
      </div>
    {/if}
  </form>
</main>

<style>
  .screen {
    box-sizing: border-box;
    min-height: min(var(--screen, 100dvh), 932px);
    max-width: 390px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
  }

  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 1rem 1.25rem 0;
  }

  .progress {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
    margin: 0.75rem 1.25rem 0;
  }
  .marks {
    display: grid;
    grid-template-columns: repeat(10, 18px);
    gap: 0.5rem;
  }
  .mark {
    width: 18px;
    height: 18px;
    box-sizing: border-box;
    border: 3px solid #ffffff;
    border-radius: 50%;
  }
  .mark.hit {
    background: #ffffff;
  }
  .mark.miss {
    background: #1d1a2b;
  }
  .caption {
    margin: 0;
    font-size: 1rem;
    font-weight: 500;
  }
  .belief {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    padding-bottom: 0.5rem;
    margin-bottom: 0.125rem;
    border-bottom: 1px solid rgba(255, 255, 255, 0.35);
  }
  .belief-label {
    font-size: 1.0625rem;
    font-weight: 500;
  }
  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .tag {
    padding: 0.25rem 0.75rem;
    border-radius: 999px;
    background: #ffffff;
    color: #1d1a2b;
    font-size: 0.9375rem;
    font-weight: 700;
  }

  .hunch {
    display: flex;
    flex-direction: column;
    flex: 1;
  }

  /* Takes the space left over. The drawing scales to fit it, so a short phone gets a smaller envelope. */
  .envelope {
    position: relative;
    flex: 1;
    min-height: 120px;
    margin: 0.75rem 0;
  }
  .envelope svg {
    display: block;
    width: 100%;
    position: absolute;
    inset: 0;
    height: 100%;
    max-height: 250px;
    margin: auto;
  }
  /* The card sits inside the envelope until it's opened, then pops up past the pocket. */
  .card {
    transition: transform 450ms cubic-bezier(0.2, 0.9, 0.3, 1.2);
  }
  .card.up {
    transform: translateY(-84px);
  }
  @media (prefers-reduced-motion: reduce) {
    .card {
      transition: none;
    }
  }

  .reveal {
    display: flex;
    text-decoration: none;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.25rem;
    box-sizing: border-box;
    /* Same height as the answers it replaces, so the envelope doesn't move. */
    min-height: 104px;
    padding: 0.25rem 1.25rem;
    background: #ffffff;
    color: #1d1a2b;
    text-align: center;
  }
  .reveal.miss {
    background: #ffc531;
  }
  .reveal h2 {
    margin: 0;
    font-size: 1.75rem;
    font-weight: 900;
    line-height: 1.2;
  }
  .next {
    font-size: 1.0625rem;
    font-weight: 700;
    text-decoration: underline;
  }

  .info {
    padding: 0 1.25rem 1rem;
    text-align: center;
  }
  .title {
    margin: 0;
    font-size: 1.875rem;
    font-weight: 900;
    line-height: 1;
    letter-spacing: -0.02em;
  }
  .pitch {
    margin: 0.5rem 0 0;
    font-size: 1rem;
    font-weight: 500;
    line-height: 1.3;
  }
  .line {
    margin: 0.375rem 0 0;
    font-size: 0.9375rem;
    font-weight: 500;
  }

  .answers {
    display: flex;
  }
  .answers button {
    min-height: 104px;
    border: 0;
    font: inherit;
    font-weight: 900;
    cursor: pointer;
  }
  .answers .nope {
    flex: 1;
    background: #2d2658;
    color: #ffffff;
    font-size: 1.5rem;
  }
  .answers .yes {
    flex: 1;
    background: #ffffff;
    color: #1d1a2b;
    font-size: 1.5rem;
  }
</style>
