import { el, reducedMotion } from './dom.ts';
import { Effects } from './effects.ts';
import { Game, WIDTH, type GameEvent, type Input } from './game.ts';
import { Keys } from './input.ts';
import { Loop } from './loop.ts';
import { money } from './money.ts';
import { Renderer } from './renderer.ts';
import { Shell, type Content } from './shell.ts';
import { WARES, type Ware } from './shop.ts';
import { drawWares } from './shopfront.ts';

const HELP = `Catch rubble to buy powerups.
Dodge the orange diamonds.

Move: mouse, touch or ←/→
Launch: click or Space
Shop: tap your money or B`;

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
  private readonly renderer = new Renderer();
  private readonly moneyButton = this.button('', () => { this.pause(); }, 'money');

  constructor () {
    super('Rubble');
    this.renderer.canvas.role = 'img';
    this.page.append(el('div', { className: 'field' }, this.renderer.canvas, this.moneyButton));
    this.draw();
  }

  protected newGame (): void {
    this.game = new Game(Date.now());
  }

  protected setPlaying (playing: boolean): void {
    if (playing) {
      this.loop.start();
    } else {
      this.loop.stop();
    }
    this.keys.releaseAll();
    this.input = {};
    this.moneyButton.disabled = !playing;
  }

  protected titleContent (): Content {
    return [HELP];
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

  protected formatScore (score: number): string {
    return money(score);
  }

  protected listen (signal: AbortSignal): void {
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

  private inside (event: Event): boolean {
    return event.composedPath().includes(this);
  }

  // A mouse moves the paddle from anywhere on the page. A finger has to start on the game.
  private readonly onPointer = (event: PointerEvent): void => {
    if (this.state === 'playing' && (event.pointerType === 'mouse' || this.inside(event))) {
      const { left, width } = this.renderer.canvas.getBoundingClientRect();
      this.input = { ...this.input, paddle: (event.clientX - left) / width * WIDTH };
    }
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    if (this.state === 'playing' && this.inside(event) && !onButton(event)) {
      this.input = { ...this.input, launch: true };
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
      this.finish(earned, `You earned ${money(earned)}`);
    } else if (events.some(({ type }) => type === 'level')) {
      this.interrupt(`Level ${game.level}`, this.pauseContent(), 'Start');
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
    const label = money(shop.money) + (canBuy ? ' · Shop' : '');
    if (this.moneyButton.textContent !== label) {
      this.moneyButton.textContent = label;
      this.moneyButton.ariaLabel = `${money(shop.money)} to spend in the shop`;
      this.moneyButton.classList.toggle('primary', canBuy);
    }
  }
}

customElements.define('rubble-game', GameElement);
