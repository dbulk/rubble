import { LEVELS } from './levels.ts';
import type { PowerupType } from './powerups.ts';

export const BRICK_WIDTH = 50;
export const BRICK_HEIGHT = 24;
const TOP_ROWS = 2; // left empty above the bricks

/** x and y are the top left corner. Strength is the hits it started with, and left is how many remain. */
export interface Brick {
  readonly x: number, readonly y: number, readonly strength: number, left: number
  /** Falls out when it breaks */
  hides?: PowerupType | undefined
}

export function build (level: number): Brick[] {
  return LEVELS[(level - 1) % LEVELS.length].flatMap((row, y) => [...row].flatMap((cell, x) => {
    const strength = Number(cell);
    return strength === 0
      ? []
      : [{ x: x * BRICK_WIDTH, y: (y + TOP_ROWS) * BRICK_HEIGHT, strength, left: strength }];
  }));
}
