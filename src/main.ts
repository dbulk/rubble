import { el, reducedMotion } from './dom.ts';
import { COUNT, Game } from './game.ts';
import { onHostVolume } from './host.ts';
import { seeded } from './random.ts';
import { Sound } from './sound.ts';
import { load, save } from './storage.ts';
import styles from './styles.ts';

const TITLE = 'Game Template';

const formatTime = (seconds: number): string => `${seconds.toFixed(1)} s`;

class GameElement extends HTMLElement {
  private game = new Game(seeded(Date.now()));
  private playing = false;
  private lastFrame = 0;

  private readonly sound = new Sound();
  private readonly soundButton = this.button('', () => { this.sound.toggle(); this.showSound(); });
  private readonly pauseButton = this.button('Pause', () => { this.pause(); });
  private readonly time = el('p', { className: 'time' });
  private readonly board = el('div', { className: 'board' });
  private readonly dialog = el('dialog');

  constructor () {
    super();
    this.attachShadow({ mode: 'open' }).append(
      el('style', {}, styles),
      el('div', { className: 'page' },
        el('header', {}, el('h1', {}, TITLE), this.soundButton, this.pauseButton),
        this.time,
        this.board
      ),
      this.dialog
    );
    // Play goes on however the dialog was closed, by its button or the Escape key
    this.dialog.addEventListener('close', () => { this.play(); });
    this.showSound();
  }

  connectedCallback (): void {
    document.addEventListener('visibilitychange', this.pause);
    this.newGame();
    this.showDialog(TITLE, `Tap 1 to ${COUNT} in order, as fast as you can.`, 'Play');
  }

  disconnectedCallback (): void {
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

  private newGame (): void {
    this.game = new Game(seeded(Date.now()));
    this.board.replaceChildren(...this.game.numbers.map((number) => {
      const button = this.button(String(number), () => { this.tap(number, button); });
      return button;
    }));
    this.showTime();
  }

  private play (): void {
    if (!this.isConnected) {
      return;
    }
    if (this.game.won) {
      this.newGame();
    }
    this.setPlaying(true);
    this.lastFrame = performance.now();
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
    this.game.step(Math.max(0, now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.showTime();
    requestAnimationFrame(this.frame);
  };

  private tap (number: number, button: HTMLButtonElement): void {
    this.sound.unlock();
    const event = this.game.tap(number);
    if (event === null) {
      return;
    }
    this.sound.play(event);
    if (event === 'wrong') {
      if (!reducedMotion()) {
        button.animate({ translate: ['0', '-6px', '6px', '0'] }, 150);
      }
      return;
    }
    button.ariaDisabled = 'true';
    if (event === 'won') {
      this.showResult();
    }
  }

  private showResult (): void {
    const { time } = this.game;
    const best = load('best');
    const isBest = typeof best !== 'number' || time < best;
    if (isBest) {
      save('best', time);
    }
    this.showDialog(formatTime(time), isBest ? 'Your best time!' : `Your best is ${formatTime(best)}.`, 'Play Again');
  }

  private setPlaying (playing: boolean): void {
    this.playing = playing;
    this.board.classList.toggle('covered', !playing); // no planning ahead while the clock is stopped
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

  private showTime (): void {
    this.time.textContent = formatTime(this.game.time);
  }

  private showSound (): void {
    this.soundButton.textContent = this.sound.muted ? 'Sound: Off' : 'Sound: On';
  }
}

customElements.define('the-game', GameElement);

onHostVolume((volume) => {
  document.querySelectorAll<GameElement>('the-game').forEach((game) => { game.setVolume(volume); });
});
