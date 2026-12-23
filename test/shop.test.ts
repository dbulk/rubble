import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game, PADDLE_TOP, WIDTH } from '../src/game.ts';
import { POWERUPS } from '../src/powerups.ts';
import { seeded } from '../src/random.ts';
import { WORTH, crumble } from '../src/rubble.ts';
import { GOOD_WARES, Shop, type Ware } from '../src/shop.ts';

const hidden = ({ bricks }: Game, good: boolean): number =>
  bricks.filter(({ hides }) => hides !== undefined && POWERUPS[hides].good === good).length;

function rich (): Game {
  const game = new Game(1);
  game.shop.earn(100_000);
  return game;
}

/** Whether there was the money for it */
const buy = (game: Game, ware: Ware): boolean => game.step(0, { buy: ware }).length > 0;

test('the pieces of a brick add up to what it is worth, and bigger ones are worth more', () => {
  const random = seeded(1);
  for (const strength of [1, 2, 3, 4, 5]) {
    for (let i = 0; i < 500; i++) {
      const pieces = crumble({ x: 0, y: 0, strength, left: 0 }, random).sort((a, b) => a.size - b.size);
      assert.equal(pieces.reduce((sum, { value }) => sum + value, 0), WORTH[strength]);
      assert.ok(pieces.every(({ value }) => value >= 1));
      assert.ok(pieces[pieces.length - 1].value >= pieces[0].value);
    }
  }
});

test('rubble is only worth something when it is caught', () => {
  const game = new Game(1);
  const [piece] = crumble({ x: 0, y: 0, strength: 3, left: 0 }, seeded(1));
  const falling = { ...piece, y: PADDLE_TOP - 40, vx: 0, vy: 0 };
  game.rubble = [{ ...falling, x: game.paddle, value: 7 }, { ...falling, x: 50, value: 9 }];
  const events = Array.from({ length: 240 }, () => game.step(1 / 240)).flat();
  assert.deepEqual(events, [{ type: 'catch', value: 7 }]);
  assert.equal(game.shop.money, 7);
  assert.equal(game.rubble.length, 0);
});

test('rubble stays between the walls', () => {
  const game = new Game(1);
  game.rubble = crumble({ x: 0, y: 48, strength: 1, left: 0 }, seeded(1)).map((piece) => ({ ...piece, vx: -900 }));
  for (let i = 0; i < 200; i++) {
    game.step(1 / 240);
    assert.ok(game.rubble.every(({ x }) => x >= 0 && x <= WIDTH));
  }
});

test('nothing is hidden, good or bad, until something is bought', () => {
  assert.ok(new Game(1).bricks.every(({ hides }) => hides === undefined));
  assert.equal(new Shop().bad(50), 0);
});

test('buying costs money, not earnings, and raises the price up to a limit', () => {
  const shop = new Shop();
  assert.ok(!shop.buy('magnet', 1));
  shop.earn(350);
  assert.ok(shop.buy('magnet', 1));
  assert.equal(shop.money, 250);
  assert.equal(shop.earned, 350);
  assert.equal(shop.price('magnet', 1), 200);
  shop.earn(10_000);
  assert.ok(shop.buy('magnet', 1) && shop.buy('magnet', 1));
  assert.ok(!shop.buy('magnet', 1));
});

test('what is bought goes into the bricks at once, with a bad one for every three', () => {
  const game = rich();
  for (const [i, ware] of (['long', 'slow', 'net', 'multi'] as const).entries()) {
    assert.ok(buy(game, ware));
    assert.equal(hidden(game, true), i + 1);
    assert.equal(hidden(game, false), i < 2 ? 0 : 1);
  }
  assert.ok(buy(game, 'sorting'));
  assert.equal(hidden(game, false), 0);
  assert.ok(!buy(game, 'sorting'), 'nothing left to sort');
});

test('every level hides all that was bought, and every fifth one cleared adds a bad one', () => {
  const game = rich();
  GOOD_WARES.forEach((ware) => { while (buy(game, ware)) { /* all of them */ } });
  const good = game.shop.good.length;
  for (let level = 2; level <= 11; level++) {
    game.bricks = [];
    game.step(1 / 240);
    assert.equal(game.level, level);
    assert.equal(hidden(game, true), good);
    assert.equal(hidden(game, false), Math.floor(good / 3) + Math.floor((level - 1) / 5));
  }
});

test('buying with no brick left counts from the next level', () => {
  const game = rich();
  game.bricks = [];
  assert.ok(buy(game, 'net'));
  game.step(1 / 240);
  assert.equal(hidden(game, true), 1);
});
