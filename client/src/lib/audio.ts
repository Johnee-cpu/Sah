/**
 * Synthesized Web Audio sound effects (zero external MP3 assets needed, works offline).
 */
let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx?.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function playTone(
  freq: number,
  endFreq: number,
  durationSec: number,
  volume: number,
  type: OscillatorType = 'triangle',
  delay = 0
) {
  const c = getCtx();
  if (!c) return;
  const now = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== freq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export type SoundKind = 'move' | 'capture' | 'check' | 'castle' | 'promote' | 'end' | 'lowtime' | 'notify' | 'error';

export function playChessSound(kind: SoundKind, enabled = true): void {
  if (!enabled) return;
  switch (kind) {
    case 'move':
      playTone(230, 110, 0.075, 0.14, 'triangle');
      break;
    case 'capture':
      playTone(180, 65, 0.11, 0.22, 'sawtooth');
      playTone(420, 180, 0.05, 0.09, 'triangle', 0.01);
      break;
    case 'castle':
      playTone(220, 120, 0.07, 0.13, 'triangle');
      playTone(260, 130, 0.07, 0.13, 'triangle', 0.09);
      break;
    case 'check':
      playTone(580, 440, 0.13, 0.16, 'sine');
      playTone(760, 620, 0.12, 0.11, 'sine', 0.06);
      break;
    case 'promote':
      playTone(440, 554, 0.09, 0.14, 'triangle');
      playTone(659, 880, 0.18, 0.16, 'sine', 0.08);
      break;
    case 'end':
      playTone(392, 392, 0.16, 0.15, 'triangle');
      playTone(523, 523, 0.28, 0.17, 'triangle', 0.12);
      break;
    case 'lowtime':
      playTone(880, 660, 0.08, 0.09, 'square');
      break;
    case 'notify':
      playTone(523, 659, 0.1, 0.11, 'sine');
      break;
    case 'error':
      playTone(160, 110, 0.12, 0.12, 'sawtooth');
      break;
  }
}
