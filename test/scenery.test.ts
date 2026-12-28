import assert from 'node:assert/strict';
import { test } from 'node:test';
import { heightsOf, SCENES } from '../src/scenery.ts';
import SKYLINES from '../src/skylines.ts';

test('a skyline is a first height and the steps after it', () => {
  assert.deepEqual(heightsOf('0aVWU'), [10, 10, 11, 10]);
});

test('every level up to 50 has its own scene, above the ground and below the top of the field', () => {
  assert.equal(SCENES, 50);
  assert.equal(new Set(SKYLINES.map(({ ridges }) => ridges.join())).size, SCENES);
  for (const heights of SKYLINES.flatMap(({ ridges }) => ridges).map(heightsOf)) {
    assert.equal(heights.length, 121);
    assert.ok(heights.every((height) => height >= 0 && height <= 300));
  }
});
