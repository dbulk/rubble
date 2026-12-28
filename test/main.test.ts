import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isRunning, look, press, wait } from './browser.ts';
import type { Game } from '../src/game.ts';

await import('../src/main.ts'); // once there's a browser for it

type Rubble = HTMLElement & { game: Game, state: string };

function play (): Rubble {
  const element = document.createElement('rubble-game') as Rubble;
  document.body.replaceChildren(element);
  wait(1);
  look(element).click('Play');
  return element;
}

test('Space launches the ball, and everything stops while it is paused', () => {
  const element = play();
  const [ball] = element.game.inPlay;
  press(' ', 'Space');
  wait(0.1);
  assert.equal(ball.held, false);
  press('p');
  assert.equal(element.state, 'paused');
  assert.equal(isRunning(), false);
  const { y } = ball;
  wait(1);
  assert.equal(ball.y, y);
  press('Escape');
  wait(2.9);
  assert.equal(ball.y, y, 'not before the count is over');
  wait(0.2);
  assert.notEqual(ball.y, y);
});

test('the shop sells while it is paused', () => {
  const element = play();
  element.game.shop.earn(1000);
  press('b');
  const net = element.shadowRoot?.querySelector<HTMLElement>('[data-ware=net]');
  net?.click();
  assert.equal(element.game.shop.count('net'), 0, 'too soon to be meant for the shop');
  wait(1);
  net?.click();
  assert.equal(element.game.shop.count('net'), 1);
  assert.equal(element.state, 'paused');
});

test('a cleared level stops at the shop, and the last ball ends the game', () => {
  const element = play();
  const { game } = element;
  game.bricks = [];
  wait(0.1);
  assert.equal(look(element).title, 'Level 2');
  wait(1);
  look(element).click('Start');
  assert.equal(element.state, 'playing', 'without a count, as the ball waits');
  assert.equal(game.inPlay[0].held, true);
  game.balls = 1;
  press(' ', 'Space');
  wait(0.1);
  Object.assign(game.inPlay[0], { x: 10, y: 1000, vx: 0, vy: 400 });
  wait(0.1);
  assert.equal(element.state, 'over');
  assert.equal(look(element).title, 'You earned $0');
  wait(1);
  look(element).click('Play Again');
  assert.notEqual(element.game, game);
  assert.equal(element.state, 'playing');
});

test('play counts in after a pause, and pausing again starts the count over', () => {
  const element = play();
  const count = element.shadowRoot?.querySelector<HTMLElement>('.count');
  assert.equal(count?.hidden, true, 'not for a new game');
  press('p');
  wait(1);
  look(element).click('Resume');
  assert.equal(element.state, 'counting');
  assert.equal(count.textContent, '3');
  wait(2.5);
  assert.equal(count.textContent, '1');
  press('p');
  assert.equal(element.state, 'paused');
  assert.equal(count.hidden, true);
  wait(5);
  assert.equal(element.state, 'paused');
  look(element).click('Resume');
  assert.equal(count.textContent, '3');
  wait(3.1);
  assert.equal(element.state, 'playing');
  assert.equal(count.hidden, true);
});

test('a key held through the count works from the start, but one pressed and let go does nothing', () => {
  const element = play();
  press('p');
  wait(1);
  look(element).click('Resume');
  press(' ', 'Space');
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', code: 'ArrowLeft', bubbles: true, composed: true }));
  const { paddle } = element.game;
  wait(2.9);
  assert.equal(element.game.paddle, paddle);
  wait(0.3);
  assert.ok(element.game.paddle < paddle);
  assert.equal(element.game.inPlay[0].held, true);
  press('ArrowLeft'); // lets go
  element.remove();
});

test('fingers scroll only when they are not steering', () => {
  const element = play();
  assert.equal(element.style.touchAction, 'none');
  press('p');
  assert.equal(element.style.touchAction, '');
  wait(1);
  look(element).click('Resume');
  assert.equal(element.state, 'counting');
  assert.equal(element.style.touchAction, 'none');
  element.remove();
  assert.equal(element.style.touchAction, '');
});
