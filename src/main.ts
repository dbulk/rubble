import { Debris } from './debris.ts';
import { el, reducedMotion } from './dom.ts';
import { Game, WIDTH, type GameEvent } from './game.ts';
import { onHostVolume } from './host.ts';
import { Keys } from './input.ts';
import { POWERUPS } from './powerups.ts';
import { seeded } from './random.ts';
import { Renderer, type Callout } from './renderer.ts';
import { Sound } from './sound.ts';
import { load, save } from './storage.ts';
import styles from './styles.ts';

const TITLE = 'Rubble';
const HELP = `Knock down every brick.
Catch the round signs, dodge the diamonds.
Move: mouse, touch, A/D or ←/→
Launch: click, let go or Space
Pause: P`;

const CALLOUT_SECONDS = 1.1;
const STEP = 1 / 240;
const MAX_FRAME = 0.1; // after a hiccup, carry on from where play was instead of catching up

const onButton = (event: Event): boolean => event.composedPath()[0] instanceof HTMLButtonElement;

class GameElement extends HTMLElement {
  private game = new Game(seeded(Date.now()));
  private playing = false;
  private lastFrame = 0;
  private unplayed = 0; // seconds of real time not yet stepped through

  private callout: Callout | undefined;
  private readonly debris = new Debris(Math.random);
  private readonly keys = new Keys();
  private readonly renderer = new Renderer();
  private readonly sound = new Sound();
  private readonly soundButton = this.button('', () => { this.sound.toggle(); this.showSound(); });
  private readonly pauseButton = this.button('Pause', () => { this.pause(); });
  private readonly page = el('div', { className: 'page' },
    el('header', {}, el('h1', {}, TITLE), this.soundButton, this.pauseButton),
    this.renderer.canvas
  );

  private readonly dialog = el('dialog');

  constructor () {
    super();
    this.renderer.canvas.role = 'img';
    this.attachShadow({ mode: 'open' }).append(el('style', {}, styles), this.page, this.dialog);
    // Play goes on however the dialog was closed, by its button or the Escape key
    this.dialog.addEventListener('close', () => { this.play(); });
    this.showSound();
  }

  connectedCallback (): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('pointerdown', this.onPointer);
    window.addEventListener('pointermove', this.onPointer);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('blur', this.pause);
    document.addEventListener('visibilitychange', this.pause);
    this.draw();
    this.showDialog(TITLE, HELP, 'Play');
  }

  disconnectedCallback (): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointerdown', this.onPointer);
    window.removeEventListener('pointermove', this.onPointer);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('blur', this.pause);
    document.removeEventListener('visibilitychange', this.pause);
    this.playing = false;
  }

  /** Hands the volume, from 0 to 1, to whatever is around the game. The game's own sound button goes away. */
  setVolume (volume: number): void {
    this.sound.hostVolume = volume;
    this.soundButton.hidden = true;
  }

  private button (label: string, onClick: () => void, className = ''): HTMLButtonElement {
    const button = el('button', { type: 'button', className }, label);
    button.addEventListener('click', onClick);
    return button;
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (!this.playing || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') {
      event.preventDefault(); // or the same Escape closes the dialog it opens
      this.pause();
    } else if (event.code === 'Space' && !onButton(event)) {
      event.preventDefault(); // no scrolling
      this.game.launch();
    } else {
      this.keys.press(event.code);
    }
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.keys.release(event.code);
  };

  private readonly onPointer = (event: PointerEvent): void => {
    if (this.playing) {
      const { left, width } = this.renderer.canvas.getBoundingClientRect();
      this.game.placePaddle((event.clientX - left) / width * WIDTH);
    }
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    if (this.playing && !onButton(event)) {
      this.game.launch();
    }
  };

  private play (): void {
    if (!this.isConnected) {
      return;
    }
    if (this.game.over) {
      this.game = new Game(seeded(Date.now()));
    }
    this.sound.unlock();
    this.setPlaying(true);
    this.lastFrame = performance.now();
    this.unplayed = 0;
    requestAnimationFrame(this.frame);
  }

  private readonly pause = (): void => {
    if (this.playing) {
      this.showDialog('Paused', '', 'Resume');
    }
  };

  private readonly frame = (now: number): void => {
    if (!this.playing) {
      return;
    }
    const elapsed = Math.min(MAX_FRAME, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    this.unplayed += elapsed;
    for (; this.unplayed >= STEP; this.unplayed -= STEP) {
      const events = this.game.step(STEP, this.keys.control);
      // One sound of each kind, however many bricks broke at once
      new Set(events.map(({ type }) => type)).forEach((type) => { this.sound.play(type); });
      events.forEach((event) => { this.react(event); });
    }
    this.debris.step(elapsed);
    if (this.callout !== undefined && (this.callout.age += elapsed / CALLOUT_SECONDS) >= 1) {
      this.callout = undefined;
    }
    this.draw();
    if (this.game.over) {
      this.showResult();
    } else {
      requestAnimationFrame(this.frame);
    }
  };

  private react (event: GameEvent): void {
    if ('powerup' in event) {
      this.callout = { text: POWERUPS[event.powerup].name, x: this.game.paddle, age: 0 };
    }
    if (reducedMotion()) {
      return;
    }
    if ('brick' in event) {
      this.debris.add(event.brick, event.type === 'break' ? 26 : 6);
    } else if (event.type === 'blast') {
      this.debris.addBlast(event.x, event.y);
    }
  }

  private draw (): void {
    const { game } = this;
    this.renderer.draw(game, this.debris, this.callout);
    const label = `Bricks, with a ball and paddle below. Score ${game.score}, level ${game.level}, balls ${game.balls}`;
    if (this.renderer.canvas.ariaLabel !== label) {
      this.renderer.canvas.ariaLabel = label;
    }
  }

  private showResult (): void {
    const { score } = this.game;
    const best = load('best');
    const isBest = score > (typeof best === 'number' ? best : 0);
    if (isBest) {
      save('best', score);
    }
    this.showDialog(`Score ${score}`, isBest ? 'Your best yet!' : `Your best is ${String(best ?? 0)}.`, 'Play Again');
  }

  private setPlaying (playing: boolean): void {
    this.playing = playing;
    this.keys.releaseAll();
    this.page.classList.toggle('playing', playing);
    this.pauseButton.disabled = !playing;
  }

  private showDialog (title: string, text: string, action: string): void {
    this.setPlaying(false);
    this.dialog.ariaLabel = title;
    this.dialog.replaceChildren(
      el('h2', {}, title),
      ...(text === '' ? [] : [el('p', {}, text)]),
      this.button(action, () => { this.dialog.close(); }, 'primary')
    );
    this.dialog.showModal();
  }

  private showSound (): void {
    this.soundButton.textContent = this.sound.muted ? 'Sound: Off' : 'Sound: On';
  }
}

customElements.define('the-game', GameElement);

onHostVolume((volume) => {
  document.querySelectorAll<GameElement>('the-game').forEach((game) => { game.setVolume(volume); });
});
