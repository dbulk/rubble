import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { look, press, wait } from './browser.ts';
import type { Game } from '../src/game.ts';

// jsdom can't hold the mouse
let holder: Element | null = null;
const setHolder = (element: Element | null): void => {
  holder = element;
  document.dispatchEvent(new Event('pointerlockchange'));
};
Object.defineProperty(document, 'pointerLockElement', { get: () => holder?.isConnected === true ? holder : null });
Object.defineProperty(document, 'fullscreenElement', { value: null });
document.exitPointerLock = () => { setHolder(null); };
HTMLElement.prototype.requestPointerLock = async function (this: HTMLElement) { setHolder(this); };
globalThis.matchMedia = (() => Object.assign(new EventTarget(), { matches: true })) as unknown as typeof matchMedia; // a mouse

await import('../src/main.ts');

type Rubble = HTMLElement & { game: Game, state: string };
let element: Rubble;

beforeEach(() => {
  element = document.createElement('rubble-game') as Rubble;
  document.body.replaceChildren(element);
  wait(1);
  look(element).click('Play');
});

const label = (): string => element.shadowRoot?.querySelector('.holding .held')?.textContent ?? '';

test('it holds the mouse during play, and says how to get it back', () => {
  assert.equal(holder, element);
  assert.equal(label(), 'Press Esc to release the mouse');
});

test('when the browser lets go, it pauses, and resuming holds the mouse again', () => {
  setHolder(null);
  assert.equal(element.state, 'paused');
  assert.equal(label(), '');
  wait(1);
  look(element).click('Resume');
  assert.equal(holder, element);
});

test('pausing and leaving the page both let go', () => {
  press('p');
  assert.equal(holder, null);
  wait(1);
  look(element).click('Resume');
  assert.notEqual(label(), '');
  element.remove();
  assert.equal(document.pointerLockElement, null);
  assert.equal(label(), '');
});

test('a held mouse moves the paddle by how far it goes, adding up between steps', () => {
  const canvas = element.shadowRoot?.querySelector('canvas') as HTMLCanvasElement;
  canvas.getBoundingClientRect = () => ({ left: 0, width: 600 }) as DOMRect;
  const from = element.game.paddle;
  for (const movementX of [-30, -20]) {
    window.dispatchEvent(Object.assign(new Event('pointermove'), { movementX, clientX: 0, pointerType: 'mouse' }));
  }
  wait(0.1);
  assert.equal(element.game.paddle, from - 50);
});

test('scrolling does nothing while the mouse is held, so a trackpad cannot go back a page', () => {
  const scrolls = (): boolean => window.dispatchEvent(new Event('wheel', { cancelable: true }));
  assert.equal(scrolls(), false);
  press('p');
  assert.equal(scrolls(), true);
});
