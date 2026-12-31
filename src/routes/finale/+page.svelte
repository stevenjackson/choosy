<script lang="ts">
  import { invalidate } from '$app/navigation';
  import Lineup from '#lib/components/finale/Lineup.svelte';
  import Trapdoor from '#lib/components/finale/Trapdoor.svelte';
  import Intermission from '#lib/components/finale/Intermission.svelte';
  import Waiting from '#lib/components/finale/Waiting.svelte';
  import type { PageProps } from './$types';
  import type { FinaleData } from './+page.server';

  // Each server phase's own shape. Indexing FinaleData directly would mix in undefined from the other phases.
  type Lobby = Extract<FinaleData, { phase: 'waiting' | 'lineup' }>;
  type Running = Extract<FinaleData, { phase: 'trapdoor' }>;
  type Done = Extract<FinaleData, { phase: 'intermission' }>;
  type Knife = Extract<FinaleData, { phase: 'knife' }>;

  // Which screen this phone shows, and how often it re-checks the server. Each kind carries only what its screen needs.
  type Phase = (
    | { kind: 'waiting'; waiting: Lobby['waiting'] }
    | { kind: 'lineup'; setup: Lobby['setup']; champions: Lobby['champions'] }
    | {
        kind: 'trapdoor';
        finalists: Running['champions'];
        stage: Running['stage'];
        saved: Running['saved'];
        fallen: Running['fallen'];
        yourSave: Running['yourSave'];
      }
    | { kind: 'intermission'; remaining: Done['remaining']; nextRound: Done['nextRound'] }
    | { kind: 'knife'; knife: Knife }
  ) & { pollRate: number };

  // Maps the server's phase to this phone's screen. leftBehind is this phone's own skip of the waiting screen.
  // Lobby screens poll slowly; once the finale is running a game is only up for a few seconds, so it polls fast.
  function determinePhase(data: FinaleData, leftBehind: boolean): Phase {
    if (data.phase === 'waiting') {
      return leftBehind
        ? { kind: 'lineup', setup: data.setup, champions: data.champions, pollRate: 3000 }
        : { kind: 'waiting', waiting: data.waiting, pollRate: 3000 };
    }
    if (data.phase === 'lineup') {
      return { kind: 'lineup', setup: data.setup, champions: data.champions, pollRate: 3000 };
    }
    if (data.phase === 'trapdoor') {
      return {
        kind: 'trapdoor',
        finalists: data.champions,
        stage: data.stage,
        saved: data.saved,
        fallen: data.fallen,
        yourSave: data.yourSave,
        pollRate: 500
      };
    }
    if (data.phase === 'knife') return { kind: 'knife', knife: data, pollRate: 500 };
    return {
      kind: 'intermission',
      remaining: data.remaining,
      nextRound: data.nextRound,
      pollRate: 500
    };
  }

  const { data }: PageProps = $props();

  // Support impatient players
  let leftBehind = $state(false);

  const phase = $derived(determinePhase(data, leftBehind));

  // Re-run the server load at this phone's pace, so it notices when someone else moves the finale on.
  $effect(() => {
    const timer = setInterval(() => void invalidate('finale:state'), phase.pollRate);
    return () => clearInterval(timer);
  });
</script>

<svelte:head>
  <title>Final Battle · Choosy</title>
</svelte:head>

{#if phase.kind === 'waiting'}
  <Waiting waiting={phase.waiting} onadvance={() => (leftBehind = true)} />
{:else if phase.kind === 'lineup'}
  <Lineup players={phase.setup.players} minutes={phase.setup.minutes} champions={phase.champions} />
{:else if phase.kind === 'trapdoor'}
  <Trapdoor
    finalists={phase.finalists}
    stage={phase.stage}
    saved={phase.saved}
    fallen={phase.fallen}
    yourSave={phase.yourSave}
    pollMs={phase.pollRate}
  />
{:else if phase.kind === 'intermission'}
  <Intermission remaining={phase.remaining} nextRound={phase.nextRound} />
{:else if phase.kind === 'knife'}
  <!-- Placeholder: the knife round has no screen yet, so this shows what the phone was sent. -->
  <pre>{JSON.stringify(phase.knife, null, 2)}</pre>
{/if}
