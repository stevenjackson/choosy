// The placeholder cover look for a game. Same name, same look, everywhere a game is drawn.
const PALETTE = ['#C8402F', '#1D3557', '#6A4C9C', '#E07A3A', '#2E7D6B', '#B0365C', '#2B2767'];

export function coverHash(name: string): number {
  return [...name].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);
}

export function coverColor(name: string): string {
  return PALETTE[coverHash(name) % PALETTE.length];
}
