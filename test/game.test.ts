import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BRICK_HEIGHT, BRICK_WIDTH } from '../src/bricks.ts';
import {
  BALLS, BALL_SIZE, Game, HEIGHT, PADDLE_TOP, PADDLE_WIDTH, WIDTH, type GameEvent, type Input
} from '../src/game.ts';
import { SHAPES, layout } from '../src/levels.ts';
import { pattern } from '../src/patterns.ts';
import { seeded } from '../src/random.ts';
import { WARES } from '../src/shop.ts';

const STEP = 1 / 240;

/** A launched game with one brick, in the middle of the field */
function oneBrick (strength: number): Game {
  const game = new Game(1);
  game.step(0, { launch: true });
  game.bricks = [{ x: 300, y: 300, strength, left: strength }];
  return game;
}

/** Steps until something happens */
function next (game: Game): GameEvent[] {
  for (let i = 0; i < 5000; i++) {
    const events = game.step(STEP);
    if (events.length > 0) {
      return events;
    }
  }
  assert.fail('nothing happened');
}

/** Everything about it, but how far it is into its random numbers */
const state = (game: Game): unknown => ({ ...game, random: undefined });

const types = (events: GameEvent[]): string[] => events.map(({ type }) => type);

/** Plays by staying under the ball, at some part of the paddle to vary the angle, and buys whatever it can */
function autoplay (seed: number, steps: number, level = 1): { game: Game, events: GameEvent[], inputs: Input[] } {
  const random = seeded(seed);
  const game = new Game(seed);
  const inputs: Input[] = [];
  if (level > 1) {
    game.level = level - 1;
    game.bricks = [];
  }
  const events: GameEvent[] = [];
  let aim = 0;
  for (let i = 0; i < steps; i++) {
    const coming = game.inPlay.filter(({ vy }) => vy > 0);
    const ball = (coming.length > 0 ? coming : game.inPlay).reduce((lowest, other) => other.y > lowest.y ? other : lowest);
    const input: Input = {
      paddle: ball.x + aim * game.paddleWidth,
      launch: true,
      buy: WARES.find((ware) => game.shop.canBuy(ware, game.level))
    };
    inputs.push(input);
    const stepped = game.step(STEP, input);
    if (stepped.some(({ type }) => type === 'paddle' || type === 'stick')) {
      aim = (random() - 0.5) * 0.9;
    }
    events.push(...stepped);
    for (const { x, y } of game.inPlay) {
      assert.ok(x >= BALL_SIZE / 2 && x <= WIDTH - BALL_SIZE / 2 && y >= BALL_SIZE / 2, 'the balls stay in the field');
    }
  }
  return { game, events, inputs };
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

test('patterns get harder', () => {
  const hardest = (level: number): number => Math.max(...pattern(level, seeded(1)).flatMap((row) => [...row].map(Number)));
  assert.deepEqual([2, 8, 14, 22].map(hardest), [2, 3, 4, 5]);
});

test('the ball rides on the paddle until launched, then goes up', () => {
  const game = new Game(1);
  game.step(0.1, { control: 1 });
  assert.ok(game.paddle > WIDTH / 2);
  assert.equal(game.inPlay[0].x, game.paddle);
  game.step(0, { launch: true });
  assert.ok(game.inPlay[0].vy < 0);
});

test('the ball launches at the same speed on every level', () => {
  const speeds = [1, 5, 50].map((level) => {
    const game = new Game(1);
    game.level = level;
    game.step(0, { launch: true });
    return Math.round(Math.hypot(game.inPlay[0].vx, game.inPlay[0].vy));
  });
  assert.equal(new Set(speeds).size, 1);
});

test('from level 6 the ball speeds up more, and to a higher top speed, with each powerup bought, but launches the same', () => {
  const speeds = (powerups: number, level: number): { launch: number, hit: number, top: number } => {
    const game = new Game(1);
    game.level = level;
    game.shop.money = 1e6;
    for (let i = 0; i < powerups; i++) {
      const ware = WARES.find((ware) => ware !== 'sorting' && game.shop.canBuy(ware, 1));
      assert.ok(ware !== undefined && game.shop.buy(ware, 1));
    }
    game.bricks = [{ x: 0, y: 0, strength: 1, left: 1 }];
    game.step(0, { launch: true });
    const [ball] = game.inPlay;
    const speed = (): number => Math.hypot(ball.vx, ball.vy);
    const bounce = (): number => { // off the middle of the paddle
      Object.assign(ball, { x: game.paddle, y: PADDLE_TOP - BALL_SIZE / 2 - 1, vx: 0, vy: speed() });
      assert.ok(game.step(STEP).some(({ type }) => type === 'paddle'));
      return speed();
    };
    const launch = speed();
    const hit = bounce() / launch;
    for (let i = 0; i < 60; i++) {
      bounce();
    }
    return { launch: Math.round(launch), hit: Number(hit.toFixed(4)), top: Math.round(speed()) };
  };
  assert.deepEqual(speeds(22, 5), { launch: 460, hit: 1.02, top: 800 });
  assert.deepEqual(speeds(0, 6), { launch: 460, hit: 1.02, top: 800 });
  assert.deepEqual(speeds(1, 6), { launch: 460, hit: 1.021, top: 820 });
  assert.deepEqual(speeds(22, 6), { launch: 460, hit: 1.042, top: 1240 });
});

test('the paddle stays in the field', () => {
  const game = new Game(1);
  game.step(0, { paddle: -100 });
  assert.equal(game.paddle, PADDLE_WIDTH / 2);
  game.step(0, { paddle: WIDTH + 100 });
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
  game.step(0, { launch: true });
  assert.ok(game.inPlay[0].held, 'nothing to launch at yet');
  game.step(0, { paddle: 0 });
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
  const game = new Game(1);
  for (let ball = BALLS; ball > 0; ball--) {
    assert.equal(game.balls, ball);
    game.step(0, { launch: true });
    Object.assign(game.inPlay[0], { x: 10, y: HEIGHT - 20, vx: 0, vy: 400 });
    assert.deepEqual(types(next(game)), ['lost']);
  }
  assert.ok(game.over);
  game.step(0, { launch: true });
  assert.deepEqual(game.step(STEP), []);
});

test('levels can be cleared, and go on past the last shape', () => {
  for (const start of [1, SHAPES.length]) {
    const { game, events } = autoplay(4, 200_000, start);
    assert.ok(game.level > start + 2, `only got from level ${start} to ${game.level}`);
    assert.equal(events.filter(({ type }) => type === 'cleared').length, game.level - start);
  }
});

test('a seed and a list of inputs give the same game again', () => {
  const { game, inputs } = autoplay(7, 40_000);
  assert.ok(game.level > 1 && game.shop.good.length > 0, 'it got somewhere');
  const { seed, moves } = JSON.parse(JSON.stringify({ seed: game.seed, moves: inputs })) as { seed: number, moves: Input[] };
  const again = new Game(seed);
  moves.forEach((input) => { again.step(STEP, input); });
  assert.deepEqual(state(again), state(game));
});

test('a step of no time only takes the input', () => {
  const game = oneBrick(1);
  game.shop.earn(1000);
  const before = { ...game.inPlay[0] };
  assert.deepEqual(game.step(0, { buy: 'net' }), [{ type: 'buy' }]);
  assert.deepEqual(game.inPlay[0], before);
  assert.equal(game.shop.count('net'), 1);
});
