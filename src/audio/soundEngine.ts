/**
 * Zero-dependency procedural Web Audio synthesizer for cinematic ambient music
 * and subtle celebratory sound effects (firework booms, chimes, portal sweep).
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private isPlaying = false;
  private isMuted = false;
  private volume = 0.45;
  private arpTimer: number | null = null;
  private padOscs: OscillatorNode[] = [];
  private noiseBuffer: AudioBuffer | null = null;
  private chordIndex = 0;

  private readonly chords: number[][] = [
    [146.83, 220.0, 293.66, 369.99], // D major 9 vibe
    [123.47, 185.0, 246.94, 329.63], // Bm7
    [196.0, 246.94, 293.66, 369.99], // Gmaj7
    [164.81, 220.0, 277.18, 329.63], // A6/E
  ];

  private readonly arpNotes: number[] = [
    587.33, 739.99, 880.0, 1108.73, 1174.66, 880.0, 739.99, 659.25,
  ];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.55;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.42;
      this.sfxGain.connect(this.masterGain);

      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 1.5;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleRate * 0.45));
    }
    this.noiseBuffer = buffer;
  }

  public startMusic(): boolean {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain) return false;
    if (this.isPlaying) return true;

    this.isPlaying = true;
    const now = ctx.currentTime;

    // Warm low-pass filtered pad
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 680;
    filter.Q.value = 1.2;
    filter.connect(this.musicGain);

    const chord = this.chords[this.chordIndex];
    this.padOscs = chord.map((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = (idx - 1.5) * 4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(idx === 0 ? 0.14 : 0.055, now + 2.4);
      osc.connect(g);
      g.connect(filter);
      osc.start(now);
      return osc;
    });

    let step = 0;
    this.arpTimer = window.setInterval(() => {
      if (!this.isPlaying || !this.ctx || !this.musicGain) return;
      const t = this.ctx.currentTime;

      // Shift pad chord every 8 ticks
      if (step % 8 === 0) {
        this.chordIndex = (this.chordIndex + 1) % this.chords.length;
        const nextChord = this.chords[this.chordIndex];
        this.padOscs.forEach((osc, i) => {
          if (nextChord[i]) {
            osc.frequency.exponentialRampToValueAtTime(nextChord[i], t + 1.8);
          }
        });
      }

      // Soft celesta/harp note
      const noteFreq = this.arpNotes[step % this.arpNotes.length];
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = noteFreq * (step % 16 >= 8 ? 0.5 : 1);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.045, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(t);
      osc.stop(t + 1.75);

      step++;
    }, 620);

    return true;
  }

  public stopMusic(): void {
    this.isPlaying = false;
    if (this.arpTimer !== null) {
      window.clearInterval(this.arpTimer);
      this.arpTimer = null;
    }
    if (this.ctx) {
      const now = this.ctx.currentTime;
      this.padOscs.forEach((osc) => {
        try {
          osc.stop(now + 0.2);
        } catch {
          // Already stopped
        }
      });
    }
    this.padOscs = [];
  }

  public toggleMusic(): boolean {
    if (this.isPlaying) {
      this.stopMusic();
      return false;
    }
    return this.startMusic();
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.06);
    }
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.isMuted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.06);
    }
  }

  public playFireworkBurst(intensity = 0.7): void {
    if (!this.isPlaying || this.isMuted) return;
    const ctx = this.ctx;
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    // Soft deep thump
    const boom = ctx.createOscillator();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(105, now);
    boom.frequency.exponentialRampToValueAtTime(34, now + 0.35);
    const bGain = ctx.createGain();
    bGain.gain.setValueAtTime(0.22 * intensity, now);
    bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    boom.connect(bGain);
    bGain.connect(this.sfxGain);
    boom.start(now);
    boom.stop(now + 0.45);

    // Filtered crackle tail
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800 + Math.random() * 1400;
    filter.Q.value = 1.6;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.11 * intensity, now);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + 0.6);
  }

  public playChime(): void {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const freqs = [587.33, 880.0, 1174.66, 1479.98];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = f;
      const g = ctx.createGain();
      const start = now + idx * 0.065;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.065, start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 1.1);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(start);
      osc.stop(start + 1.15);
    });
  }

  public dispose(): void {
    this.stopMusic();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const soundEngine = new SoundEngine();
