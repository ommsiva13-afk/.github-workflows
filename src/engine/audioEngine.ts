import { AudioMetrics, AudioStyle } from './types';

/**
 * Procedural Web Audio synthesizer + beat clock + optional mic/file FFT analyzer.
 * Supports 4 distinct roadshow genres: EDM Club, Hardstyle, Bollywood Bass, Techno.
 * Adjustable BPM range: 90–180 BPM.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private micStream: MediaStream | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private trackSource: MediaElementAudioSourceNode | null = null;
  private trackObjectUrl: string | null = null;
  private trackName: string | null = null;
  private isTrackPlaying = false;
  private masterVolume = 0.65;
  private prevBass = 0;
  private beatCooldown = 0;
  private freqData = new Uint8Array(128);
  private noiseBuffer: AudioBuffer | null = null;

  private isPlayingSynth = false;
  private isMicActive = false;
  private bpm = 128;
  private style: AudioStyle = 'edm';

  // Beat clock state
  private beatAccum = 0;
  private lastStep = -1;
  private beatPulse = 0;
  private lastBeatIndex = -1;

  // Smoothed bands
  private smoothBass = 0;
  private smoothMid = 0;
  private smoothHigh = 0;
  private tapTimes: number[] = [];

  // Fallback synthetic envelopes when muted/stopped so visuals stay alive
  private synthBassEnv = 0;
  private synthMidEnv = 0;
  private synthHighEnv = 0;

  private ensureContext(): AudioContext | null {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    const masterGain = ctx.createGain();
    masterGain.gain.value = this.masterVolume;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.7;

    masterGain.connect(analyser);
    analyser.connect(ctx.destination);

    const bufferSize = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    this.ctx = ctx;
    this.masterGain = masterGain;
    this.analyser = analyser;
    this.noiseBuffer = buffer;
    this.freqData = new Uint8Array(analyser.frequencyBinCount);
    return ctx;
  }

  public setBpm(bpm: number): void {
    this.bpm = Math.max(90, Math.min(180, bpm));
  }

  public setStyle(style: AudioStyle): void {
    this.style = style;
  }

  public getIsPlaying(): boolean {
    return this.isPlayingSynth;
  }

  public getIsMicActive(): boolean {
    return this.isMicActive;
  }

  public getMasterVolume(): number {
    return this.masterVolume;
  }

  public setMasterVolume(vol: number): void {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    if (this.masterGain) {
      this.masterGain.gain.value = this.masterVolume;
    }
  }

  public getFrequencyData(array: Uint8Array): void {
    if (this.analyser && (this.isPlayingSynth || this.isMicActive || this.isTrackPlaying)) {
      this.analyser.getByteFrequencyData(this.freqData);
      const len = Math.min(array.length, this.freqData.length);
      for (let i = 0; i < len; i++) {
        array[i] = this.freqData[i];
      }
    } else {
      const t = performance.now() * 0.003;
      const len = array.length;
      for (let i = 0; i < len; i++) {
        const v = Math.sin(t * 3.5 + i * 0.22) * 0.5 + 0.5;
        const bassBoost = i < 6 ? Math.sin(t * 7) * 0.4 + 0.4 : 0;
        array[i] = Math.floor(Math.max(0, Math.min(255, (v * 0.45 + bassBoost) * 255)));
      }
    }
  }

  public loadTrackFile(file: File): string | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return null;

    this.stopTrack();
    if (this.trackObjectUrl) {
      URL.revokeObjectURL(this.trackObjectUrl);
      this.trackObjectUrl = null;
    }

    const url = URL.createObjectURL(file);
    this.trackObjectUrl = url;
    this.trackName = file.name.replace(/\.[^/.]+$/, '');

    if (!this.audioEl) {
      const el = new Audio();
      el.crossOrigin = 'anonymous';
      el.preload = 'auto';
      el.loop = true;
      el.addEventListener('play', () => {
        this.isTrackPlaying = true;
      });
      el.addEventListener('pause', () => {
        this.isTrackPlaying = false;
      });
      el.addEventListener('ended', () => {
        this.isTrackPlaying = false;
      });
      this.audioEl = el;
      this.trackSource = ctx.createMediaElementSource(el);
      this.trackSource.connect(this.masterGain);
    }

    this.audioEl.src = url;
    this.audioEl.currentTime = 0;
    this.isPlayingSynth = false;
    this.audioEl
      .play()
      .then(() => {
        this.isTrackPlaying = true;
      })
      .catch(() => {
        this.isTrackPlaying = false;
      });

    return this.trackName;
  }

  public toggleTrack(): boolean {
    if (!this.audioEl || !this.trackObjectUrl) return false;
    this.ensureContext();
    if (this.audioEl.paused) {
      this.isPlayingSynth = false;
      this.audioEl.play().catch(() => {});
      this.isTrackPlaying = true;
      return true;
    }
    this.audioEl.pause();
    this.isTrackPlaying = false;
    return false;
  }

  public seekTrack(timeSec: number): void {
    if (!this.audioEl || !Number.isFinite(this.audioEl.duration)) return;
    this.audioEl.currentTime = Math.max(0, Math.min(this.audioEl.duration, timeSec));
  }

  public stopTrack(): void {
    if (this.audioEl) {
      this.audioEl.pause();
    }
    this.isTrackPlaying = false;
  }

  public tapTempo(): number | null {
    const now = performance.now();
    if (this.tapTimes.length > 0 && now - this.tapTimes[this.tapTimes.length - 1] > 2200) {
      this.tapTimes = [];
    }
    this.tapTimes.push(now);
    if (this.tapTimes.length > 6) {
      this.tapTimes.shift();
    }
    if (this.tapTimes.length < 2) return null;
    let sum = 0;
    for (let i = 1; i < this.tapTimes.length; i++) {
      sum += this.tapTimes[i] - this.tapTimes[i - 1];
    }
    const avgMs = sum / (this.tapTimes.length - 1);
    const newBpm = Math.round(Math.max(90, Math.min(180, 60000 / avgMs)));
    this.bpm = newBpm;
    this.beatPulse = 1;
    this.synthBassEnv = 1;
    return newBpm;
  }

  public toggleSynth(): boolean {
    if (this.isPlayingSynth) {
      this.isPlayingSynth = false;
      return false;
    }
    this.stopTrack();
    this.ensureContext();
    this.isPlayingSynth = true;
    this.lastStep = -1;
    return true;
  }

  public stopAll(): void {
    this.isPlayingSynth = false;
    this.stopTrack();
    this.stopMic();
  }

  public async toggleMic(): Promise<boolean> {
    if (this.isMicActive) {
      this.stopMic();
      return false;
    }
    try {
      const ctx = this.ensureContext();
      if (!ctx || !this.analyser) return false;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.micStream = stream;
      this.micSource = ctx.createMediaStreamSource(stream);
      this.micSource.connect(this.analyser);
      this.isMicActive = true;
      return true;
    } catch {
      this.isMicActive = false;
      return false;
    }
  }

  public stopMic(): void {
    if (this.micSource) {
      this.micSource.disconnect();
      this.micSource = null;
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    this.isMicActive = false;
  }

  private triggerKick(time: number, punch = 1.0, hardstyle = false): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = hardstyle ? 'triangle' : 'sine';

    if (hardstyle) {
      // Aggressive pitched Hardstyle tok + booming tail
      osc.frequency.setValueAtTime(220, time);
      osc.frequency.exponentialRampToValueAtTime(52, time + 0.08);
      osc.frequency.exponentialRampToValueAtTime(44, time + 0.24);
      gain.gain.setValueAtTime(0.95 * punch, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.34);

      const shaper = this.ctx.createWaveShaper();
      const curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) {
        const x = (i * 2) / 256 - 1;
        curve[i] = Math.tanh(x * 3.4);
      }
      shaper.curve = curve;
      osc.connect(shaper);
      shaper.connect(gain);
    } else {
      const startFreq = this.style === 'techno' ? 162 : this.style === 'bollywood' ? 148 : 142;
      osc.frequency.setValueAtTime(startFreq, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);
      gain.gain.setValueAtTime(0.92 * punch, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);
      osc.connect(gain);
    }

    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.36);
  }

  private triggerDholTom(time: number, pitch = 190, vol = 0.42): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch * 1.4, time);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.72, time + 0.11);

    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.15);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.16);
  }

  private triggerClap(time: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(
      this.style === 'techno' ? 1400 : this.style === 'hardstyle' ? 2100 : 1850,
      time
    );
    filter.Q.value = 1.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.32, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(time);
    src.stop(time + 0.16);
  }

  private triggerHat(time: number, open = false): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(open ? 6800 : 8800, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(open ? 0.18 : 0.12, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + (open ? 0.16 : 0.045));

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(time);
    src.stop(time + (open ? 0.18 : 0.055));
  }

  private triggerBassNote(time: number, freq: number, dur = 0.18, gritty = false): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = gritty ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(gritty ? 680 : 420, time);
    filter.frequency.exponentialRampToValueAtTime(110, time + dur);
    filter.Q.value = gritty ? 5.0 : 2.5;

    gain.gain.setValueAtTime(0.29, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private triggerChordStab(time: number, freqs: number[], dur = 0.24, vol = 0.08): void {
    if (!this.ctx || !this.masterGain) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, time);
    filter.frequency.exponentialRampToValueAtTime(340, time + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur + 0.02);

    filter.connect(gain);
    gain.connect(this.masterGain);

    for (let i = 0; i < freqs.length; i++) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freqs[i], time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.04);
    }
  }

  private scheduleStep(step16: number): void {
    if (!this.isPlayingSynth || !this.ctx) return;
    const now = this.ctx.currentTime + 0.01;
    const barStep = step16 % 16;

    const edmNotes = [55, 55, 65.41, 65.41, 73.42, 73.42, 61.74, 55];
    const technoNotes = [49, 49, 49, 49, 49, 55, 49, 58.27];
    const bollywoodNotes = [58.27, 58.27, 65.41, 58.27, 51.91, 58.27, 69.3, 65.41];
    const hardNotes = [46.25, 46.25, 51.91, 46.25, 55, 51.91, 46.25, 41.2];

    const idx = Math.floor(step16 / 2);

    if (this.style === 'hardstyle') {
      if (barStep % 4 === 0) this.triggerKick(now, 1.15, true);
      if (barStep === 4 || barStep === 12) this.triggerClap(now);
      if (barStep % 4 === 2) {
        this.triggerBassNote(now, hardNotes[idx % hardNotes.length] * 2, 0.16, true);
        this.triggerHat(now, true);
      }
      if (barStep % 4 === 0 || barStep === 6 || barStep === 10 || barStep === 14) {
        this.triggerChordStab(now, [233.08, 349.23, 466.16], 0.14, 0.085);
      }
    } else if (this.style === 'bollywood') {
      // Energetic Dhol + heavy bass roadshow groove
      if (barStep === 0 || barStep === 4 || barStep === 8 || barStep === 12) {
        this.triggerKick(now, 1.12, false);
      }
      if (barStep === 2 || barStep === 6 || barStep === 7 || barStep === 11 || barStep === 14) {
        this.triggerDholTom(now, barStep % 4 === 2 ? 235 : 185, 0.44);
      }
      if (barStep === 4 || barStep === 12 || barStep === 15) {
        this.triggerClap(now);
      }
      if (barStep % 2 === 1) this.triggerHat(now, barStep === 15);
      if (barStep === 0 || barStep === 3 || barStep === 6 || barStep === 10 || barStep === 12) {
        this.triggerBassNote(now, bollywoodNotes[idx % bollywoodNotes.length], 0.2, false);
      }
      if (barStep === 0 || barStep === 10) {
        // Phrygian / festive desi stab
        this.triggerChordStab(now, [233.08, 277.18, 349.23], 0.22, 0.085);
      }
    } else if (this.style === 'techno') {
      if (barStep % 4 === 0) this.triggerKick(now, 1.1, false);
      if (barStep === 4 || barStep === 12) this.triggerClap(now);
      if (barStep % 4 === 2) this.triggerHat(now, true);
      if (barStep % 2 === 1) this.triggerHat(now, false);
      if (barStep % 4 === 2 || barStep % 4 === 3) {
        this.triggerBassNote(now, technoNotes[idx % technoNotes.length], 0.14, true);
      }
      if (barStep === 0 || barStep === 6) {
        this.triggerChordStab(now, [196, 233.08, 293.66], 0.22, 0.075);
      }
    } else {
      // EDM Club Big-Room 4-on-the-floor
      if (barStep % 4 === 0) this.triggerKick(now, 1.08, false);
      if (barStep === 4 || barStep === 12) this.triggerClap(now);
      if (barStep % 4 === 2) this.triggerHat(now, true);
      if (barStep % 4 === 0) this.triggerHat(now, false);
      if (barStep % 4 === 2) {
        this.triggerBassNote(now, edmNotes[idx % edmNotes.length] * 2, 0.19, true);
      }
      if (barStep === 0 || barStep === 6 || barStep === 10) {
        this.triggerChordStab(now, [220, 261.63, 329.63, 392.0], 0.24, 0.08);
      }
    }
  }

  public update(dt: number, reactivity: number): AudioMetrics {
    const beatsPerSec = this.bpm / 60;
    this.beatAccum += dt * beatsPerSec;

    const beatIndex = Math.floor(this.beatAccum);
    const beatPhase = this.beatAccum - beatIndex;
    const barPhase = (this.beatAccum * 0.25) % 1;
    const step16 = Math.floor(this.beatAccum * 4);

    if (beatIndex !== this.lastBeatIndex) {
      this.lastBeatIndex = beatIndex;
      this.beatPulse = 1.0;
      this.synthBassEnv = 1.0;
    }

    if (step16 !== this.lastStep) {
      this.lastStep = step16;
      const barStep = step16 % 16;
      if (barStep === 4 || barStep === 12) {
        this.synthMidEnv = 0.92;
      }
      if (barStep % 2 === 1 || barStep % 4 === 2) {
        this.synthHighEnv = 0.85;
      }
      if (this.isPlayingSynth) {
        this.scheduleStep(step16);
      }
    }

    this.beatPulse = Math.max(0, this.beatPulse - dt * 3.8);
    this.synthBassEnv = Math.max(0, this.synthBassEnv - dt * 3.4);
    this.synthMidEnv = Math.max(0, this.synthMidEnv - dt * 4.2);
    this.synthHighEnv = Math.max(0, this.synthHighEnv - dt * 5.8);

    let rawBass = this.synthBassEnv * 0.85;
    let rawMid = this.synthMidEnv * 0.72;
    let rawHigh = this.synthHighEnv * 0.65;

    this.beatCooldown = Math.max(0, this.beatCooldown - dt);

    if (this.analyser && (this.isPlayingSynth || this.isMicActive || this.isTrackPlaying)) {
      this.analyser.getByteFrequencyData(this.freqData);
      let b = 0;
      let m = 0;
      let h = 0;
      for (let i = 0; i < 8; i++) b += this.freqData[i];
      for (let i = 8; i < 36; i++) m += this.freqData[i];
      for (let i = 36; i < 96; i++) h += this.freqData[i];
      b /= 8 * 255;
      m /= 28 * 255;
      h /= 60 * 255;

      if (this.isTrackPlaying || this.isMicActive) {
        const deltaBass = b - this.prevBass;
        if (deltaBass > 0.085 && b > 0.32 && this.beatCooldown <= 0) {
          this.beatPulse = Math.max(this.beatPulse, 1.0);
          this.beatCooldown = 0.24;
        }
      }
      this.prevBass = b;

      rawBass = Math.min(1, b * 1.4 + this.beatPulse * 0.16);
      rawMid = Math.min(1, m * 1.75);
      rawHigh = Math.min(1, h * 2.18);
    }

    const k = 1 - Math.exp(-16 * dt);
    this.smoothBass += (rawBass - this.smoothBass) * k;
    this.smoothMid += (rawMid - this.smoothMid) * k;
    this.smoothHigh += (rawHigh - this.smoothHigh) * k;

    const r = Math.max(0, Math.min(1, reactivity));
    const bass =
      this.smoothBass * r +
      (1 - r) * (0.45 + 0.15 * Math.sin(this.beatAccum * Math.PI * 2));
    const mid = this.smoothMid * r + (1 - r) * 0.4;
    const high = this.smoothHigh * r + (1 - r) * 0.35;
    const energy = Math.min(1, bass * 0.5 + mid * 0.3 + high * 0.2);

    return {
      bass,
      mid,
      high,
      energy,
      beatPhase,
      beatPulse: this.beatPulse,
      barPhase,
      beatCount: beatIndex,
      isPlayingSynth: this.isPlayingSynth,
      isMicActive: this.isMicActive,
      isTrackPlaying: this.isTrackPlaying,
      trackName: this.trackName,
      trackTime: this.audioEl ? this.audioEl.currentTime : 0,
      trackDuration:
        this.audioEl && Number.isFinite(this.audioEl.duration) ? this.audioEl.duration : 0,
    };
  }

  public dispose(): void {
    this.stopAll();
    if (this.trackSource) {
      this.trackSource.disconnect();
      this.trackSource = null;
    }
    if (this.trackObjectUrl) {
      URL.revokeObjectURL(this.trackObjectUrl);
      this.trackObjectUrl = null;
    }
    if (this.audioEl) {
      this.audioEl.src = '';
      this.audioEl = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
