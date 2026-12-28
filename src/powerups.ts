export type GoodType = 'long' | 'slow' | 'extra' | 'multi' | 'magnet' | 'net' | 'heavy' | 'dynamite';
export type BadType = 'short' | 'fast';
export type PowerupType = GoodType | BadType;

export interface Powerup {
  readonly name: string
  readonly good: boolean
  /** How long it stays on, if it runs on a clock */
  readonly seconds?: number
  /** How many times it works, if it's used up instead */
  readonly uses?: number
  /** Whether it stays on until the level is cleared or the ball is lost */
  readonly wholeLevel?: boolean
  /** Catching one while the other is on turns that off, and does nothing else */
  readonly opposite?: PowerupType
}

/** One that the shop sells */
export interface GoodPowerup extends Powerup {
  readonly about: string
  /** In dollars, for the first one */
  readonly price: number
  /** How many each level can have */
  readonly most: number
}

export const POWERUPS: Readonly<Record<GoodType, GoodPowerup> & Record<BadType, Powerup>> = {
  long: { name: 'Long beam', about: 'Catch more, all level', good: true, price: 150, most: 3, wholeLevel: true, opposite: 'short' },
  slow: { name: 'Slow', about: 'A slower ball, all level', good: true, price: 125, most: 3, wholeLevel: true, opposite: 'fast' },
  magnet: { name: 'Magnet', about: 'Holds the ball, 5 times', good: true, price: 100, most: 3, uses: 5 },
  net: { name: 'Safety net', about: 'Saves the ball once', good: true, price: 125, most: 3, uses: 1 },
  multi: { name: 'Multiball', about: 'Splits every ball in three', good: true, price: 200, most: 3 },
  dynamite: { name: 'Dynamite', about: 'Blows up a block of bricks', good: true, price: 150, most: 3, uses: 1 },
  heavy: { name: 'Heavy ball', about: 'Smashes through, 10 seconds', good: true, price: 250, most: 3, seconds: 10 },
  extra: { name: 'Extra ball', about: 'One more to lose', good: true, price: 500, most: 1 },
  short: { name: 'Short beam', good: false, seconds: 15, opposite: 'long' },
  fast: { name: 'Fast', good: false, seconds: 12, opposite: 'slow' }
};
export const POWERUP_TYPES = Object.keys(POWERUPS) as PowerupType[];
export const BAD_TYPES = ['short', 'fast'] as const satisfies readonly BadType[];
