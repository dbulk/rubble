import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BRICK_HEIGHT, BRICK_WIDTH } from '../src/bricks.ts';
import {
  BALLS, BALL_SIZE, Game, HEIGHT, PADDLE_TOP, PADDLE_WIDTH, WIDTH, type GameEvent
} from '../src/game.ts';
import { SHAPES, layout } from '../src/levels.ts';
import { seeded } from '../src/random.ts';
import { WARES } from '../src/shop.ts';

const STEP = 1 / 240;

/** A launched game with one brick, in the middle of the field */
function oneBrick (strength: number): Game {
  const game = new Game(seeded(1));
  game.launch();
  game.bricks = [{ x: 300, y: 300, strength, left: strength }];
  return game;
}

/** Steps until something happens */
function next (game: Game): GameEvent[] {
  for (let i = 0; i < 5000; i++) {
    const events = game.step(STEP, 0);
    if (events.length > 0) {
      return events;
    }
  }
  assert.fail('nothing happened');
}

const types = (events: GameEvent[]): string[] => events.map(({ type }) => type);

/** Plays by staying under the ball, at some part of the paddle to vary the angle, and buys whatever it can */
function autoplay (seed: number, steps: number, level = 1): { game: Game, events: GameEvent[] } {
  const random = seeded(seed);
  const game = new Game(random);
  if (level > 1) {
    game.level = level - 1;
    game.bricks = [];
  }
  const events: GameEvent[] = [];
  let aim = 0;
  for (let i = 0; i < steps; i++) {
    game.launch();
    WARES.forEach((ware) => { game.buy(ware); });
    const coming = game.inPlay.filter(({ vy }) => vy > 0);
    const ball = (coming.length > 0 ? coming : game.inPlay).reduce((lowest, other) => other.y > lowest.y ? other : lowest);
    game.placePaddle(ball.x + aim * game.paddleWidth);
    const stepped = game.step(STEP, 0);
    if (stepped.some(({ type }) => type === 'paddle' || type === 'stick')) {
      aim = (random() - 0.5) * 0.9;
    }
    events.push(...stepped);
    for (const { x, y } of game.inPlay) {
      assert.ok(x >= BALL_SIZE / 2 && x <= WIDTH - BALL_SIZE / 2 && y >= BALL_SIZE / 2, 'the balls stay in the field');
    }
  }
  return { game, events };
}

test('every level is 12 bricks across, made of bricks the renderer knows, and clear of the paddle', () => {
  const random = seeded(1);
  for (let level = 1; level <= 1000; level++) {
    const rows = layout(level, random);
    for (const row of rows) {
      assert.match(row, /^[ 1-5]{12}$/);
    }
    assert.ok(rows.join('').replace(/ /g, '').length >= 30, `level ${level} has enough to hit`);
    assert.ok((rows.length + 2) * BRICK_HEIGHT < HEIGHT / 2);
  }
  assert.equal(12 * BRICK_WIDTH, WIDTH);
});

test('no layout comes up twice, and the patterns are different every game', () => {
  const layouts = (seed: number): string[] => {
    const random = seeded(seed);
    return Array.from({ length: 200 }, (_, i) => layout(i + 1, random).join('\n'));
  };
  const [one, two] = [layouts(1), layouts(2)];
  assert.equal(new Set(one).size, 200);
  assert.equal(one.filter((level) => two.includes(level)).length, SHAPES.length);
});

test('bricks get harder', () => {
  const hardest = (level: number): number => Math.max(...layout(level, seeded(1)).flatMap((row) => [...row].map(Number)));
  assert.deepEqual([2, 8, 14, 22].map(hardest), [2, 3, 4, 5]);
});

test('the ball rides on the paddle until launched, then goes up', () => {
  const game = new Game(seeded(1));
  game.step(0.1, 1);
  assert.ok(game.paddle > WIDTH / 2);
  assert.equal(game.inPlay[0].x, game.paddle);
  game.launch();
  assert.ok(game.inPlay[0].vy < 0);
});

test('the ball launches at the same speed on every level', () => {
  const speeds = [1, 5, 50].map((level) => {
    const game = new Game(seeded(1));
    game.level = level;
    game.launch();
    return Math.round(Math.hypot(game.inPlay[0].vx, game.inPlay[0].vy));
  });
  assert.equal(new Set(speeds).size, 1);
});

test('the paddle stays in the field', () => {
  const game = new Game(seeded(1));
  game.placePaddle(-100);
  assert.equal(game.paddle, PADDLE_WIDTH / 2);
  game.placePaddle(WIDTH + 100);
  assert.equal(game.paddle, WIDTH - PADDLE_WIDTH / 2);
});

test('a brick sends the ball back from the side it was hit on', () => {
  const fromBelow = oneBrick(2);
  Object.assign(fromBelow.inPlay[0], { x: 325, y: 350, vx: 0, vy: -400 });
  assert.deepEqual(types(next(fromBelow)), ['crack']);
  assert.equal(fromBelow.inPlay[0].vy, 400);

  const fromLeft = oneBrick(2);
  Object.assign(fromLeft.inPlay[0], { x: 270, y: 312, vx: 400, vy: 0 });
  assert.deepEqual(types(next(fromLeft)), ['crack']);
  assert.equal(fromLeft.inPlay[0].vx, -400);
});

test('a brick takes as many hits as its strength, and the last one clears the level', () => {
  const game = oneBrick(2);
  Object.assign(game.inPlay[0], { x: 325, y: 350, vx: 0, vy: -400 });
  next(game);
  Object.assign(game.inPlay[0], { x: 325, y: 350, vx: 0, vy: -400 });
  assert.deepEqual(types(next(game)), ['break', 'cleared']);
  assert.ok(game.inPlay[0].held);
  game.launch();
  assert.ok(game.inPlay[0].held, 'nothing to launch at yet');
  game.placePaddle(0);
  let events: GameEvent[] = [];
  while (!types(events).includes('level')) {
    events = next(game);
  }
  assert.equal(game.rubble.length, 0);
  assert.equal(game.level, 2);
  assert.ok(game.bricks.length > 0);
});

test('where the ball lands on the paddle sets its angle', () => {
  for (const offset of [-40, 0, 40]) {
    const game = oneBrick(1);
    Object.assign(game.inPlay[0], { x: game.paddle + offset, y: PADDLE_TOP - 30, vx: 0, vy: 400 });
    assert.deepEqual(types(next(game)), ['paddle']);
    assert.equal(Math.sign(Math.round(game.inPlay[0].vx)), Math.sign(offset));
    assert.ok(game.inPlay[0].vy < 0);
  }
});

test('the game is over once every ball is lost', () => {
  const game = new Game(seeded(1));
  for (let ball = BALLS; ball > 0; ball--) {
    assert.equal(game.balls, ball);
    game.launch();
    Object.assign(game.inPlay[0], { x: 10, y: HEIGHT - 20, vx: 0, vy: 400 });
    assert.deepEqual(types(next(game)), ['lost']);
  }
  assert.ok(game.over);
  game.launch();
  assert.deepEqual(game.step(STEP, 0), []);
});

test('levels can be cleared, and go on past the last shape', () => {
  for (const start of [1, SHAPES.length * 2 - 1]) {
    const { game, events } = autoplay(1, 200_000, start);
    assert.ok(game.level > start + 2, `only got from level ${start} to ${game.level}`);
    assert.equal(events.filter(({ type }) => type === 'cleared').length, game.level - start);
  }
});

test('the same seed and moves always give the same game', () => {
  const [first, again] = [autoplay(7, 20_000), autoplay(7, 20_000)];
  assert.deepEqual(first.game.inPlay[0], again.game.inPlay[0]);
  assert.equal(first.game.shop.earned, again.game.shop.earned);
});
