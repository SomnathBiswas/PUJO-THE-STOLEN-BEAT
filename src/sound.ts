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
  music: 0.65,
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
export class AudioEngine {
  ctx = new AudioContext();
  noise = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
  rain = this.ctx.createGain();
  constructor() {
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    src.connect(this.rain).connect(this.ctx.destination);
    this.rain.gain.value = 0;
    src.start();
  }
  play(n: string, x = 0, d = 0, music = false, factor = 1) {
    const c = this.ctx,
      t = c.currentTime,
      g = c.createGain(),
      pan = c.createStereoPanner();
    pan.pan.value = Math.max(-1, Math.min(1, x / 10));
    g.connect(pan).connect(c.destination);
    const length = ["Tram", "Win", "Coin"].includes(n)
      ? 0.85
      : n === "Crowd"
        ? 1.5
        : n === "Step"
          ? 0.1
          : 0.35;
    g.gain.value = Math.max(
      0.00001,
      prefs.mute
        ? 0
        : (prefs.master * (music ? prefs.music : prefs.effects) * 0.42) /
            (1 + d * 0.16),
    );
    g.gain.exponentialRampToValueAtTime(0.00001, t + length);
    const o = c.createOscillator(),
      f = sounds[n][2] * factor;
    o.type = n === "Alarm" ? "square" : "sine";
    o.frequency.value = f;
    if (["Dhak", "Run", "Step", "Thunder", "Door"].includes(n)) {
      o.frequency.value = f * 2;
      o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
    }
    if (n === "Win" || n === "Pulse")
      o.frequency.linearRampToValueAtTime(f * 2, t + 0.23);
    o.connect(g);
    o.start();
    o.stop(t + length);
    if (
      [
        "Glass",
        "Crowd",
        "Cracker",
        "Door",
        "Run",
        "Step",
        "Dhak",
        "Escape",
        "Thunder",
      ].includes(n)
    ) {
      const s = c.createBufferSource(),
        filter = c.createBiquadFilter();
      s.buffer = this.noise;
      filter.frequency.value =
        n === "Glass" ? 6000 : n === "Cracker" ? 3500 : 700;
      s.connect(filter).connect(g);
      s.start();
      s.stop(t + length);
    }
  }
}
