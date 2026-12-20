import { BRICK_HEIGHT, BRICK_WIDTH, HEIGHT, type Brick } from './game.ts';
import type { Random } from './random.ts';

const GRAVITY = 900;

export interface Chunk { x: number, y: number, vx: number, vy: number, angle: number, spin: number, size: number, strength: number }

/** Bits of brick falling off the screen. Only for looks: the ball goes straight through them. */
export class Debris {
  chunks: Chunk[] = [];
  private readonly random: Random;

  constructor (random: Random) {
    this.random = random;
  }

  add ({ x, y, strength }: Brick, count: number): void {
    const between = (min: number, max: number): number => min + this.random() * (max - min);
    for (let i = 0; i < count; i++) {
      this.chunks.push({
        x: x + between(0, BRICK_WIDTH),
        y: y + between(0, BRICK_HEIGHT),
        vx: between(-90, 90),
        vy: between(-160, 40),
        angle: between(0, Math.PI),
        spin: between(-8, 8),
        size: between(4, 13),
        strength
      });
    }
  }

  step (dt: number): void {
    for (const chunk of this.chunks) {
      chunk.vy += GRAVITY * dt;
      chunk.x += chunk.vx * dt;
      chunk.y += chunk.vy * dt;
      chunk.angle += chunk.spin * dt;
    }
    this.chunks = this.chunks.filter(({ y, size }) => y < HEIGHT + size);
  }
}
