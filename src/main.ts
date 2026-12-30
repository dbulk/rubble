import { el, link, reducedMotion } from '@dbulk/game-shell';
import { Shell, type Content } from '@dbulk/game-shell/shell';
import { makeDemo } from './backdrop.ts';
import { Effects } from './effects.ts';
import { Game, WIDTH, type GameEvent, type Input } from './game.ts';
import { Keys } from './input.ts';
import { LOGO } from './logo.ts';
import { Loop } from './loop.ts';
import { money } from './money.ts';
import { Mouse } from './mouse.ts';
import { Renderer } from './renderer.ts';
import { WARES, type Ware } from './shop.ts';
import { drawWares } from './shopfront.ts';
import { Sound } from './sound.ts';
import styles from './styles.ts';

const HELP = `Catch rubble to buy powerups.
Dodge the orange diamonds.

Move: mouse, touch or ←/→
Launch: click or Space
Shop: tap your money or B`;

const REPO = 'https://github.com/dbulk/rubble';

const credits = (): Content => [
  el('p', {}, 'Made by ', link('Dave Bulkin', 'https://dave.bulkin.net'),
    '\nCode on ', link('GitHub', REPO), ', under the ', link('MIT license', `${REPO}/blob/main/LICENSE`),
    '\nMountains from ', link('terrain data', 'https://registry.opendata.aws/terrain-tiles/'), ' by Land Information New Zealand, ', link('CC BY 3.0 NZ', 'https://creativecommons.org/licenses/by/3.0/nz/'),
    '\nLogo lettering from ', link('Bowlby One', 'https://fonts.google.com/specimen/Bowlby+One'), ' by Vernon Adams')
];

const onButton = (event: Event): boolean => event.composedPath()[0] instanceof HTMLButtonElement;

class GameElement extends Shell {
  private game = new Game(Date.now());
  private input: Input = {}; // since the last step, besides the keys held
  private readonly loop = new Loop(
    (dt) => { this.step(dt, this.takeInput()); },
    (elapsed) => { this.effects.step(elapsed); this.draw(); }
  );

  private readonly effects = new Effects(Math.random);
  private readonly keys = new Keys();
  private readonly heldLabel = el('p', { className: 'held' });
  private readonly mouse = new Mouse(this, (held) => {
    this.page.classList.toggle('holding', held);
    if (held) { // in full screen, Escape would leave that as well
      const key = document.fullscreenElement === null ? 'Esc' : 'P';
      this.heldLabel.replaceChildren('Press ', el('kbd', {}, key), ' to release the mouse');
    }
    if (!held) {
      this.pause();
    }
  });

  private readonly renderer = new Renderer();
  protected readonly sound = new Sound(this.volume);
  protected readonly logo = LOGO;
  protected readonly backdrop = makeDemo();
  private readonly moneyButton = this.button('', () => { this.pause(); }, 'money');

  constructor () {
    super({
      name: 'Rubble',
      prefix: 'rubble:',
      styles,
      countIn: true,
      best: 'upright',
      scores: { board: 'main', format: money, oldKey: 'earned' } // earned is from before v0.3.0
    });
    this.renderer.canvas.role = 'img';
    this.page.querySelector('header')?.append(
      this.heldLabel
    );
    this.page.append(el('div', { className: 'field' }, this.renderer.canvas, this.moneyButton));
    this.draw();
  }

  protected newGame (): void {
    this.game = new Game(Date.now());
  }

  protected setPlaying (playing: boolean): void {
    this.holdStill(playing);
    if (playing) {
      this.loop.start();
      this.mouse.hold();
    } else {
      this.loop.stop();
      this.mouse.release();
      this.keys.releaseAll(); // not when play starts, as they may be held from the count
    }
    this.input = {};
    this.moneyButton.disabled = !playing;
  }

  protected startCount (): void {
    this.holdStill(true); // a finger put down now may still be there when play starts
    this.mouse.hold(); // the browser wants a click for it, so it can't wait for the count
    this.moneyButton.disabled = false;
    this.draw(); // with anything just bought
  }

  protected helpContent (): Content {
    return [HELP];
  }

  protected creditsContent (): Content {
    return credits();
  }

  /** The shop is open whenever play stops */
  protected pauseContent (): Content {
    const stall = el('div', { className: 'shop' });
    const buy = (ware: Ware): void => {
      if (this.dialogReady && this.step(0, { buy: ware }).length > 0) {
        this.showMoney();
        fill();
        stall.querySelector<HTMLElement>(`[data-ware=${ware}]`)?.focus();
      }
    };
    const fill = (): void => { stall.replaceChildren(...drawWares(this.game, this.renderer.signs, buy)); };
    fill();
    return [stall];
  }

  protected listen (signal: AbortSignal): void {
    this.mouse.listen(signal);
    window.addEventListener('keyup', ({ code }) => { this.keys.release(code); }, { signal });
    window.addEventListener('pointerdown', this.onPointer, { signal });
    window.addEventListener('pointermove', this.onPointer, { signal });
    window.addEventListener('pointerup', this.onPointerUp, { signal });
    window.addEventListener('blur', this.pause, { signal });
  }

  protected keyDown (event: KeyboardEvent): void {
    if (['p', 'P', 'b', 'B'].includes(event.key)) {
      event.preventDefault();
      this.pause();
    } else if (event.code === 'Space' && !onButton(event)) {
      event.preventDefault(); // no scrolling
      this.input = { ...this.input, launch: true };
    } else {
      this.keys.press(event.code);
    }
  }

  /** Stops fingers scrolling, from anywhere on the game, as they can steer from anywhere on it */
  private holdStill (still: boolean): void {
    this.style.touchAction = still ? 'none' : '';
  }

  private inside (event: Event): boolean {
    return event.composedPath().includes(this);
  }

  // A held mouse moves the paddle by how far it goes, and a free one from anywhere on the page. A finger has to start on the game.
  private readonly onPointer = (event: PointerEvent): void => {
    if (this.state !== 'playing') {
      return;
    }
    const { left, width } = this.renderer.canvas.getBoundingClientRect();
    if (this.mouse.held) {
      const from = this.input.paddle ?? this.game.paddle; // it may have moved already since the last step
      this.input = { ...this.input, paddle: from + event.movementX / width * WIDTH };
    } else if (event.pointerType === 'mouse' || this.inside(event)) {
      this.input = { ...this.input, paddle: (event.clientX - left) / width * WIDTH };
    }
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    if (this.state === 'playing' && this.inside(event) && !onButton(event)) {
      this.input = { ...this.input, launch: true };
      this.mouse.hold();
    }
  };

  private takeInput (): Input {
    const { input } = this;
    this.input = {};
    return { control: this.keys.control, ...input };
  }

  private step (dt: number, input: Input): GameEvent[] {
    const { game } = this;
    const events = game.step(dt, input);
    // One sound of each kind, however many bricks broke at once
    new Set(events.map(({ type }) => type)).forEach((type) => { this.sound.play(type); });
    events.forEach((event) => { this.effects.react(event, game, reducedMotion()); });
    if (game.over) {
      const { earned } = game.shop;
      this.finish(`You earned ${money(earned)}`, { score: earned });
    } else if (events.some(({ type }) => type === 'level')) {
      this.interrupt(`Level ${game.level}`, this.pauseContent(), 'Start', { countIn: false }); // the ball waits to be launched
    }
    return events;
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
    const label = money(shop.money) + (canBuy ? (this.mouse.held ? ' · B to shop' : ' · Shop') : '');
    if (this.moneyButton.textContent !== label) {
      this.moneyButton.textContent = label;
      this.moneyButton.ariaLabel = `${money(shop.money)} to spend in the shop`;
      this.moneyButton.classList.toggle('primary', canBuy);
    }
  }
}

customElements.define('rubble-game', GameElement);
