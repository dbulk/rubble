import { BRICK_HEIGHT, BRICK_WIDTH, type Brick } from './bricks.ts';
import { HEIGHT, type Game, type GameEvent } from './game.ts';
import { money } from './money.ts';
import { POWERUPS } from './powerups.ts';
import type { Random } from './random.ts';
import { chip, fall, type Chunk } from './rubble.ts';

const BLAST_SECONDS = 0.45;
const CALLOUT_SECONDS = 1.1;
const SAME_CATCH = 0.4; // how far a callout can be gone and still have more added to it
const BREAK_GRIT = 21;
const CRACK_GRIT = 6;
const DUST_DRAG = 3; // how fast dust slows in the air

/** Age runs from 0 to 1, when it's gone */
export interface Dust { x: number, y: number, vx: number, vy: number, size: number, age: number, life: number, strength: number }

/** A ring of fire spreading from where dynamite went off. Age runs from 0 to 1, when it's gone. */
export interface Blast { x: number, y: number, age: number }

/** What was caught, rising from where that was. Age runs from 0 to 1, when it's gone. */
export interface Callout { readonly text: string, readonly x: number, age: number }

/** Grit, dust, fire and callouts, all set off by what happens in the game. Only for looks: the rubble worth catching is in the game. */
export class Effects {
  chunks: Chunk[] = [];
  dust: Dust[] = [];
  blasts: Blast[] = [];
  /** Of the last powerup caught */
  name: Callout | undefined;
  /** Money from the last rubble caught */
  gain: Callout & { readonly value: number } | undefined;
  private readonly random: Random;

  constructor (random: Random) {
    this.random = random;
  }

  /** With reduced motion there are only callouts */
  react (event: GameEvent, { paddle }: Game, reducedMotion: boolean): void {
    if ('powerup' in event) {
      this.name = { text: POWERUPS[event.powerup].name, x: paddle, age: 0 };
    } else if (event.type === 'catch') {
      const value = event.value + (this.gain !== undefined && this.gain.age < SAME_CATCH ? this.gain.value : 0);
      this.gain = { text: `+${money(value)}`, value, x: paddle, age: 0 };
    } else if (reducedMotion) {
      return;
    } else if ('brick' in event) {
      this.addGrit(event.brick, event.type === 'break' ? BREAK_GRIT : CRACK_GRIT);
    } else if (event.type === 'blast') {
      this.blasts.push({ x: event.x, y: event.y, age: 0 });
    }
  }

  step (dt: number): void {
    for (const callout of [this.name, this.gain]) {
      if (callout !== undefined) {
        callout.age = Math.min(1, callout.age + dt / CALLOUT_SECONDS);
      }
    }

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

  /** Grit, too small to be worth catching, with a puff of dust for every three */
  private addGrit (brick: Brick, count: number): void {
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

  private between (min: number, max: number): number {
    return min + this.random() * (max - min);
  }
}
