export class Soundscape {
  ctx?: AudioContext;
  mix?: GainNode;
  rolling?: GainNode;
  breeze?: GainNode;
  enabled = false;
  beat = 0;
  next = 0;
  tone(freq: number, length: number, volume: number) {
    const c = this.ctx!,
      o = c.createOscillator(),
      g = c.createGain(),
      t = c.currentTime;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(volume, t + 0.035);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    o.connect(g).connect(this.mix!);
    o.start();
    o.stop(t + length);
  }
  toggle() {
    if (!this.ctx) {
      const c = new AudioContext();
      this.ctx = c;
      this.mix = c.createGain();
      this.mix.gain.value = 0;
      this.mix.connect(c.destination);
      const buffer = c.createBuffer(1, c.sampleRate * 5, c.sampleRate),
        samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++)
        samples[i] = Math.random() * 2 - 1;
      const layer = (hz: number, q: number, amount: number, speed: number) => {
        const n = c.createBufferSource(),
          filter = c.createBiquadFilter(),
          am = c.createGain(),
          lfo = c.createOscillator(),
          depth = c.createGain(),
          gain = c.createGain();
        n.buffer = buffer;
        n.loop = true;
        filter.type = "bandpass";
        filter.frequency.value = hz;
        filter.Q.value = q;
        am.gain.value = 0.65;
        lfo.frequency.value = speed;
        depth.gain.value = 0.34;
        lfo.connect(depth).connect(am.gain);
        gain.gain.value = amount;
        n.connect(filter).connect(am).connect(gain).connect(this.mix!);
        n.start();
        lfo.start();
        return gain;
      };
      this.breeze = layer(420, 0.72, 0.14, 0.13);
      layer(1200, 1.6, 0.067, 0.087);
      layer(6270, 31, 0.032, 34);
      layer(5690, 20, 0.018, 5.6);
      this.rolling = layer(107, 2, 0.11, 3.8);
    }
    this.enabled = !this.enabled;
    const c = this.ctx;
    if (this.enabled) void c.resume();
    this.mix!.gain.setTargetAtTime(
      this.enabled ? 0.65 : 0,
      c.currentTime,
      0.18,
    );
    return this.enabled;
  }
  update(distance: number, wind: number, crossing: boolean) {
    if (!this.enabled) return;
    const t = this.ctx!.currentTime;
    this.rolling!.gain.setTargetAtTime(0.6 / (1 + distance * 0.21), t, 0.2);
    this.breeze!.gain.setTargetAtTime(0.1 * wind, t, 0.5);
    if (t < this.next) return;
    this.next = t + 0.72;
    if (crossing) {
      this.tone(865, 0.45, 0.036);
      this.tone(1732, 0.18, 0.012);
    }
    const note = [
      62, 69, 74, 0, 76, 0, 81, 78, 59, 0, 66, 71, 74, 0, 0, 0, 55, 62, 69, 0,
      71, 74, 0, 0, 57, 64, 69, 0, 76, 0, 0, 0,
    ][this.beat++ % 32];
    if (note) {
      const hz = 440 * 2 ** ((note - 69) / 12);
      this.tone(hz, 3.3, 0.042);
      this.tone(2 * hz, 1, 0.009);
    }
  }
}
