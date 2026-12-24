import { el } from '@dbulk/game-shell';
import type { Game } from './game.ts';
import { money } from './money.ts';
import { POWERUPS, type PowerupType } from './powerups.ts';
import { WARES, type Ware } from './shop.ts';

/** A button for everything on sale, and a hint about what buying does */
export function drawWares (
  { shop, level }: Game, signs: Record<PowerupType, HTMLCanvasElement>, buy: (ware: Ware) => void
): HTMLElement[] {
  const wares = WARES.map((ware) => {
    const count = shop.count(ware);
    const price = shop.price(ware, level);
    const { name, about } = ware === 'sorting'
      ? { name: 'Sorting', about: 'One bad sign fewer in each level' }
      : POWERUPS[ware];
    const owned = ware === 'sorting' ? `${count} bought` : `${count} of ${POWERUPS[ware].most}`;
    const button = el('button', { type: 'button', className: 'ware', ariaDisabled: String(!shop.canBuy(ware, level)) },
      signs[ware === 'sorting' ? 'short' : ware],
      el('span', {}, `${name} `, el('small', {}, owned), el('small', { className: 'about' }, about)),
      el('b', {}, price !== undefined ? money(price) : ware === 'sorting' ? 'None to sort' : 'Full')
    );
    button.dataset['ware'] = ware;
    button.addEventListener('click', () => { buy(ware); });
    return button;
  });
  const bad = shop.bad(level);
  const hint = shop.good.length === 0
    ? 'What you buy is hidden in the bricks of every level.'
    : bad === 0
      ? 'Every third powerup brings a bad one with it.'
      : `Watch out for ${bad} bad ${bad === 1 ? 'one' : 'ones'} in each level.`;
  return [
    el('p', { className: 'funds', role: 'status' }, `${money(shop.money)} to spend`),
    el('div', { className: 'wares' }, ...wares),
    el('p', {}, hint)
  ];
}
