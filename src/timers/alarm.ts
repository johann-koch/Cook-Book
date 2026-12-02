import { getSettings, type ToneId } from '../settings/settings';

let ctx: AudioContext | undefined;

/** Call from a tap: browsers (iOS in particular) only allow audio after a user gesture. */
export function unlockAudio(): void {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    // no audio support
  }
}

/** One note: [start offset s, frequency Hz, length s]. */
type Note = [number, number, number];
interface Tone {
  wave: OscillatorType;
  notes: Note[];
  /** Fade out over the note (bell-like) instead of a hard stop. */
  decay: boolean;
  volume: number;
}

const C6 = 1047, E6 = 1319, G6 = 1568, C7 = 2093;

/** Synthesized, so they work offline without audio files. Each lasts about one second. */
const TONES: Record<ToneId, Tone> = {
  beep: { wave: 'sine', decay: false, volume: 0.25, notes: [[0, 880, 0.2], [0.35, 880, 0.2], [0.7, 880, 0.2]] },
  chime: { wave: 'sine', decay: true, volume: 0.3, notes: [[0, C6, 0.5], [0.18, E6, 0.5], [0.36, G6, 0.5], [0.54, C7, 0.7]] },
  bell: { wave: 'sine', decay: true, volume: 0.35, notes: [[0, 660, 1.4], [0, 1650, 0.8], [0.7, 660, 1.4], [0.7, 1650, 0.8]] },
  marimba: { wave: 'triangle', decay: true, volume: 0.4, notes: [[0, 784, 0.25], [0.15, 988, 0.25], [0.3, 1175, 0.25], [0.6, 988, 0.25], [0.75, 1175, 0.35]] },
  alarm: { wave: 'square', decay: false, volume: 0.12, notes: [0, 0.12, 0.24, 0.36, 0.6, 0.72, 0.84, 0.96].map((t, i): Note => [t, i % 2 ? 1200 : 950, 0.1]) },
};

function play(tone: Tone): void {
  ctx ??= new AudioContext();
  const start = ctx.currentTime + 0.02;
  for (const [offset, freq, length] of tone.notes) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = tone.wave;
    osc.frequency.value = freq;
    const at = start + offset;
    gain.gain.setValueAtTime(tone.volume, at);
    if (tone.decay) gain.gain.exponentialRampToValueAtTime(0.001, at + length);
    else gain.gain.setValueAtTime(0, at + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + length + 0.05);
  }
}

/** The alarm of a finished timer: the chosen tone plus vibration where available. */
export function ring(tone: ToneId = getSettings().tone): void {
  navigator.vibrate?.([300, 150, 300, 150, 300]);
  try {
    play(TONES[tone]);
  } catch {
    // vibration (if any) has to do
  }
}

/** Preview in the settings, without vibration. */
export function previewTone(tone: ToneId): void {
  try {
    unlockAudio();
    play(TONES[tone]);
  } catch {
    // no audio support
  }
}
