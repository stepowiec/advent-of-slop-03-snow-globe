// Every sound is synthesised here. Nothing plays before the first touch, as browsers require.
export class Sound {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  muted = false;

  start(): void {
    if (this.ctx !== null) {
      void this.ctx.resume();
      return;
    }
    const ctx = new AudioContext();
    const out = ctx.createGain();
    out.gain.value = this.muted ? 0 : 0.8;
    out.connect(ctx.destination);
    const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.ctx = ctx;
    this.out = out;
    this.noise = noise;

    // Wind, and two low notes that do not quite agree.
    const wind = this.hiss(ctx, noise, 'bandpass', 320, 5);
    const windGain = ctx.createGain();
    windGain.gain.value = 0.09;
    const sway = ctx.createOscillator();
    sway.frequency.value = 0.09;
    const swayDepth = ctx.createGain();
    swayDepth.gain.value = 140;
    sway.connect(swayDepth).connect(wind.filter.frequency);
    wind.filter.connect(windGain).connect(out);
    sway.start();
    for (const f of [55, 58.4, 110.7]) {
      const drone = ctx.createOscillator();
      drone.type = 'triangle';
      drone.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, ctx.currentTime);
      g.gain.linearRampToValueAtTime(f > 100 ? 0.015 : 0.06, ctx.currentTime + 4);
      drone.connect(g).connect(out);
      drone.start();
    }
  }

  private hiss(ctx: AudioContext, noise: AudioBuffer, type: BiquadFilterType, frequency: number, q: number) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    source.connect(filter);
    source.start(0, Math.random() * 2);
    return { source, filter };
  }

  toggle(): boolean {
    this.muted = !this.muted;
    if (this.ctx && this.out) this.out.gain.setTargetAtTime(this.muted ? 0 : 0.8, this.ctx.currentTime, 0.05);
    return this.muted;
  }

  /** Water and grit against glass, then one bell note, lower each time. */
  shake(count: number): void {
    const { ctx, out, noise } = this;
    if (!ctx || !out || !noise) return;
    const t = ctx.currentTime;
    const { source, filter } = this.hiss(ctx, noise, 'bandpass', 900, 1.2);
    filter.frequency.linearRampToValueAtTime(2600, t + 0.2);
    filter.frequency.exponentialRampToValueAtTime(300, t + 1.1);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.28, t + 0.1);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
    filter.connect(g).connect(out);
    source.stop(t + 1.3);
    const root = [392, 370, 277][Math.min(count, 3) - 1] ?? 392;
    for (const [ratio, level] of [[1, 0.1], [2.76, 0.04], [5.4, 0.015]] as const) {
      const bell = ctx.createOscillator();
      bell.frequency.value = root * ratio;
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(level, t);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + 3.5 / ratio);
      bell.connect(bg).connect(out);
      bell.start(t);
      bell.stop(t + 3.6);
    }
  }

  /** A snowplough and two police cars, from far left to far right. They are nearest after `near` seconds. */
  pursuit(near: number, seconds: number): void {
    const { ctx, out, noise } = this;
    if (!ctx || !out || !noise) return;
    const t = ctx.currentTime;
    const pass = (level: number, from: number): AudioNode => {
      const far = ctx.createBiquadFilter();
      far.type = 'lowpass';
      far.frequency.setValueAtTime(350, t);
      far.frequency.exponentialRampToValueAtTime(3200, t + near);
      far.frequency.exponentialRampToValueAtTime(300, t + seconds);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(level, t + near);
      g.gain.exponentialRampToValueAtTime(0.001, t + seconds);
      const pan = ctx.createStereoPanner();
      pan.pan.setValueAtTime(-0.9, t);
      pan.pan.setValueAtTime(-0.9, t + from);
      pan.pan.linearRampToValueAtTime(0.9, t + seconds - 1);
      far.connect(g).connect(pan).connect(out);
      // An echo off the tenements.
      const echo = ctx.createDelay(1);
      echo.delayTime.value = 0.31;
      const echoGain = ctx.createGain();
      echoGain.gain.value = 0.35;
      pan.connect(echo).connect(echoGain).connect(out);
      return far;
    };
    for (const [rate, low] of [[0.42, 620], [0.5, 570]] as const) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      for (let s = 0; s <= seconds; s += 0.05) {
        const wail = 0.5 - 0.5 * Math.cos(s * rate * Math.PI * 2);
        // Lower once they have gone by.
        const doppler = 1.04 - 0.1 / (1 + Math.exp((near - s) * 2.5));
        osc.frequency.linearRampToValueAtTime((low + wail * 680) * doppler, t + s + 0.01);
      }
      osc.connect(pass(0.1, near - 2));
      osc.start(t);
      osc.stop(t + seconds);
    }
    // The diesel, and the blade on the cobbles.
    const diesel = ctx.createOscillator();
    diesel.type = 'square';
    diesel.frequency.value = 43;
    diesel.connect(pass(0.16, near - 2));
    diesel.start(t);
    diesel.stop(t + seconds);
    const scrape = this.hiss(ctx, noise, 'bandpass', 2100, 2);
    scrape.filter.connect(pass(0.22, near - 2));
    scrape.source.stop(t + seconds);
  }
}
