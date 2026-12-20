import { POWERUPS, type GoodType } from './powerups.ts';

export type Ware = GoodType | 'sorting';

const GOOD_PER_BAD = 3; // every third good one brings a bad one with it
const LEVELS_PER_BAD = 5; // one more each time this many are cleared
const SORTING_PRICE = 200;

export const GOOD_WARES = (Object.keys(POWERUPS) as Array<keyof typeof POWERUPS>)
  .filter((type): type is GoodType => POWERUPS[type].good);
export const WARES: readonly Ware[] = [...GOOD_WARES, 'sorting'];

/** The money, and what it has bought: how many of each powerup are hidden in every level */
export class Shop {
  money = 0;
  earned = 0; // ever, whatever was spent
  private readonly bought = new Map<Ware, number>();

  count (ware: Ware): number {
    return this.bought.get(ware) ?? 0;
  }

  /** The good powerups to hide in a level, each as often as it was bought */
  get good (): GoodType[] {
    return GOOD_WARES.flatMap((type) => Array.from({ length: this.count(type) }, () => type));
  }

  /** How many bad ones to hide. It goes up as the levels do, but there are none before anything is bought. */
  bad (level: number): number {
    const good = this.good.length;
    const later = Math.floor((level - 1) / LEVELS_PER_BAD);
    return good === 0 ? 0 : Math.max(0, Math.floor(good / GOOD_PER_BAD) + later - this.count('sorting'));
  }

  /** Goes up with each one bought. There's none when there's no more to buy. */
  price (ware: Ware, level: number): number | undefined {
    const next = this.count(ware) + 1;
    if (ware === 'sorting') {
      return this.bad(level) > 0 ? SORTING_PRICE * next : undefined;
    }
    const { price, most } = POWERUPS[ware];
    return next > most ? undefined : price * next;
  }

  canBuy (ware: Ware, level: number): boolean {
    return (this.price(ware, level) ?? Infinity) <= this.money;
  }

  earn (value: number): void {
    this.money += value;
    this.earned += value;
  }

  /** Whether there was the money for it */
  buy (ware: Ware, level: number): boolean {
    if (!this.canBuy(ware, level)) {
      return false;
    }
    this.money -= this.price(ware, level) ?? 0;
    this.bought.set(ware, this.count(ware) + 1);
    return true;
  }
}
