import { BRICK_HEIGHT, BRICK_WIDTH, HEIGHT, type Brick } from './game.ts';
import type { Random } from './random.ts';

const GRAVITY = 900;
const BLAST_SECONDS = 0.45;
const DUST_DRAG = 3; // how fast dust slows in the air

/** The corners go around its middle, at a size of 1 */
export interface Chunk {
  x: number, y: number, vx: number, vy: number, angle: number, spin: number, size: number, strength: number
  corners: ReadonlyArray<readonly [x: number, y: number]>
}

/** Age runs from 0 to 1, when it's gone */
export interface Dust { x: number, y: number, vx: number, vy: number, size: number, age: number, life: number, strength: number }

/** A ring of fire spreading from where dynamite went off. Age runs from 0 to 1, when it's gone. */
export interface Blast { x: number, y: number, age: number }

/** Bits of brick falling off the screen, and dust that hangs. Only for looks: the ball goes straight through them. */
export class Debris {
  chunks: Chunk[] = [];
  dust: Dust[] = [];
  blasts: Blast[] = [];
  private readonly random: Random;

  constructor (random: Random) {
    this.random = random;
  }

  /** A few big chunks among lots of grit, with a puff of dust for every three */
  add ({ x, y, strength }: Brick, count: number): void {
    for (let i = 0; i < count; i++) {
      const across = this.random();
      const size = 2 + 13 * this.random() ** 2.5;
      this.chunks.push({
        x: x + across * BRICK_WIDTH,
        y: y + this.between(0, BRICK_HEIGHT),
        vx: (across - 0.5) * 160 + this.between(-70, 70), // outwards
        vy: this.between(-200, 40),
        angle: this.between(0, Math.PI * 2),
        spin: this.between(-9, 9),
        size,
        strength,
        corners: this.corners()
      });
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

    for (const chunk of this.chunks) {
      chunk.vy += GRAVITY * dt;
      chunk.x += chunk.vx * dt;
      chunk.y += chunk.vy * dt;
      chunk.angle += chunk.spin * dt;
    }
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

  private corners (): Chunk['corners'] {
    const count = Math.floor(this.between(4, 8));
    return Array.from({ length: count }, (_, i) => {
      const angle = (i + this.between(-0.3, 0.3)) / count * Math.PI * 2;
      const reach = this.between(0.35, 0.6);
      return [Math.cos(angle) * reach, Math.sin(angle) * reach * 0.8];
    });
  }
}
