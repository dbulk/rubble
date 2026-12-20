import { BRICK_HEIGHT, BRICK_WIDTH, type Brick } from './bricks.ts';
import { HEIGHT } from './game.ts';
import type { Random } from './random.ts';
import { chip, fall, type Chunk } from './rubble.ts';

const BLAST_SECONDS = 0.45;
const DUST_DRAG = 3; // how fast dust slows in the air

/** Age runs from 0 to 1, when it's gone */
export interface Dust { x: number, y: number, vx: number, vy: number, size: number, age: number, life: number, strength: number }

/** A ring of fire spreading from where dynamite went off. Age runs from 0 to 1, when it's gone. */
export interface Blast { x: number, y: number, age: number }

/** Grit falling off the screen, and dust that hangs. Only for looks: the rubble worth catching is in the game. */
export class Debris {
  chunks: Chunk[] = [];
  dust: Dust[] = [];
  blasts: Blast[] = [];
  private readonly random: Random;

  constructor (random: Random) {
    this.random = random;
  }

  /** Grit, too small to be worth catching, with a puff of dust for every three */
  add (brick: Brick, count: number): void {
    const { x, y, strength } = brick;
    for (let i = 0; i < count; i++) {
      this.chunks.push(chip(brick, 2 + 5 * this.random() ** 2, this.random));
    }
    for (let i = 0; i < count / 3; i++) {
      const across = this.random();
      this.dust.push({
        x: x + across * BRICK_WIDTH,
        y: y + this.between(0.2, 0.8) * BRICK_HEIGHT,
        vx: (across - 0.5) * 110,
        vy: this.between(-40, 30),
        size: this.between(16, 30),
        age: 0,
        life: this.between(0.4, 0.9),
        strength
      });
    }
  }

  addBlast (x: number, y: number): void {
    this.blasts.push({ x, y, age: 0 });
  }

  step (dt: number): void {
    for (const blast of this.blasts) {
      blast.age += dt / BLAST_SECONDS;
    }
    this.blasts = this.blasts.filter(({ age }) => age < 1);

    this.chunks.forEach((chunk) => { fall(chunk, dt); });
    this.chunks = this.chunks.filter(({ y, size }) => y < HEIGHT + size);

    const slowing = Math.exp(-DUST_DRAG * dt);
    for (const puff of this.dust) {
      puff.vx *= slowing;
      puff.vy *= slowing;
      puff.x += puff.vx * dt;
      puff.y += puff.vy * dt;
      puff.age += dt / puff.life;
    }
    this.dust = this.dust.filter(({ age }) => age < 1);
  }

  private between (min: number, max: number): number {
    return min + this.random() * (max - min);
  }
}
