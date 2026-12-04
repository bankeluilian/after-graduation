// Zero-dependency Web Audio API cozy cream sound synthesizer

export type SfxKind = 'click' | 'coin' | 'success' | 'capsule' | 'alert';

const SOUND_STORAGE_KEY = 'after_graduation_sound_enabled';

let audioCtx: AudioContext | null = null;

export function isSoundEnabled(): boolean {
  try {
    const val = localStorage.getItem(SOUND_STORAGE_KEY);
    return val === null ? true : val === '1';
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = 'sine',
  peakGain = 0.08
): void {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playSfx(kind: SfxKind): void {
  if (!isSoundEnabled()) return;
  const ctx = getCtx();
  if (!ctx) return;

  try {
    if (kind === 'click') {
      playTone(ctx, 520, 0, 0.07, 'triangle', 0.05);
    } else if (kind === 'coin') {
      playTone(ctx, 880, 0, 0.1, 'sine', 0.07);
      playTone(ctx, 1175, 0.07, 0.16, 'sine', 0.08);
    } else if (kind === 'success') {
      playTone(ctx, 523.25, 0, 0.11, 'triangle', 0.07);
      playTone(ctx, 659.25, 0.09, 0.12, 'triangle', 0.07);
      playTone(ctx, 783.99, 0.18, 0.22, 'sine', 0.08);
    } else if (kind === 'capsule') {
      playTone(ctx, 587.33, 0, 0.09, 'sine', 0.06);
      playTone(ctx, 739.99, 0.08, 0.09, 'sine', 0.06);
      playTone(ctx, 987.77, 0.16, 0.1, 'sine', 0.07);
      playTone(ctx, 1318.5, 0.24, 0.24, 'triangle', 0.08);
    } else if (kind === 'alert') {
      playTone(ctx, 440, 0, 0.12, 'triangle', 0.06);
      playTone(ctx, 349.23, 0.1, 0.16, 'triangle', 0.05);
    }
  } catch {
    // ignore audio playback restrictions in headless tests
  }
}
