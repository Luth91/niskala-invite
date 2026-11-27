let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.18
) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playSuccessBeep(isVip = false) {
  if (isVip) {
    // VIP Harmonic Fanfare
    playTone(523.25, 0, 0.14, 'triangle', 0.22); // C5
    playTone(659.25, 0.1, 0.14, 'triangle', 0.22); // E5
    playTone(783.99, 0.2, 0.18, 'triangle', 0.24); // G5
    playTone(1046.5, 0.32, 0.35, 'sine', 0.25); // C6
  } else {
    // Clean double chime
    playTone(784, 0, 0.12, 'sine', 0.2);
    playTone(1046.5, 0.11, 0.22, 'sine', 0.22);
  }
}

export function playDuplicateWarningBeep() {
  playTone(440, 0, 0.16, 'triangle', 0.2);
  playTone(440, 0.2, 0.22, 'triangle', 0.2);
}

export function playErrorBeep() {
  playTone(240, 0, 0.22, 'sawtooth', 0.12);
  playTone(190, 0.18, 0.28, 'sawtooth', 0.12);
}

/**
 * Gentle ambient chime loop fallback when event has no external MP3 URL.
 */
export class AmbientMusicPlayer {
  private timer: number | null = null;
  private isPlaying = false;
  private step = 0;
  private readonly notes = [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 392.0];

  start() {
    if (this.isPlaying) return;
    this.isPlaying = true;
    const tick = () => {
      if (!this.isPlaying) return;
      const note = this.notes[this.step % this.notes.length];
      playTone(note, 0, 1.3, 'sine', 0.055);
      this.step += 1;
      this.timer = window.setTimeout(tick, 950);
    };
    tick();
  }

  stop() {
    this.isPlaying = false;
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}
