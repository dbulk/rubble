import type { GameEvent } from './game.ts';
import { load, save } from './storage.ts';

const VOLUME = 0.08;

type Sounds = GameEvent['type'] | 'buy';

// Those with an end pitch slide to it
const tones: Record<Exclude<Sounds, keyof typeof crunches>, { pitch: number, end?: number, seconds: number }> = {
  wall: { pitch: 226, seconds: 0.03 },
  paddle: { pitch: 330, seconds: 0.06 },
  lost: { pitch: 110, seconds: 0.4 },
  cleared: { pitch: 660, seconds: 0.35 },
  level: { pitch: 330, end: 660, seconds: 0.15 },
  catch: { pitch: 1180, seconds: 0.025 },
  buy: { pitch: 660, end: 1320, seconds: 0.12 },
  stick: { pitch: 180, seconds: 0.08 },
  net: { pitch: 160, end: 420, seconds: 0.2 },
  good: { pitch: 440, end: 990, seconds: 0.18 },
  bad: { pitch: 300, end: 120, seconds: 0.25 }
};

// Stone is a burst of noise that dies away, with everything above the pitch taken off
const crunches = {
  crack: { pitch: 2400, seconds: 0.08 },
  break: { pitch: 1100, seconds: 0.22 },
  blast: { pitch: 420, seconds: 0.7 }
};
const CRUNCH_VOLUME = 0.5;

export class Sound {
  muted = load('muted') === true;
  /** Set from outside the game, from 0 to 1. Once set, it replaces the game's own on/off setting. */
  hostVolume: number | undefined;
  private context: AudioContext | undefined;

  /** Browsers only allow sound after a click or key press, so call this from one */
  unlock (): void {
    this.context ??= new AudioContext();
    this.context.resume().catch(() => { }); // closed while the browser was still holding sound back
  }

  /** Lets go of the browser's audio when the game leaves the page. The next unlock() starts it again. */
  close (): void {
    void this.context?.close();
    this.context = undefined;
  }

  toggle (): void {
    this.muted = !this.muted;
    save('muted', this.muted);
  }

  play (type: Sounds): void {
    const volume = this.hostVolume ?? (this.muted ? 0 : 1);
    if (volume === 0 || this.context === undefined) {
      return;
    }
    if (type === 'crack' || type === 'break' || type === 'blast') {
      this.crunch(this.context, crunches[type], volume);
      return;
    }
    const { pitch, end = pitch, seconds } = tones[type];
    const oscillator = new OscillatorNode(this.context, { type: 'square', frequency: pitch });
    const gain = new GainNode(this.context, { gain: VOLUME * volume });
    oscillator.connect(gain).connect(this.context.destination);
    oscillator.frequency.linearRampToValueAtTime(end, this.context.currentTime + seconds);
    oscillator.start();
    oscillator.stop(this.context.currentTime + seconds);
  }

  private crunch (context: AudioContext, { pitch, seconds }: { pitch: number, seconds: number }, volume: number): void {
    const { sampleRate } = context;
    const buffer = new AudioBuffer({ length: Math.ceil(seconds * sampleRate), sampleRate });
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** 2;
    }
    const noise = new AudioBufferSourceNode(context, { buffer });
    const filter = new BiquadFilterNode(context, { type: 'lowpass', frequency: pitch });
    const gain = new GainNode(context, { gain: CRUNCH_VOLUME * volume });
    noise.connect(filter).connect(gain).connect(context.destination);
    noise.start();
  }
}
