/**
 * Minimal Web Audio API sound effects (OFF by default, never autoplays).
 * Zero external audio files, zero licensing overhead.
 * Includes only: ticket confirmed tick, scanner success, scanner error.
 */

const SOUND_ENABLED_KEY = "estin_ui_sounds_enabled";
type SoundListener = (enabled: boolean) => void;

class SoundManager {
  private enabled: boolean;
  private ctx: AudioContext | null = null;
  private listeners = new Set<SoundListener>();

  constructor() {
    this.enabled = this.readInitialEnabled();
  }

  private readInitialEnabled(): boolean {
    try {
      return localStorage.getItem(SOUND_ENABLED_KEY) === "true";
    } catch {
      return false;
    }
  }

  private getContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  subscribe(listener: SoundListener): () => void {
    this.listeners.add(listener);
    listener(this.enabled);
    return () => {
      this.listeners.delete(listener);
    };
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  toggle(): boolean {
    this.enabled = !this.enabled;
    try {
      localStorage.setItem(SOUND_ENABLED_KEY, String(this.enabled));
    } catch {
      // ignore
    }
    if (this.enabled) {
      this.getContext();
    }
    this.listeners.forEach((fn) => fn(this.enabled));
    return this.enabled;
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    gainPeak = 0.08,
    delay = 0,
  ) {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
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

  playTicketConfirmed(): void {
    this.playTone(587.33, 0.12, "sine", 0.08, 0);
    this.playTone(880.0, 0.18, "sine", 0.08, 0.09);
  }

  playScanOk(): void {
    this.playTone(783.99, 0.11, "sine", 0.1, 0);
    this.playTone(1174.66, 0.16, "sine", 0.1, 0.08);
  }

  playScanErr(): void {
    this.playTone(220, 0.14, "triangle", 0.1, 0);
    this.playTone(165, 0.2, "triangle", 0.1, 0.1);
  }
}

export const soundManager = new SoundManager();
