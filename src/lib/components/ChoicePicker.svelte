<script lang="ts">
  // A dropdown for one choice trait. Blank is "Not set", which the save action reads as no value.
  const {
    name,
    trait,
    selected
  }: { name: string; trait: { label: string; values: readonly string[] }; selected?: string } =
    $props();
</script>

<label>
  {trait.label}
  <select {name}>
    <option value="" selected={!selected}>Not set</option>
    {#each trait.values as value (value)}
      <option {value} selected={value === selected}>{value}</option>
    {/each}
  </select>
</label>

<style>
  label {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    flex: 1;
    font-weight: 700;
  }
  select {
    box-sizing: border-box;
    width: 100%;
    min-height: 48px;
    padding: 0 2.5rem 0 0.9rem;
    border: 1px solid #d6d0e3;
    border-radius: 12px;
    /* Native caret ignores padding, so hide it and draw our own. */
    appearance: none;
    background: #ffffff
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%231d1a2b' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4 6l4 4 4-4'/%3E%3C/svg%3E")
      no-repeat right 0.9rem center / 1rem;
    font: inherit;
    font-weight: 500;
  }
</style>
