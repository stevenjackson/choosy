<script lang="ts">
  // Placeholder box art until real covers come from storage. The color and shape come from the name,
  // so a game looks the same every time. Swap this for an image once assets exist.
  const { name }: { name: string } = $props();

  const PALETTE = ['#C8402F', '#1D3557', '#6A4C9C', '#E07A3A', '#2E7D6B', '#B0365C', '#2B2767'];

  const hash = $derived([...name].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7));
  const background = $derived(PALETTE[hash % PALETTE.length]);
  const shade = $derived(hash % 2 === 0 ? '#FFC531' : '#FFFFFF');
</script>

<svg
  viewBox="0 0 300 200"
  role="img"
  aria-label="Placeholder cover for {name}"
  preserveAspectRatio="xMidYMid slice"
>
  <rect width="300" height="200" fill={background} />
  <circle cx="150" cy="105" r="62" fill="#1D1A2B" opacity="0.35" />
  <circle cx="150" cy="105" r="34" fill={shade} />
  <rect x="62" y="162" width="176" height="14" rx="7" fill="#1D1A2B" opacity="0.35" />
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    height: 100%;
  }
</style>
