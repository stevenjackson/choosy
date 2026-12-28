import { describe, expect, it } from 'vitest';
import { scaleBucket, scaleMiss } from './scale';

const COMPLEXITY_STEPS = [2, 3, 4, 5];

describe('scaleBucket', () => {
  it('puts a value in the smallest step that covers it', () => {
    expect(scaleBucket(2.3, COMPLEXITY_STEPS)).toBe(3);
    expect(scaleBucket(1.8, COMPLEXITY_STEPS)).toBe(2);
  });

  it('keeps a value that is exactly a step in that step', () => {
    expect(scaleBucket(4, COMPLEXITY_STEPS)).toBe(4);
  });

  it('puts a value past the last step in the last step', () => {
    expect(scaleBucket(5.4, COMPLEXITY_STEPS)).toBe(5);
  });
});

describe('scaleMiss', () => {
  // Said bucket is 3, the second step.
  it('misses a Simpler answer by how far the game is from one step below', () => {
    expect(scaleMiss(2, 3, 'shorter', COMPLEXITY_STEPS)).toBe(0);
    expect(scaleMiss(3, 3, 'shorter', COMPLEXITY_STEPS)).toBe(1);
    expect(scaleMiss(5, 3, 'shorter', COMPLEXITY_STEPS)).toBe(3);
  });

  it('misses a Heavier answer by how far the game is from one step above', () => {
    expect(scaleMiss(4, 3, 'longer', COMPLEXITY_STEPS)).toBe(0);
    expect(scaleMiss(5, 3, 'longer', COMPLEXITY_STEPS)).toBe(0);
    expect(scaleMiss(3, 3, 'longer', COMPLEXITY_STEPS)).toBe(1);
    expect(scaleMiss(2, 3, 'longer', COMPLEXITY_STEPS)).toBe(2);
  });

  it('misses a Just right answer by the steps away in either direction', () => {
    expect(scaleMiss(3, 3, 'just-right', COMPLEXITY_STEPS)).toBe(0);
    expect(scaleMiss(2, 3, 'just-right', COMPLEXITY_STEPS)).toBe(1);
    expect(scaleMiss(4, 3, 'just-right', COMPLEXITY_STEPS)).toBe(1);
    expect(scaleMiss(5, 3, 'just-right', COMPLEXITY_STEPS)).toBe(2);
  });
});
