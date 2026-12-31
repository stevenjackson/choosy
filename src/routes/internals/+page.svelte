<script lang="ts">
  import { timeLabel } from '#lib/core/setup';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();

  const percent = (share: number) => `${(share * 100).toFixed(1)}%`;
  const times = (timesEven: number) => `${timesEven.toFixed(1)}×`;
  const wholePercent = (share: number) => `${Math.round(share * 100)}%`;
</script>

<svelte:head>
  <title>Internals · Choosy</title>
</svelte:head>

<main class="screen">
  <header>
    <h1>Internals</h1>
    <p>
      {data.setup.players} players · {timeLabel(data.setup.minutes)} · {data.fitCount} games fit
    </p>
  </header>

  {#each data.voters as voter (voter.id)}
    <section aria-labelledby="voter-{voter.id}">
      <h2 id="voter-{voter.id}">{voter.name}</h2>
      <p>
        <strong>{Math.round(voter.gamesInPlay)} of {data.fitCount}</strong> games in play
      </p>
      <meter
        min="0"
        max={data.fitCount}
        value={voter.gamesInPlay}
        aria-label="Games in play for {voter.name}"
      ></meter>

      <h3>What they seem to want</h3>
      <table>
        <thead>
          <tr>
            <th scope="col">Fact</th>
            <th scope="col">Likeliest</th>
            <th scope="col" class="number">Vs even</th>
          </tr>
        </thead>
        <tbody>
          {#each voter.facts as fact (fact.trait)}
            <tr>
              <td class="name">{fact.name}</td>
              <td>{fact.best ?? 'Nothing learned yet'}</td>
              <td class="number">{fact.timesEven === null ? '' : times(fact.timesEven)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
      <details>
        <summary>Every value</summary>
        <p>The line on each bar is an even split, where every value starts.</p>
        {#each voter.facts as fact (fact.trait)}
          <table>
            <caption>{fact.name}</caption>
            <tbody>
              {#each fact.options as option (option.label)}
                <tr>
                  <th scope="row">{option.label}</th>
                  <td class="bar-cell">
                    <div
                      class="bar"
                      style:--share={option.share}
                      style:--even={1 / fact.options.length}
                    ></div>
                  </td>
                  <td class="number">{wholePercent(option.share)}</td>
                  <td class="number">{times(option.timesEven)}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        {/each}
      </details>

      <h3>Votes, oldest first</h3>
      <ol class="votes">
        {#each voter.votes as vote (vote.id)}
          <li><strong>{vote.label}</strong> on {vote.game}</li>
        {/each}
      </ol>

      <h3>Best matches not voted on</h3>
      {#if voter.top.length > 0}
        <table>
          <thead>
            <tr>
              <th scope="col">Game</th>
              <th scope="col">Facts</th>
              <th scope="col" class="number">Share</th>
            </tr>
          </thead>
          <tbody>
            {#each voter.top as match (match.id)}
              <tr>
                <td class="name">{match.name}</td>
                <td>{match.facts.join(' · ')}</td>
                <td class="number">{percent(match.share)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      {:else}
        <p>No games left to match.</p>
      {/if}
    </section>
  {:else}
    <p>Nobody has voted in this session yet.</p>
  {/each}
</main>

<style>
  .screen {
    box-sizing: border-box;
    min-height: var(--screen, 100dvh);
    max-width: 720px;
    margin: 0 auto;
    padding: 2rem 1.25rem 1.5rem;
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }

  h1 {
    margin: 0;
    font-size: 1.75rem;
    font-weight: 900;
  }
  h2 {
    margin: 0;
    font-size: 1.25rem;
    font-weight: 900;
  }
  h3 {
    margin: 1.25rem 0 0.5rem;
    font-weight: 700;
  }
  p {
    margin: 0.25rem 0 0;
  }

  section {
    padding: 1.25rem;
    border-radius: 16px;
    background: #ffffff;
  }

  meter {
    width: 100%;
    margin-top: 0.5rem;
  }

  details {
    margin-top: 0.5rem;
  }
  summary {
    cursor: pointer;
  }
  caption {
    padding-top: 0.75rem;
    text-align: left;
    font-weight: 700;
  }
  th[scope='row'] {
    width: 7rem;
    font-weight: 400;
  }
  .bar-cell {
    width: 50%;
    vertical-align: middle;
  }
  .bar {
    position: relative;
    height: 0.75rem;
    background: linear-gradient(#6b4fd8, #6b4fd8) no-repeat left / calc(var(--share) * 100%) 100%
      #e5e1ee;
  }
  .bar::after {
    content: '';
    position: absolute;
    inset: -3px auto -3px calc(var(--even) * 100%);
    width: 2px;
    background: #1d1a2b;
  }

  .votes {
    margin: 0;
    padding-left: 1.5rem;
    list-style: decimal;
  }

  table {
    width: 100%;
    border-collapse: collapse;
  }
  th,
  td {
    padding: 0.5rem 0.5rem 0.5rem 0;
    text-align: left;
    vertical-align: top;
    border-bottom: 1px solid #e5e1ee;
  }
  .name {
    font-weight: 700;
  }
  .number {
    padding-left: 0.5rem;
    padding-right: 0;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
</style>
