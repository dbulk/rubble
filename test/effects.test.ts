import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Effects } from '../src/effects.ts';
import { Game, type GameEvent } from '../src/game.ts';
import { seeded } from '../src/random.ts';

const game = new Game(seeded(1));
const broken: GameEvent = { type: 'break', brick: { x: 100, y: 100, strength: 2, left: 0 } };

function after (...events: GameEvent[]): Effects {
  const effects = new Effects(seeded(1));
  events.forEach((event) => { effects.react(event, game, false); });
  return effects;
}

test('grit falls off the bottom and is gone', () => {
  const effects = after(broken);
  assert.equal(effects.chunks.length, 21);
  for (let i = 0; i < 180; i++) {
    effects.step(1 / 60);
  }
  assert.equal(effects.chunks.length, 0);
});

test('dust spreads from a brick and fades away', () => {
  const effects = after(broken);
  assert.equal(effects.dust.length, 7);
  effects.step(0.1);
  assert.ok(effects.dust.every(({ age }) => age > 0 && age < 1));
  for (let i = 0; i < 60; i++) {
    effects.step(1 / 60);
  }
  assert.equal(effects.dust.length, 0);
});

test('catches close together add up in one callout, and later ones start again', () => {
  const effects = after({ type: 'catch', value: 3 });
  effects.step(0.2);
  effects.react({ type: 'catch', value: 4 }, game, false);
  assert.equal(effects.gain?.text, '+$7');
  effects.step(0.6);
  effects.react({ type: 'catch', value: 5 }, game, false);
  assert.equal(effects.gain?.text, '+$5');
});

test('reduced motion leaves only the callouts', () => {
  const effects = new Effects(seeded(1));
  const events: GameEvent[] = [broken, { type: 'blast', x: 100, y: 100 }, { type: 'good', powerup: 'net' }, { type: 'catch', value: 3 }];
  events.forEach((event) => { effects.react(event, game, true); });
  assert.deepEqual([effects.chunks, effects.dust, effects.blasts], [[], [], []]);
  assert.equal(effects.name?.text, 'Safety net');
  assert.equal(effects.gain?.text, '+$3');
});
