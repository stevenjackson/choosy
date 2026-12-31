<script lang="ts">
  // The trapdoor the games stand on. Open swings both halves down.
  const { open = false }: { open?: boolean } = $props();
</script>

<div class={['doors', { open }]} aria-hidden="true">
  <span class="door left"></span>
  <span class="door right"></span>
</div>

<style>
  /* Clipped, so an open door swings out of sight instead of over what's below. */
  .doors {
    height: 12px;
    display: flex;
    gap: 2px;
    overflow: hidden;
  }
  .door {
    flex: 1;
    background: #f5c451;
    transition: transform 220ms;
  }
  .left {
    transform-origin: left top;
  }
  .right {
    transform-origin: right top;
  }
  .open .left {
    transform: rotate(80deg);
  }
  .open .right {
    transform: rotate(-80deg);
  }

  @media (prefers-reduced-motion: reduce) {
    .door {
      transition: none;
    }
  }
</style>
