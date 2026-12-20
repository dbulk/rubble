import { Debris } from './debris.ts';
import { el, reducedMotion } from './dom.ts';
import { Game, WIDTH, type GameEvent } from './game.ts';
import { onHostVolume } from './host.ts';
import { Keys } from './input.ts';
import { money } from './money.ts';
import { POWERUPS } from './powerups.ts';
import { seeded } from './random.ts';
import { Renderer, type Callout } from './renderer.ts';
import { WARES, type Ware } from './shop.ts';
import { drawWares } from './shopfront.ts';
import { Sound } from './sound.ts';
import { load, save } from './storage.ts';
import styles from './styles.ts';

const TITLE = 'Rubble';
const HELP = `Knock down every brick and catch the rubble.
Spend it on powerups, hidden in the bricks.
Catch the round signs, dodge the diamonds.
Move: mouse, touch, A/D or ←/→
Launch: click, let go or Space
Shop: tap your money, or B
Pause: P`;

const CALLOUT_SECONDS = 1.1;
const SAME_CATCH = 0.4; // how far a callout can be gone and still have more added to it
const DIALOG_DELAY = 400; // ms before its buttons work, as a click or key may have been meant for the ball
const STEP = 1 / 240;
const MAX_FRAME = 0.1; // after a hiccup, carry on from where play was instead of catching up

const onButton = (event: Event): boolean => event.composedPath()[0] instanceof HTMLButtonElement;

class GameElement extends HTMLElement {
  private game = new Game(seeded(Date.now()));
  private playing = false;
  private lastFrame = 0;
  private unplayed = 0; // seconds of real time not yet stepped through

  private callout: Callout | undefined;
  private gain: Callout & { value: number } | undefined;
  private dialogOpened = 0;
  private readonly debris = new Debris(Math.random);
  private readonly keys = new Keys();
  private readonly renderer = new Renderer();
  private readonly sound = new Sound();
  private readonly soundButton = this.button('', () => { this.sound.toggle(); this.showSound(); });
  private readonly pauseButton = this.button('Pause', () => { this.pause(); });
  private readonly moneyButton = this.button('', () => { this.pause(); }, 'money');
  private readonly page = el('div', { className: 'page' },
    el('header', {}, el('h1', {}, TITLE), this.soundButton, this.pauseButton),
    el('div', { className: 'field' }, this.renderer.canvas, this.moneyButton)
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
    this.showDialog(TITLE, [HELP], 'Play');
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
    if (event.key === 'p' || event.key === 'P' || event.key === 'b' || event.key === 'B' || event.key === 'Escape') {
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
    // The dialog gives focus back to the button that opened it, where Space would press it instead of launching
    (this.shadowRoot?.activeElement as HTMLElement | null)?.blur();
    this.sound.unlock();
    this.setPlaying(true);
    this.lastFrame = performance.now();
    this.unplayed = 0;
    requestAnimationFrame(this.frame);
  }

  private readonly pause = (): void => {
    if (this.playing) {
      this.showShop('Paused', 'Resume');
    }
  };

  private readonly frame = (now: number): void => {
    if (!this.playing) {
      return;
    }
    const elapsed = Math.min(MAX_FRAME, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    this.unplayed += elapsed;
    let isNewLevel = false;
    for (; this.unplayed >= STEP && !isNewLevel; this.unplayed -= STEP) {
      const events = this.game.step(STEP, this.keys.control);
      // One sound of each kind, however many bricks broke at once
      new Set(events.map(({ type }) => type)).forEach((type) => { this.sound.play(type); });
      events.forEach((event) => { this.react(event); });
      isNewLevel = events.some(({ type }) => type === 'level');
    }
    this.debris.step(elapsed);
    for (const callout of [this.callout, this.gain]) {
      if (callout !== undefined) {
        callout.age = Math.min(1, callout.age + elapsed / CALLOUT_SECONDS);
      }
    }
    this.draw();
    if (this.game.over) {
      this.showResult();
    } else if (isNewLevel) {
      this.showShop(`Level ${this.game.level}`, 'Start');
    } else {
      requestAnimationFrame(this.frame);
    }
  };

  private react (event: GameEvent): void {
    if ('powerup' in event) {
      this.callout = { text: POWERUPS[event.powerup].name, x: this.game.paddle, age: 0 };
    } else if (event.type === 'catch') {
      const value = event.value + (this.gain !== undefined && this.gain.age < SAME_CATCH ? this.gain.value : 0);
      this.gain = { text: `+${money(value)}`, value, x: this.game.paddle, age: 0 };
    }
    if (reducedMotion()) {
      return;
    }
    if ('brick' in event) {
      this.debris.add(event.brick, event.type === 'break' ? 21 : 6);
    } else if (event.type === 'blast') {
      this.debris.addBlast(event.x, event.y);
    }
  }

  private draw (): void {
    const { game } = this;
    this.renderer.draw(game, this.debris, this.callout, this.gain);
    this.showMoney();
    const label = `Bricks, with a ball and paddle below. Level ${game.level}, balls ${game.balls}`;
    if (this.renderer.canvas.ariaLabel !== label) {
      this.renderer.canvas.ariaLabel = label;
    }
  }

  private showMoney (): void {
    const { shop, level } = this.game;
    const canBuy = WARES.some((ware) => shop.canBuy(ware, level));
    const label = money(shop.money) + (canBuy ? ' · Shop' : '');
    if (this.moneyButton.textContent !== label) {
      this.moneyButton.textContent = label;
      this.moneyButton.ariaLabel = `${money(shop.money)} to spend in the shop`;
      this.moneyButton.classList.toggle('primary', canBuy);
    }
  }

  private showResult (): void {
    const { earned } = this.game.shop;
    const saved = load('earned');
    const best = typeof saved === 'number' ? saved : 0;
    if (earned > best) {
      save('earned', earned);
    }
    this.showDialog(`You earned ${money(earned)}`, [earned > best ? 'Your best yet!' : `Your best is ${money(best)}.`], 'Play Again');
  }

  private showShop (title: string, action: string): void {
    const stall = el('div', { className: 'shop' });
    const buy = (ware: Ware): void => {
      if (this.dialogReady && this.game.buy(ware)) {
        this.sound.play('buy');
        this.showMoney();
        fill();
        stall.querySelector<HTMLElement>(`[data-ware=${ware}]`)?.focus();
      }
    };
    const fill = (): void => { stall.replaceChildren(...drawWares(this.game, this.renderer.signs, buy)); };
    fill();
    this.showDialog(title, [stall], action);
  }

  private setPlaying (playing: boolean): void {
    this.playing = playing;
    this.keys.releaseAll();
    this.page.classList.toggle('playing', playing);
    this.pauseButton.disabled = !playing;
    this.moneyButton.disabled = !playing;
  }

  private get dialogReady (): boolean {
    return performance.now() - this.dialogOpened > DIALOG_DELAY;
  }

  private showDialog (title: string, content: Array<string | HTMLElement>, action: string): void {
    this.setPlaying(false);
    const close = this.button(action, () => {
      if (this.dialogReady) {
        this.dialog.close();
      }
    }, 'primary');
    this.dialog.ariaLabel = title;
    this.dialog.replaceChildren(
      el('h2', {}, title),
      ...content.map((part) => typeof part === 'string' ? el('p', {}, part) : part),
      close
    );
    this.dialog.showModal();
    this.dialogOpened = performance.now();
    close.focus(); // not the first thing in the shop
  }

  private showSound (): void {
    this.soundButton.textContent = this.sound.muted ? 'Sound: Off' : 'Sound: On';
  }
}

customElements.define('the-game', GameElement);

onHostVolume((volume) => {
  document.querySelectorAll<GameElement>('the-game').forEach((game) => { game.setVolume(volume); });
});
