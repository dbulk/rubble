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
  Object.assign(game.inPlay[0], { x: WIDTH / 2, vx: 0, vy: -460 });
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
    const { y } = game.inPlay[0];
    run(game, 0.2);
    return y - game.inPlay[0].y;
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
  Object.assign(game.inPlay[0], { x: 10, y: HEIGHT - 5, vx: 0, vy: 400 });
  run(game, 0.2);
  assert.equal(game.balls, BALLS - 1);
  assert.equal(game.active.size, 0);
  assert.deepEqual(game.falling, []);
});

test('multiball splits each ball in three, up to a limit, and only the last one lost counts', () => {
  const game = playing();
  give(game, 'multi');
  assert.equal(game.inPlay.length, 3);
  assert.equal(new Set(game.inPlay.map(({ vx }) => Math.round(vx))).size, 3);
  assert.ok(game.inPlay.every(({ vx, vy }) => vy < 0 && Math.abs(vy) > 200 && Math.round(Math.hypot(vx, vy)) === 460));
  give(game, 'multi');
  give(game, 'multi');
  assert.equal(game.inPlay.length, 15);

  game.inPlay = game.inPlay.slice(0, 2);
  for (const left of [BALLS, BALLS - 1]) {
    Object.assign(game.inPlay[0], { x: 10, y: HEIGHT + 10, vx: 0, vy: 400 });
    if (left === BALLS) {
      Object.assign(game.inPlay[1], { x: 300, y: 300, vx: 0, vy: -400 });
    }
    run(game, 0.1);
    assert.equal(game.balls, left);
    assert.equal(game.inPlay.length, 1);
  }
});

test('the magnet holds the ball where it landed until it is let go, five times', () => {
  const game = playing();
  give(game, 'magnet');
  for (let i = 0; i < 5; i++) {
    Object.assign(game.inPlay[0], { x: game.paddle + 30, y: PADDLE_TOP - 10, vx: 0, vy: 400 });
    run(game, 0.1);
    assert.ok(game.inPlay[0].held);
    game.placePaddle(200);
    assert.equal(game.inPlay[0].x, 230);
    game.placePaddle(WIDTH);
    assert.ok(game.inPlay[0].x <= WIDTH);
    game.placePaddle(WIDTH / 2);
    game.launch();
    run(game, 0.1);
    assert.ok(game.inPlay[0].y < PADDLE_TOP - 20 && game.inPlay[0].vx > 0);
  }
  Object.assign(game.inPlay[0], { x: game.paddle, y: PADDLE_TOP - 10, vx: 0, vy: 400 });
  run(game, 0.1);
  assert.ok(!game.inPlay[0].held);
});

test('the safety net saves a ball once', () => {
  const game = playing();
  give(game, 'net');
  for (const balls of [BALLS, BALLS - 1]) {
    Object.assign(game.inPlay[0], { x: 10, y: HEIGHT - 30, vx: 0, vy: 400 });
    run(game, 0.2);
    assert.equal(game.balls, balls);
  }
});

/** A launched game with a block of bricks, and the ball about to hit the middle of it from below */
function block (strength: number, across: number, down: number): Game {
  const game = playing();
  game.bricks = Array.from({ length: across * down }, (_, i) =>
    ({ x: 200 + (i % across) * 50, y: 200 + Math.floor(i / across) * 24, strength, left: strength }));
  Object.assign(game.inPlay[0], { x: 200 + across * 25, y: 200 + down * 24 + 10, vx: 0, vy: -460 });
  return game;
}

test('a heavy ball goes straight through any brick, scoring every hit it would have taken', () => {
  const game = block(3, 3, 3);
  give(game, 'heavy');
  run(game, 0.3);
  assert.equal(game.bricks.length, 6);
  assert.equal(game.score, 90);
  assert.ok(game.inPlay[0].vy < 0 && game.inPlay[0].y < 200);
});

test('dynamite takes out the next brick hit and those around it, once', () => {
  const game = block(3, 5, 3);
  give(game, 'dynamite');
  const events = game.step(0.02, 0).map(({ type }) => type);
  assert.deepEqual(events, ['blast', ...Array.from({ length: 6 }, () => 'break')]);
  assert.equal(game.bricks.length, 9);
  assert.ok(game.inPlay[0].vy > 0);
  assert.ok(!game.active.has('dynamite'));
});

test('clearing a level with either one starts the next with one ball, held', () => {
  for (const type of ['heavy', 'dynamite'] as const) {
    const game = block(1, 1, 1);
    give(game, 'multi');
    give(game, type);
    Object.assign(game.inPlay[0], { x: 225, y: 234, vx: 0, vy: -460 });
    run(game, 0.1);
    assert.equal(game.level, 2);
    assert.equal(game.inPlay.length, 1);
    assert.ok(game.inPlay[0].held);
    assert.equal(game.score, 10);
  }
});
