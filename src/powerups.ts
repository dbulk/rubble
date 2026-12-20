import type { Random } from './random.ts';

export type PowerupType = 'long' | 'slow' | 'extra' | 'multi' | 'magnet' | 'net' | 'heavy' | 'dynamite' | 'short' | 'fast';

export interface Powerup {
  readonly name: string
  readonly good: boolean
  /** How often it turns up, next to the others that are as good or bad */
  readonly weight: number
  /** How long it stays on, if it runs on a clock */
  readonly seconds?: number
  /** How many times it works, if it's used up instead */
  readonly uses?: number
  /** Catching one while the other is on turns that off, and does nothing else */
  readonly opposite?: PowerupType
}

export const POWERUPS: Readonly<Record<PowerupType, Powerup>> = {
  long: { name: 'Long beam', good: true, weight: 4, seconds: 20, opposite: 'short' },
  slow: { name: 'Slow', good: true, weight: 3, seconds: 12, opposite: 'fast' },
  extra: { name: 'Extra ball', good: true, weight: 1 },
  multi: { name: 'Multiball', good: true, weight: 4 },
  magnet: { name: 'Magnet', good: true, weight: 3, uses: 5 },
  net: { name: 'Safety net', good: true, weight: 3, uses: 1 },
  heavy: { name: 'Heavy ball', good: true, weight: 2, seconds: 7 },
  dynamite: { name: 'Dynamite', good: true, weight: 3, uses: 1 },
  short: { name: 'Short beam', good: false, weight: 1, seconds: 15, opposite: 'long' },
  fast: { name: 'Fast', good: false, weight: 1, seconds: 12, opposite: 'slow' }
};
export const POWERUP_TYPES = Object.keys(POWERUPS) as PowerupType[];

// The chance of a drop grows with each brick that had none, and starts over after one that did.
// That comes to about one brick in 8, without long dry spells.
const CHANCE_PER_BRICK = 0.025;

// Later levels are a little meaner
const GOOD_CHANCE = 0.75;
const GOOD_CHANCE_LOSS = 0.003; // per level
const MIN_GOOD_CHANCE = 0.6;

/** Decides what falls out of each broken brick */
export class Drops {
  private bricks = 0; // since the last drop
  private readonly random: Random;

  constructor (random: Random) {
    this.random = random;
  }

  next (level: number): PowerupType | undefined {
    this.bricks++;
    if (this.random() >= this.bricks * CHANCE_PER_BRICK) {
      return undefined;
    }
    this.bricks = 0;
    const good = this.random() < Math.max(MIN_GOOD_CHANCE, GOOD_CHANCE - GOOD_CHANCE_LOSS * (level - 1));
    const types = POWERUP_TYPES.filter((type) => POWERUPS[type].good === good);
    let at = this.random() * types.reduce((sum, type) => sum + POWERUPS[type].weight, 0);
    return types.find((type) => (at -= POWERUPS[type].weight) < 0);
  }
}
