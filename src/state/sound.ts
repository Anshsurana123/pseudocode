// Zero-asset Web Audio API tactile sound synthesizer for PseudoQuest 9618

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delaySec = 0
): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export const sound = {
  click(muted: boolean) {
    if (muted) return;
    playTone(540, 0.045, 'triangle', 0.04);
  },
  step(muted: boolean) {
    if (muted) return;
    playTone(680, 0.035, 'sine', 0.03);
  },
  pass(muted: boolean) {
    if (muted) return;
    playTone(523.25, 0.14, 'triangle', 0.07, 0);
    playTone(659.25, 0.16, 'triangle', 0.07, 0.07);
    playTone(783.99, 0.24, 'triangle', 0.08, 0.14);
  },
  combo(muted: boolean, level: number) {
    if (muted) return;
    const base = 440 + Math.min(level, 5) * 65;
    playTone(base, 0.11, 'sine', 0.07, 0);
    playTone(base * 1.25, 0.16, 'triangle', 0.06, 0.06);
  },
  error(muted: boolean) {
    if (muted) return;
    playTone(210, 0.18, 'sawtooth', 0.045, 0);
    playTone(170, 0.22, 'sawtooth', 0.04, 0.09);
  },
  victory(muted: boolean) {
    if (muted) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      playTone(n, 0.28, 'triangle', 0.08, i * 0.085);
    });
  },
};
