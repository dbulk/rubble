import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BALLS, Game, HEIGHT, LONG_PADDLE_WIDTH, PADDLE_TOP, PADDLE_WIDTH, SHORT_PADDLE_WIDTH, WIDTH } from '../src/game.ts';
import { Drops, POWERUPS, type PowerupType } from '../src/powerups.ts';
import { seeded } from '../src/random.ts';

const STEP = 1 / 240;

/** A launched game with one brick, out of the way of the ball, which goes up and down in the middle */
function playing (): Game {
  const game = new Game(seeded(1));
  game.launch();
  game.bricks = [{ x: 0, y: 48, strength: 1, left: 1 }];
  Object.assign(game.ball, { x: WIDTH / 2, vx: 0, vy: -460 });
  return game;
}

function give (game: Game, type: PowerupType): string[] {
  game.falling.push({ type, x: game.paddle, y: PADDLE_TOP });
  return game.step(STEP, 0).map((event) => event.type);
}

function run (game: Game, seconds: number): void {
  for (let i = 0; i < seconds / STEP; i++) {
    game.step(STEP, 0);
  }
}

test('about one brick in 8 drops something, never with a long wait, and mostly good', () => {
  for (const { level, share } of [{ level: 1, share: 0.75 }, { level: 50, share: 0.6 }]) {
    const drops = new Drops(seeded(level));
    let wait = 0;
    let longest = 0;
    const dropped: PowerupType[] = [];
    for (let i = 0; i < 80_000; i++) {
      const type = drops.next(level);
      wait = type === undefined ? wait + 1 : 0;
      longest = Math.max(longest, wait);
      if (type !== undefined) {
        dropped.push(type);
      }
    }
    assert.ok(Math.abs(80_000 / dropped.length - 8) < 1, `one in ${80_000 / dropped.length}`);
    assert.ok(longest < 40);
    assert.ok(Math.abs(dropped.filter((type) => POWERUPS[type].good).length / dropped.length - share) < 0.02);
  }
});

test('a powerup falls, and is caught by the paddle or lost', () => {
  const game = playing();
  game.falling.push({ type: 'extra', x: game.paddle, y: 400 }, { type: 'extra', x: 20, y: 400 });
  run(game, 3);
  assert.equal(game.balls, BALLS + 1);
  assert.deepEqual(game.falling, []);
});

test('the beam changes length for a while', () => {
  for (const { type, width } of [{ type: 'long', width: LONG_PADDLE_WIDTH }, { type: 'short', width: SHORT_PADDLE_WIDTH }] as const) {
    const game = playing();
    assert.deepEqual(give(game, type), [type === 'long' ? 'good' : 'bad']);
    assert.equal(game.paddleWidth, width);
    game.placePaddle(0);
    assert.equal(game.paddle, width / 2);
    game.placePaddle(WIDTH / 2);
    run(game, 21);
    assert.equal(game.paddleWidth, PADDLE_WIDTH);
  }
});

test('opposites cancel, and the same again starts its time over', () => {
  const game = playing();
  give(game, 'long');
  run(game, 5);
  give(game, 'long');
  assert.ok((game.active.get('long') ?? 0) > 19);
  give(game, 'short');
  assert.equal(game.active.size, 0);
});

test('slow and fast change how far the ball goes', () => {
  const distance = (type?: PowerupType): number => {
    const game = playing();
    if (type !== undefined) {
      give(game, type);
    }
    const { y } = game.ball;
    run(game, 0.2);
    return y - game.ball.y;
  };
  assert.ok(distance('slow') < distance());
  assert.ok(distance('fast') > distance());
});

test('time only runs out while the ball is moving', () => {
  const game = new Game(seeded(1));
  give(game, 'long');
  run(game, 60);
  assert.equal(game.active.get('long'), 20);
});

test('losing a ball ends everything that was on or falling', () => {
  const game = playing();
  give(game, 'long');
  game.falling.push({ type: 'slow', x: 20, y: 100 });
  Object.assign(game.ball, { x: 10, y: HEIGHT - 5, vx: 0, vy: 400 });
  run(game, 0.2);
  assert.equal(game.balls, BALLS - 1);
  assert.equal(game.active.size, 0);
  assert.deepEqual(game.falling, []);
});
