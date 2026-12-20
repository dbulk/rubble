import { el } from './dom.ts';
import type { Game } from './game.ts';
import { money } from './money.ts';
import { POWERUPS, type PowerupType } from './powerups.ts';
import { WARES, type Ware } from './shop.ts';

/** A button for everything on sale, and what the levels hide so far */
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
  return [
    el('p', { className: 'funds', role: 'status' }, `${money(shop.money)} to spend`),
    el('div', { className: 'wares' }, ...wares),
    el('p', {}, `Each level hides ${shop.good.length} good and ${shop.bad(level)} bad. Every third good one brings a bad one.`)
  ];
}
