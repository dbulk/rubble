import { el, reducedMotion } from './dom.ts';
import { Effects } from './effects.ts';
import { Game, WIDTH } from './game.ts';
import { Keys } from './input.ts';
import { Loop } from './loop.ts';
import { money } from './money.ts';
import { seeded } from './random.ts';
import { Renderer } from './renderer.ts';
import { Scoreboard } from './scoreboard.ts';
import { MyScores, type Scores } from './scores.ts';
import { WARES, type Ware } from './shop.ts';
import { drawWares } from './shopfront.ts';
import { Sound } from './sound.ts';
import styles from './styles.ts';

const TITLE = 'Rubble';
const HELP = `Catch rubble to buy powerups.
Dodge the orange diamonds.

Move: mouse, touch or ←/→
Launch: click or Space
Shop: tap your money or B`;

const BOARD = 'main'; // the only one
const DIALOG_DELAY = 400; // ms before its buttons work, as a click or key may have been meant for the ball

const onButton = (event: Event): boolean => event.composedPath()[0] instanceof HTMLButtonElement;

class GameElement extends HTMLElement {
  static readonly observedAttributes = ['effects-volume'];
  /** The sounds a page around the game can set the volume of, each with an attribute such as effects-volume */
  readonly channels = ['effects'] as const;

  /** Set by a page that keeps public scores. Without it, there are only the player's own. */
  scores: Scores | undefined = undefined;

  private game = new Game(seeded(Date.now()));
  private started = false; // whether this game has been played at all
  private readonly mine = new MyScores();
  private dialogOpened = 0;
  private readonly loop = new Loop(
    (dt) => { this.step(dt); },
    (elapsed) => { this.effects.step(elapsed); this.draw(); }
  );

  private readonly effects = new Effects(Math.random);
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
    this.showDialog(TITLE, [HELP, this.button('High Scores', () => { this.showScores(); }, 'other')], 'Play');
  }

  disconnectedCallback (): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointerdown', this.onPointer);
    window.removeEventListener('pointermove', this.onPointer);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('blur', this.pause);
    document.removeEventListener('visibilitychange', this.pause);
    this.setPlaying(false);
    this.sound.close();
  }

  /** A page that sets effects-volume, from 0 to 1, takes over from the game's own sound button */
  attributeChangedCallback (_name: string, _old: string | null, value: string | null): void {
    const volume = value === null ? NaN : Number(value);
    this.sound.hostVolume = Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : undefined;
    this.soundButton.hidden = this.sound.hostVolume !== undefined;
  }

  private button (label: string, onClick: () => void, className = ''): HTMLButtonElement {
    const button = el('button', { type: 'button', className }, label);
    button.addEventListener('click', onClick);
    return button;
  }

  /** Keys typed into the page around the game, such as on its controls, are left alone */
  private ownsKey ({ target }: KeyboardEvent): boolean {
    return target === this || target === document.body || target === document.documentElement;
  }

  private inside (event: Event): boolean {
    return event.composedPath().includes(this);
  }

  /** Escape does nothing then, as it would lose the public score. The dialog's own button still skips it. */
  private get askingInitials (): boolean {
    return this.dialog.querySelector('.scores form') !== null;
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (this.dialog.open && event.key === 'Escape' && this.ownsKey(event)) {
      event.preventDefault();
      if (this.dialogReady && !this.askingInitials) {
        this.dialog.close();
      }
      return;
    }
    if (!this.loop.running || event.ctrlKey || event.metaKey || event.altKey || !this.ownsKey(event)) {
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

  // A mouse moves the paddle from anywhere on the page. A finger has to start on the game.
  private readonly onPointer = (event: PointerEvent): void => {
    if (this.loop.running && (event.pointerType === 'mouse' || this.inside(event))) {
      const { left, width } = this.renderer.canvas.getBoundingClientRect();
      this.game.placePaddle((event.clientX - left) / width * WIDTH);
    }
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    if (this.loop.running && this.inside(event) && !onButton(event)) {
      this.game.launch();
    }
  };

  private play (): void {
    if (!this.isConnected) {
      return;
    }
    if (this.game.over) {
      this.game = new Game(seeded(Date.now()));
      this.started = false;
    }
    if (!this.started) {
      this.started = true;
      this.scores?.start();
    }
    // The dialog gives focus back to the button that opened it, where Space would press it instead of launching
    (this.shadowRoot?.activeElement as HTMLElement | null)?.blur();
    this.sound.unlock();
    this.setPlaying(true);
  }

  private readonly pause = (): void => {
    if (this.loop.running) {
      this.showShop('Paused', 'Resume');
    }
  };

  private step (dt: number): void {
    const { game } = this;
    const events = game.step(dt, this.keys.control);
    // One sound of each kind, however many bricks broke at once
    new Set(events.map(({ type }) => type)).forEach((type) => { this.sound.play(type); });
    events.forEach((event) => { this.effects.react(event, game, reducedMotion()); });
    if (game.over) {
      this.showResult();
    } else if (events.some(({ type }) => type === 'level')) {
      this.showShop(`Level ${game.level}`, 'Start');
    }
  }

  private draw (): void {
    const { game } = this;
    this.renderer.draw(game, this.effects);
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
    this.mine.refresh();
    const { best } = this.mine;
    const board = this.scoreboard(this.mine.add(earned, Date.now()));
    this.showDialog(`You earned ${money(earned)}`, [earned > best ? 'Your best yet!' : `Your best is ${money(best)}.`, board.element], 'Play Again');
    if (this.scores !== undefined) {
      void board.connect(this.scores, earned);
    }
  }

  private showScores (): void {
    this.mine.refresh();
    const board = this.scoreboard(-1);
    this.showDialog('High Scores', [board.element], 'Play');
    if (this.scores !== undefined) {
      void board.connect(this.scores);
    }
  }

  private scoreboard (place: number): Scoreboard {
    return new Scoreboard({ mine: this.mine.entries, place, format: money, board: BOARD });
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
    if (playing) {
      this.loop.start();
    } else {
      this.loop.stop();
    }
    this.keys.releaseAll();
    this.page.inert = !playing && this.dialog.open;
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
    // Not modal, which would shut off the whole page around the game as well
    this.dialog.show();
    this.page.inert = true;
    this.dialogOpened = performance.now();
    close.focus(); // not the first thing in the shop
  }

  private showSound (): void {
    this.soundButton.textContent = this.sound.muted ? 'Sound: Off' : 'Sound: On';
  }
}

customElements.define('rubble-game', GameElement);
