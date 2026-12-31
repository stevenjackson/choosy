// The placeholder cover look for a game. Same name, same look, everywhere a game is drawn.
// Every color is mid-to-dark so white text reads on it.
const PALETTE = [
  '#C8402F', // red
  '#E07A3A', // orange
  '#2E7D6B', // teal
  '#4A7C2A', // olive
  '#1F8A5B', // green
  '#1D3557', // navy
  '#3A6EA5', // blue
  '#2B2767', // indigo
  '#6A4C9C', // purple
  '#8E3B8F', // magenta
  '#B0365C', // rose
  '#7A2E3B' // maroon
];

// FNV-1a, then a murmur3 finalizer so every bit of the name reaches the low bits the palette index uses.
export function coverHash(name: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < name.length; i++) {
    hash ^= name.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x85ebca6b);
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 0xc2b2ae35);
  hash ^= hash >>> 16;
  return hash >>> 0;
}

export function coverColor(name: string): string {
  return PALETTE[coverHash(name) % PALETTE.length];
}
