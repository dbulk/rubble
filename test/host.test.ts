import assert from 'node:assert/strict';
import { test } from 'node:test';
import { onHostVolume } from '../src/host.ts';

/** Stands in for the game's window and the page around it */
function frame (): { sent: unknown[], parent: object, receive: (event: object) => void } {
  const sent: unknown[] = [];
  const parent = { postMessage: (message: unknown) => { sent.push(message); } };
  let receive: (event: object) => void = () => {};
  const window = {
    parent,
    addEventListener: (_type: string, listener: typeof receive) => { receive = listener; }
  };
  Object.defineProperty(globalThis, 'window', { value: window, configurable: true });
  return { sent, parent, receive: (event) => { receive(event); } };
}

test('a game on its own page asks for nothing', () => {
  const { sent } = frame();
  Object.assign(window, { parent: window });
  onHostVolume(() => { assert.fail(); });
  assert.deepEqual(sent, []);
});

test('a framed game takes its volume from the page around it', () => {
  const { sent, parent, receive } = frame();
  const volumes: number[] = [];
  onHostVolume((volume) => { volumes.push(volume); });
  assert.deepEqual(sent, [{ type: 'game:uses', services: ['volume'] }]);

  const message = { source: parent, data: { type: 'host:volume', volume: 0.5 } };
  receive(message);
  receive({ ...message, data: { type: 'host:volume', volume: 7 } });
  assert.deepEqual(volumes, [0.5, 1]);

  receive({ ...message, source: {} });
  receive({ ...message, data: { type: 'host:volume', volume: 'loud' } });
  receive({ ...message, data: null });
  assert.deepEqual(volumes, [0.5, 1]);
});
