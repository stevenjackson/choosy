<script lang="ts">
  // A rope tied to a game, with a short label on it.
  const { label, big = false }: { label: string; big?: boolean } = $props();
</script>

<span class={['rope', { big }]}>{label}</span>

<style>
  .rope {
    max-width: 100%;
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
    line-height: 1.15;
    text-align: center;
  }
  .big {
    padding: 4px 14px;
    font-size: 1rem;
  }
</style>
