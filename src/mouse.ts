const RETRY = 1500; // ms. Browsers refuse for about a second after Escape lets go.

/**
 * Holds on to the mouse during play, so it can't slip off the game. The browser lets go when the player presses Escape.
 * It can be refused, as in some frames, so a game should still work with the mouse free.
 */
export class Mouse {
  private readonly element: HTMLElement;
  private readonly onChange: (held: boolean) => void;
  private wanted = false;
  private retry: ReturnType<typeof setTimeout> | undefined;
  private pointerType = matchMedia('(pointer: fine)').matches ? 'mouse' : 'touch'; // the last one pressed

  /** onChange is also called when the player or the browser lets go, which should pause the game */
  constructor (element: HTMLElement, onChange: (held: boolean) => void) {
    this.element = element;
    this.onChange = onChange;
  }

  listen (signal: AbortSignal): void {
    window.addEventListener('pointerdown', ({ pointerType }) => { this.pointerType = pointerType; }, { signal, capture: true });
    document.addEventListener('pointerlockchange', this.onLockChange, { signal });
    // Or two fingers sideways on a trackpad can go back a page. It has to say it isn't passive, or it can't prevent anything.
    window.addEventListener('wheel', (event) => {
      if (this.held) {
        event.preventDefault();
      }
    }, { signal, passive: false });
  }

  get held (): boolean {
    return (this.element.getRootNode() as Document | ShadowRoot).pointerLockElement === this.element;
  }

  /** Call it from a click or key press, or the browser refuses. Does nothing for someone playing by touch. */
  hold (): void {
    if (this.pointerType === 'mouse' && !this.held) {
      this.wanted = true;
      this.request();
      clearTimeout(this.retry);
      this.retry = setTimeout(() => {
        if (this.wanted && !this.held) {
          this.request();
        }
      }, RETRY);
    }
  }

  release (): void {
    this.wanted = false;
    clearTimeout(this.retry);
    if (this.held) {
      document.exitPointerLock();
    }
    this.onChange(false); // now, as a game taken off the page wouldn't hear of it
  }

  private request (): void {
    try {
      Promise.resolve(this.element.requestPointerLock()).catch(() => { }); // refused
    } catch { /* there's no such thing here */ }
  }

  private readonly onLockChange = (): void => {
    if (this.held && !this.wanted) {
      document.exitPointerLock(); // play stopped before the browser agreed
    } else {
      this.onChange(this.held);
    }
  };
}
