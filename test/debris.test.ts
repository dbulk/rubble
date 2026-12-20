import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Debris } from '../src/debris.ts';
import { seeded } from '../src/random.ts';

test('debris falls off the bottom and is gone', () => {
  const debris = new Debris(seeded(1));
  debris.add({ x: 100, y: 100, strength: 2, left: 0 }, 8);
  assert.equal(debris.chunks.length, 8);
  for (let i = 0; i < 180; i++) {
    debris.step(1 / 60);
  }
  assert.equal(debris.chunks.length, 0);
});

test('dust spreads from a brick and fades away', () => {
  const debris = new Debris(seeded(1));
  debris.add({ x: 100, y: 100, strength: 1, left: 0 }, 9);
  assert.equal(debris.dust.length, 3);
  debris.step(0.1);
  assert.ok(debris.dust.every(({ age }) => age > 0 && age < 1));
  for (let i = 0; i < 60; i++) {
    debris.step(1 / 60);
  }
  assert.equal(debris.dust.length, 0);
});
