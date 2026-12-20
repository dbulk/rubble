import { BRICK_HEIGHT, BRICK_WIDTH, type Brick } from './bricks.ts';
import type { Random } from './random.ts';

const GRAVITY = 900;
const PIECES = 5; // worth catching, from each brick
const MIN_SIZE = 9;
const MAX_SIZE = 17;

// In dollars, by strength, for catching every piece. Harder bricks pay more for each hit they take.
export const WORTH: Readonly<Record<number, number>> = { 1: 10, 2: 25, 3: 50, 4: 80, 5: 120 };

/** A bit of broken brick. x and y are its middle, and the corners go around it, at a size of 1. */
export interface Chunk {
  x: number, y: number, vx: number, vy: number, angle: number, spin: number
  readonly size: number, readonly strength: number
  readonly corners: ReadonlyArray<readonly [x: number, y: number]>
}

/** A piece big enough to be worth something */
export interface Rubble extends Chunk { readonly value: number }

/** Flies outwards from somewhere in the brick */
export function chip ({ x, y, strength }: Brick, size: number, random: Random): Chunk {
  const between = (min: number, max: number): number => min + random() * (max - min);
  const across = random();
  const corners = Math.floor(between(4, 8));
  return {
    x: x + across * BRICK_WIDTH,
    y: y + between(0, BRICK_HEIGHT),
    vx: (across - 0.5) * 160 + between(-70, 70),
    vy: between(-200, 40),
    angle: between(0, Math.PI * 2),
    spin: between(-9, 9),
    size,
    strength,
    corners: Array.from({ length: corners }, (_, i) => {
      const angle = (i + between(-0.3, 0.3)) / corners * Math.PI * 2;
      const reach = between(0.35, 0.6);
      return [Math.cos(angle) * reach, Math.sin(angle) * reach * 0.8] as const;
    })
  };
}

export function fall (chunk: Chunk, dt: number): void {
  chunk.vy += GRAVITY * dt;
  chunk.x += chunk.vx * dt;
  chunk.y += chunk.vy * dt;
  chunk.angle += chunk.spin * dt;
}

/** Shares out what a brick is worth by the size of each piece, in whole dollars and at least one each */
export function crumble (brick: Brick, random: Random): Rubble[] {
  const sizes = Array.from({ length: PIECES }, () => MIN_SIZE + random() * (MAX_SIZE - MIN_SIZE));
  const areas = sizes.map((size) => size ** 2);
  const total = areas.reduce((sum, area) => sum + area, 0);
  const spare = WORTH[brick.strength] - PIECES;
  let area = 0;
  let shared = 0;
  return sizes.map((size, i) => {
    area += areas[i];
    const upTo = Math.round(spare * area / total);
    const value = 1 + upTo - shared;
    shared = upTo;
    return { ...chip(brick, size, random), value };
  });
}
