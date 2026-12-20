// By position on the keyboard, so that A and D work on any layout
const LEFT_KEYS = ['ArrowLeft', 'KeyA'];
const RIGHT_KEYS = ['ArrowRight', 'KeyD'];

export class Keys {
  private readonly held = new Set<string>();

  press (code: string): void { this.held.add(code); }
  release (code: string): void { this.held.delete(code); }
  releaseAll (): void { this.held.clear(); }

  /** From -1 (left) to 1 (right) */
  get control (): number {
    const isHeld = (code: string): boolean => this.held.has(code);
    return Number(RIGHT_KEYS.some(isHeld)) - Number(LEFT_KEYS.some(isHeld));
  }
}
