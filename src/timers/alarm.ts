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

/** Three short beeps plus vibration where available. */
export function ring(): void {
  navigator.vibrate?.([300, 150, 300, 150, 300]);
  try {
    ctx ??= new AudioContext();
    const start = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.25, start + i * 0.35);
      gain.gain.setValueAtTime(0, start + i * 0.35 + 0.2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start + i * 0.35);
      osc.stop(start + i * 0.35 + 0.2);
    }
  } catch {
    // vibration (if any) has to do
  }
}
