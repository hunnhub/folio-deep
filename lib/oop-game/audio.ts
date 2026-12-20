/** Original, synthesized toy-instrument sounds. No downloads, audio files or audio dependencies. */
export type SoundCue =
  | "tap" | "create" | "move" | "collect" | "deliver" | "charge"
  | "alias" | "error" | "win" | "start" | "pause";

type Voice = {
  oscillator: OscillatorNode;
  envelope: GainNode;
  end: number;
  ambient: boolean;
};

type Tone = {
  frequency: number;
  offset?: number;
  duration?: number;
  volume?: number;
  type?: OscillatorType;
  /** A little pitch slide gives the couriers their soft, mechanical voice. */
  slideTo?: number;
  ambient?: boolean;
};

const MAX_VOICES = 12;
const FLOOR = 0.0001;
const MASTER_VOLUME = 0.3;
const COOLDOWN: Record<SoundCue, number> = {
  tap: 0.075, move: 0.085, create: 0.2, collect: 0.2, deliver: 0.3,
  charge: 0.3, alias: 0.25, error: 0.35, win: 2.4, start: 0.25, pause: 0.15,
};

/**
 * Construct in an effect; call unlock() directly from a click or key gesture.
 * All other methods are safe before unlock, after dispose, or without Web Audio.
 * Hidden tabs suspend automatically. Returning to a tab needs a fresh unlock gesture.
 */
export class GroveAudio {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private enabled = true;
  private disposed = false;
  private unlocked = false;
  private unlocking: Promise<boolean> | null = null;
  private generation = 0;
  private voices = new Set<Voice>();
  private lastPlayed = new Map<SoundCue, number>();
  private winUntil = 0;
  private ambienceEnabled = false;
  private ambienceTimer: ReturnType<typeof setTimeout> | null = null;
  private ambienceStep = 0;
  private nextAmbienceAt = 0;

  private onVisibilityChange = () => {
    if (typeof document !== "undefined" && document.hidden) this.suspend();
  };

  constructor() {
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", this.onVisibilityChange);
  }

  /** Creates/resumes audio only here, in response to the user's gesture. */
  unlock(): Promise<boolean> {
    if (this.disposed || !this.enabled || typeof window === "undefined" || (typeof document !== "undefined" && document.hidden)) return Promise.resolve(false);
    if (this.unlocking) return this.unlocking;
    let newlyCreated: AudioContext | null = null;
    try {
      if (!this.context || this.context.state === "closed") {
        const SafariWindow = window as typeof window & { webkitAudioContext?: typeof AudioContext };
        const AudioContextClass = window.AudioContext ?? SafariWindow.webkitAudioContext;
        if (!AudioContextClass) return Promise.resolve(false);
        const context = new AudioContextClass({ latencyHint: "interactive" });
        newlyCreated = context;
        const master = context.createGain();
        const compressor = context.createDynamicsCompressor();
        // Even all twelve voices at their allowed peak remain below unity.
        master.gain.value = MASTER_VOLUME;
        compressor.threshold.value = -20;
        compressor.knee.value = 18;
        compressor.ratio.value = 5;
        compressor.attack.value = 0.006;
        compressor.release.value = 0.16;
        master.connect(compressor);
        compressor.connect(context.destination);
        this.context = context;
        this.master = master;
        this.compressor = compressor;
      }
      const context = this.context;
      const generation = this.generation;
      // Invoke resume synchronously, before leaving the user-gesture call stack.
      const resume = context.state === "running" ? Promise.resolve() : context.resume();
      const pending = resume.then(() => {
        if (generation !== this.generation || this.disposed || !this.enabled || this.context !== context || context.state !== "running" || (typeof document !== "undefined" && document.hidden)) return false;
        this.unlocked = true;
        this.startAmbience();
        return true;
      }).catch(() => false).finally(() => { if (this.unlocking === pending) this.unlocking = null; });
      this.unlocking = pending;
      return pending;
    } catch {
      if (newlyCreated) {
        this.master?.disconnect();
        this.compressor?.disconnect();
        this.context = null;
        this.master = null;
        this.compressor = null;
        void newlyCreated.close().catch(() => { /* Failed context construction must not leak a device. */ });
      }
      return Promise.resolve(false);
    }
  }

  setEnabled(enabled: boolean): void {
    if (this.disposed) return;
    this.enabled = enabled;
    if (!enabled) this.suspend();
    // Enabling never resumes audio by itself; the caller supplies a gesture with unlock().
  }

  play(cue: SoundCue): void {
    const context = this.context;
    if (!this.enabled || !this.unlocked || this.disposed || !context || context.state !== "running") return;
    const now = context.currentTime;
    const previous = this.lastPlayed.get(cue);
    if (previous !== undefined && now - previous < COOLDOWN[cue]) return;
    if (cue === "win" && now < this.winUntil) return;
    // Tiny interface ticks stay out of the way of a celebration or busy sound effect.
    if ((cue === "tap" || cue === "move") && (now < this.winUntil || this.voices.size > 8)) return;
    this.lastPlayed.set(cue, now);

    switch (cue) {
      case "tap":
        this.tone({ frequency: 440, duration: 0.075, volume: 0.065, type: "triangle", slideTo: 360 });
        this.tone({ frequency: 880, duration: 0.045, volume: 0.022 });
        break;
      case "move":
        this.tone({ frequency: 205, slideTo: 145, duration: 0.11, volume: 0.072 });
        this.tone({ frequency: 690, offset: 0.012, duration: 0.045, volume: 0.022, type: "triangle" });
        break;
      case "create":
        this.tone({ frequency: 196, slideTo: 392, duration: 0.2, volume: 0.075, type: "triangle" });
        this.notes([659.25, 783.99, 1046.5], 0.095, 0.17, 0.065, 0.12);
        break;
      case "collect":
        this.notes([1046.5, 1318.51, 1567.98], 0.075, 0.28, 0.07);
        this.tone({ frequency: 523.25, duration: 0.32, volume: 0.035 });
        break;
      case "deliver":
        this.notes([523.25, 659.25, 783.99, 1046.5], 0.1, 0.38, 0.075);
        this.tone({ frequency: 130.81, duration: 0.65, volume: 0.065, type: "triangle" });
        break;
      case "charge":
        this.notes([329.63, 392, 440, 523.25], 0.09, 0.24, 0.07);
        this.tone({ frequency: 164.81, slideTo: 329.63, duration: 0.42, volume: 0.045, type: "triangle" });
        break;
      case "alias":
        // Two matching motifs: two references, the same musical identity.
        this.notes([587.33, 739.99], 0.075, 0.23, 0.07);
        this.notes([587.33, 739.99], 0.075, 0.28, 0.045, 0.2);
        break;
      case "error":
        this.tone({ frequency: 349.23, slideTo: 293.66, duration: 0.19, volume: 0.07, type: "triangle" });
        this.tone({ frequency: 220, offset: 0.14, duration: 0.22, volume: 0.06 });
        break;
      case "start":
        this.notes([392, 523.25, 659.25], 0.075, 0.22, 0.065);
        break;
      case "pause":
        this.notes([523.25, 392], 0.085, 0.16, 0.055);
        break;
      case "win":
        this.winUntil = now + 2.4;
        this.stopVoices(true);
        // A small celesta fanfare over a soft major-sixth chord: eleven bounded voices.
        this.notes([659.25, 783.99, 1046.5, 987.77, 880, 783.99, 1046.5, 1318.51], 0.15, 0.65, 0.08);
        for (const frequency of [130.81, 196, 440]) this.tone({ frequency, offset: 0.08, duration: 1.65, volume: 0.055, type: "triangle" });
        break;
    }
  }

  /** Optional music stays off until the user explicitly opts in. */
  setAmbience(enabled: boolean): void {
    if (this.disposed) return;
    this.ambienceEnabled = enabled;
    if (enabled) this.startAmbience();
    else {
      this.stopAmbience();
      this.stopVoices(true);
    }
  }

  /** Stops scheduled sounds immediately, retaining the user's sound/music preferences. */
  suspend(): void {
    this.generation += 1;
    this.unlocking = null;
    this.unlocked = false;
    this.stopAmbience();
    this.stopVoices();
    this.lastPlayed.clear();
    this.winUntil = 0;
    const context = this.context;
    if (context && context.state !== "closed") void context.suspend().catch(() => { /* A closed/interrupted device is silent already. */ });
  }

  /** Idempotent teardown for React effect cleanup. The instance cannot reopen afterward. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.suspend();
    if (typeof document !== "undefined") document.removeEventListener("visibilitychange", this.onVisibilityChange);
    this.master?.disconnect();
    this.compressor?.disconnect();
    const context = this.context;
    this.context = null;
    this.master = null;
    this.compressor = null;
    if (context && context.state !== "closed") void context.close().catch(() => { /* Closing an unavailable audio device needs no recovery. */ });
  }

  private notes(frequencies: number[], spacing: number, duration: number, volume: number, offset = 0): void {
    frequencies.forEach((frequency, index) => this.tone({ frequency, offset: offset + index * spacing, duration, volume }));
  }

  private tone({ frequency, offset = 0, duration = 0.2, volume = 0.07, type = "sine", slideTo, ambient = false }: Tone): void {
    const context = this.context;
    if (!context || !this.master || context.state !== "running" || !this.enabled || !this.unlocked || this.disposed) return;
    // Prefer retiring ambient notes. Never let rapid clicks allocate an unbounded graph.
    if (this.voices.size >= MAX_VOICES) {
      const victim = [...this.voices].find((voice) => voice.ambient) ?? this.voices.values().next().value;
      if (victim) this.releaseVoice(victim);
    }
    const start = context.currentTime + Math.max(0, Math.min(offset, 2));
    const length = Math.max(0.04, Math.min(duration, 2));
    const end = start + length;
    let oscillator: OscillatorNode | null = null;
    let envelope: GainNode | null = null;
    let voice: Voice | null = null;
    try {
      oscillator = context.createOscillator();
      envelope = context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(Math.max(60, Math.min(frequency, 2400)), start);
      if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(Math.max(60, Math.min(slideTo, 2400)), end);
      envelope.gain.setValueAtTime(FLOOR, start);
      envelope.gain.exponentialRampToValueAtTime(Math.max(FLOOR, Math.min(volume, 0.13)), start + Math.min(0.012, length / 4));
      envelope.gain.exponentialRampToValueAtTime(FLOOR, end);
      oscillator.connect(envelope);
      envelope.connect(this.master);
      voice = { oscillator, envelope, end, ambient };
      this.voices.add(voice);
      const scheduledVoice = voice;
      oscillator.onended = () => this.releaseVoice(scheduledVoice, false);
      oscillator.start(start);
      oscillator.stop(end + 0.02);
    } catch {
      // Some devices revoke the context between gesture and playback. The game keeps running.
      if (voice) this.releaseVoice(voice);
      else {
        if (oscillator) {
          try { oscillator.stop(); } catch { /* The oscillator might not have started. */ }
          oscillator.disconnect();
        }
        envelope?.disconnect();
      }
    }
  }

  private releaseVoice(voice: Voice, stop = true): void {
    voice.oscillator.onended = null;
    if (stop) {
      try { voice.oscillator.stop(); } catch { /* Already ended. */ }
    }
    voice.oscillator.disconnect();
    voice.envelope.disconnect();
    this.voices.delete(voice);
  }

  private stopVoices(ambientOnly = false): void {
    for (const voice of this.voices) if (!ambientOnly || voice.ambient) this.releaseVoice(voice);
  }

  private startAmbience(): void {
    const context = this.context;
    if (!this.ambienceEnabled || !this.enabled || !this.unlocked || this.disposed || !context || context.state !== "running" || this.ambienceTimer !== null) return;
    this.nextAmbienceAt = context.currentTime + 0.15;
    const tick = () => {
      this.ambienceTimer = null;
      if (!this.ambienceEnabled || !this.enabled || !this.unlocked || this.disposed || context !== this.context || context.state !== "running") return;
      const now = context.currentTime;
      if (now >= this.winUntil && this.nextAmbienceAt < now + 0.25) {
        // Skip missed beats after interruption; never try to catch up with a burst of notes.
        const offset = Math.max(0.04, this.nextAmbienceAt - now);
        const melody = [523.25, 659.25, 783.99, 880, 783.99, 659.25, 587.33, 659.25];
        this.tone({ frequency: melody[this.ambienceStep % melody.length], offset, duration: 0.75, volume: 0.024, ambient: true });
        if (this.ambienceStep % 4 === 0) this.tone({ frequency: this.ambienceStep % 8 === 0 ? 130.81 : 174.61, offset, duration: 1.3, volume: 0.026, type: "triangle", ambient: true });
        this.ambienceStep += 1;
        this.nextAmbienceAt = now + offset + 0.8;
      }
      this.ambienceTimer = setTimeout(tick, 180);
    };
    this.ambienceTimer = setTimeout(tick, 0);
  }

  private stopAmbience(): void {
    if (this.ambienceTimer !== null) clearTimeout(this.ambienceTimer);
    this.ambienceTimer = null;
  }
}
