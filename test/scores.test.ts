import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { look } from './browser.ts';

await import('../src/main.ts'); // once there's a browser for it

test('scores and settings from earlier versions are still there', () => {
  for (const [key, saved] of [['mine', '[{"score":8250,"at":1766400000000}]'], ['earned', '8250']]) {
    localStorage.clear();
    localStorage.setItem(`rubble:${key}`, saved);
    localStorage.setItem('rubble:muted', 'true');
    const element = document.createElement('rubble-game');
    document.body.replaceChildren(element);
    look(element).click('High Scores');
    assert.match(look(element).text, /\$8,250/, key);
    look(element).click('Sound: Off'); // throws if it isn't
  }
  localStorage.clear();
});

test('scores.json sets both limits, for a page to check scores by', () => {
  const { boards } = JSON.parse(readFileSync(new URL('../src/public/scores.json', import.meta.url), 'utf8')) as
    { boards: Record<string, { most: number, perSecond: number }> };
  assert.deepEqual(Object.keys(boards), ['main']);
  assert.ok(boards.main.most > 0 && boards.main.perSecond > 0);
});
