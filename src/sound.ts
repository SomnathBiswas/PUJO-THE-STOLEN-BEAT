export const sounds: Record<string, number[]> = {
  Step: [3, 3, 130],
  Run: [10, 7, 100],
  Coin: [8, 6, 1620],
  Door: [15, 8, 210],
  Glass: [30, 16, 3500],
  Dhak: [25, 18, 78],
  Tram: [20, 15, 930],
  Crowd: [25, 14, 430],
  Cracker: [40, 25, 90],
  Alarm: [70, 35, 770],
  Entry: [18, 15, 165],
  Escape: [40, 24, 1400],
  Parade: [45, 25, 660],
  Thunder: [65, 32, 56],
  Pulse: [0, 0, 1230],
  Win: [0, 0, 520],
};
export const mixes = [
  ["Step", "Door", "Entry"],
  ["Glass", "Run", "Escape"],
  ["Tram", "Crowd", "Parade"],
  ["Dhak", "Cracker", "Thunder"],
];
export class Echo {
  bag: string[] = [];
  index = 0;
  disabled = 0;
  get selected() {
    return this.bag[this.index];
  }
  get load() {
    return this.bag.reduce((v, n) => v + sounds[n][0], 0);
  }
  capture(name: string) {
    if (this.disabled > 0) return false;
    if (this.load + sounds[name][0] > 100) {
      this.bag = [];
      this.index = 0;
      this.disabled = 5;
      return false;
    }
    this.bag.push(name);
    this.index = this.bag.length - 1;
    return true;
  }
  take() {
    const n = this.bag.splice(this.index, 1)[0];
    this.index = Math.max(0, this.index - 1);
    return n;
  }
  mix() {
    for (const [a, b, c] of mixes)
      if (
        [a, b].includes(this.selected) &&
        this.bag.includes(a) &&
        this.bag.includes(b)
      ) {
        for (const n of [a, b]) this.bag.splice(this.bag.indexOf(n), 1);
        return this.capture(c);
      }
    return false;
  }
}
export function masking(t: number) {
  return t % 2 < 0.42 ? 0.92 : t % 2 > 1 && t % 2 < 1.2 ? 0.45 : 0.05;
}
export const prefs = {
  master: 0.65,
  music: 0.35,
  drums: false,
  effects: 0.8,
  mute: false,
  visual: true,
  quality: innerQuality(),
  zoom: 24,
  ...JSON.parse(
    typeof localStorage === "undefined" ? "{}" : localStorage.pujoPrefs || "{}",
  ),
};
function innerQuality() {
  return typeof window !== "undefined" && window.innerWidth < 800
    ? "Low"
    : "Medium";
}
// Original two-second cycles. The two heavy strikes share the masking window.
export function drumTrack(rate: number, escape = false) {
  const data = new Float32Array(rate * 8);
  let random = 1975;
  function hit(at: number, f: number, amp: number, decay: number) {
    const start = Math.floor(at * rate);
    for (let i = 0; i < rate * 0.55; i++) {
      const t = i / rate,
        j = (start + i) % data.length;
      const phase = 2 * Math.PI * f * (t + 0.014 * (1 - Math.exp(-90 * t)));
      random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
      const stick = (random / 2147483648 - 1) * Math.exp(-t * 83);
      data[j] +=
        amp *
        (0.58 * Math.sin(phase) * Math.exp(-decay * t) +
          0.25 * Math.sin(phase * 1.59) * Math.exp(-decay * t * 1.4) +
          0.14 * Math.sin(phase * 2.24) * Math.exp(-decay * t * 2) +
          0.4 * stick) *
        Math.min(1, t * 900);
    }
  }
  for (let bar = 0; bar < 4; bar++) {
    const base = bar * 2;
    if (escape) {
      // Reply to each bass stroke with a faster roll while retaining the downbeat.
      for (const [time, hz] of [
        [0.315, 183],
        [0.625, 134],
        [0.875, 198],
        [1.185, 148],
        [1.255, 184],
        [1.88, 168],
      ]) {
        hit(base + time, hz, 0.24, 25);
      }
    }
    hit(base, 83, 0.94, 10);
    hit(base + 0.175, 107, 0.61, 15);
    hit(base + 0.51, 221, 0.15, 33);
    hit(base + 0.765, 157, 0.24, 22);
    hit(base + 1, 94, 0.45, 14);
    hit(base + 1.38, 203, 0.17, 34);
    hit(base + 1.515, 141, 0.24, 20);
    if (bar % 2) hit(base + 1.635, 178, 0.18, 26);
    hit(base + 1.76, 123, 0.22, 23);
    if (bar === 3) hit(base + 1.88, 193, 0.28, 32);
  }
  const peak = data.reduce((m, v) => Math.max(m, Math.abs(v)), 1);
  return data.map((v) => (v * 0.92) / peak);
}
export class AudioEngine {
  ctx = new AudioContext();
  noise = this.ctx.createBuffer(
    1,
    this.ctx.sampleRate * 2,
    this.ctx.sampleRate,
  );
  drums = this.ctx.createBuffer(
    1,
    this.ctx.sampleRate * 8,
    this.ctx.sampleRate,
  );
  chaseDrums = this.ctx.createBuffer(
    1,
    this.ctx.sampleRate * 8,
    this.ctx.sampleRate,
  );
  escaping = false;
  rain = this.ctx.createGain();
  music = this.ctx.createGain();
  effects = this.ctx.createGain();
  output = this.ctx.createGain();
  track?: AudioBufferSourceNode;
  constructor() {
    const c = this.ctx;
    this.drums.getChannelData(0).set(drumTrack(c.sampleRate));
    this.chaseDrums.getChannelData(0).set(drumTrack(c.sampleRate, true));
    const noise = this.noise.getChannelData(0);
    for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 2 - 1;
    const room = c.createDelay(),
      wet = c.createGain(),
      limit = c.createDynamicsCompressor();
    room.delayTime.value = 0.094;
    wet.gain.value = 0.13;
    this.effects.connect(room).connect(wet).connect(this.output);
    this.music.connect(this.output);
    this.effects.connect(this.output);
    this.output.connect(limit).connect(c.destination);
    const rain = c.createBufferSource(),
      filter = c.createBiquadFilter();
    rain.buffer = this.noise;
    rain.loop = true;
    filter.frequency.value = 2350;
    rain.connect(filter).connect(this.rain).connect(this.effects);
    this.rain.gain.value = 0;
    rain.start();
    this.mix();
  }
  mix() {
    this.output.gain.setTargetAtTime(
      prefs.mute ? 0 : prefs.master,
      this.ctx.currentTime,
      0.012,
    );
    this.music.gain.value = prefs.drums ? prefs.music * 0.18 : 0;
    this.effects.gain.value = prefs.effects;
  }
  start(offset: number, escaping = false) {
    this.stop();
    this.mix();
    if (!prefs.drums) {
      this.escaping = escaping;
      this.rain.gain.value = 0.06;
      return;
    }
    this.track = this.ctx.createBufferSource();
    this.escaping = escaping;
    this.track.buffer = escaping ? this.chaseDrums : this.drums;
    this.track.loop = true;
    this.track.connect(this.music);
    this.track.start(0, offset % 8);
    this.rain.gain.value = 0.046;
  }
  stop() {
    this.track?.stop();
    this.track = undefined;
    this.rain.gain.value = 0;
  }
  play(n: string, x = 0, d = 0, music = false, factor = 1, delay = 0) {
    const c = this.ctx,
      t = c.currentTime + delay;
    const pan = c.createStereoPanner(),
      gain = c.createGain();
    gain.gain.value = 1 / (1 + d * 0.12);
    pan.pan.value = Math.max(-0.92, Math.min(0.92, x / 9));
    gain.connect(pan).connect(music ? this.music : this.effects);
    function voice(
      freq: number,
      end: number,
      len: number,
      amount: number,
      offset = 0,
      noise = false,
    ) {
      const at = t + offset,
        env = c.createGain();
      env.gain.setValueAtTime(0.00001, at);
      env.gain.linearRampToValueAtTime(amount, at + 0.005);
      env.gain.exponentialRampToValueAtTime(0.00001, at + len);
      env.connect(gain);
      if (noise) {
        const s = c.createBufferSource(),
          filter = c.createBiquadFilter();
        s.buffer = thisNoise;
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(freq, at);
        filter.frequency.exponentialRampToValueAtTime(end, at + len);
        s.connect(filter).connect(env);
        s.start(at);
        s.stop(at + len);
      } else {
        const o = c.createOscillator();
        o.frequency.setValueAtTime(freq, at);
        o.frequency.exponentialRampToValueAtTime(end, at + len * 0.35);
        o.connect(env);
        o.start(at);
        o.stop(at + len);
      }
    }
    const thisNoise = this.noise;
    const mix = mixes.find((m) => m[2] === n);
    if (mix) {
      this.play(mix[0], x, d, false, 1, delay);
      this.play(mix[1], x, d, false, 1, delay + 0.2);
      return;
    }
    switch (n) {
      case "Pickup":
        voice(390, 780, 0.36, 0.12);
        voice(780, 780, 0.82, 0.1, 0.16);
        voice(2400, 1300, 0.47, 0.055, 0, true);
        break;
      case "Unlock":
        voice(1550, 510, 0.14, 0.24, 0, true);
        voice(540, 210, 0.14, 0.21, 0.12);
        voice(2020, 520, 0.23, 0.16, 0.14, true);
        break;
      case "Hinge":
        voice(1800, 430, 0.16, 0.21, 0, true);
        voice(330, 190, 0.65, 0.045, 0.07);
        voice(820, 230, 0.72, 0.16, 0.06, true);
        voice(132, 63, 0.33, 0.24, 0.38);
        break;
      case "Drum":
        voice(158, 89, 0.52, 0.25);
        voice(252, 152, 0.28, 0.09);
        voice(900, 160, 0.18, 0.16, 0, true);
        break;
      case "Dhak": {
        gain.gain.value *= 0.27;
        const s = c.createBufferSource();
        s.buffer = this.drums;
        s.connect(gain);
        s.start(t, 0, 0.49);
        break;
      }
      case "Door":
        for (const a of [0, 0.18]) {
          voice(220, 105, 0.29, 0.48, a);
          voice(1230, 430, 0.14, 0.52, a, true);
        }
        break;
      case "Tram":
      case "Coin":
        for (const f of [1, 1.47, 2.32, 3.1]) {
          const hz = (n === "Coin" ? 1740 : 777) * f;
          voice(hz, hz, n === "Coin" ? 0.46 : 1.65, 0.18 / f);
          if (n === "Tram") voice(hz, hz, 0.95, 0.12 / f, 0.22);
        }
        break;
      case "Crowd":
        for (let i = 0; i < 14; i++)
          voice(280 + i * 59, 810 + i * 65, 1.55, 0.075, i * 0.052, true);
        break;
      case "Glass":
        voice(5600, 2300, 0.57, 0.73, 0, true);
        for (let i = 0; i < 16; i++) {
          const f = 1190 + ((i * 731) % 2980);
          voice(f, f, 0.32, 0.082, i * 0.027);
        }
        break;
      case "Cracker":
      case "Alarm":
        for (let i = 0; i < 3; i++) {
          if (n === "Alarm") voice(510, 830, 0.41, 0.105, i * 0.26);
          else {
            voice(120, 39, 0.59, 0.57, i * 0.16);
            voice(3600, 320, 0.63, 0.85, i * 0.16, true);
          }
        }
        break;
      case "Win":
      case "Accepted":
        [392, 588, 784, 1176]
          .slice(0, n === "Win" ? 4 : 2)
          .forEach((f, i) => voice(f, f, 1.24, 0.23, i * 0.135));
        break;
      case "Pulse":
        voice(570, 1220, 0.28, 0.15);
        break;
      case "Danger":
        voice(102, 55, 0.34, 0.45);
        voice(101, 61, 0.31, 0.32, 0.18);
        break;
      default: {
        const v = n === "Run" ? 0.68 : 0.38;
        voice(164 * factor, 71, 0.22, 0.27 * v);
        voice(1590 * factor, 330, 0.21, 0.27 * v, 0, true);
        if (factor >= 1.4) voice(735, 692, 0.29, 0.105, 0.025);
      }
    }
  }
}
