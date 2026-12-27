import { clamp, hash } from "./pen.ts";
import type { Species } from "./species.ts";

/** Todo se sintetiza. Solo suena como respuesta a un clic tuyo: la franja nunca hace ruido por su cuenta. */
export function createSound(on: () => boolean) {
  let audio: AudioContext | null = null;
  let out: GainNode | null = null;

  function ready(): { a: AudioContext; to: GainNode; t: number } | null {
    if (!on()) return null;
    if (!audio) {
      audio = new AudioContext();
      out = audio.createGain();
      out.gain.value = 0.16;
      out.connect(audio.destination);
    }
    void audio.resume();
    return { a: audio, to: out!, t: audio.currentTime + 0.01 };
  }

  function tone(from: number, to: number, start: number, long: number, volume: number, type: OscillatorType = "sine"): void {
    const r = ready();
    if (!r) return;
    const osc = r.a.createOscillator();
    const gain = r.a.createGain();
    const t = r.t + start;
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + long);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + Math.min(0.02, long * 0.3));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + long);
    osc.connect(gain).connect(r.to);
    osc.start(t);
    osc.stop(t + long + 0.02);
  }

  function noise(start: number, long: number, volume: number, pitch: number): void {
    const r = ready();
    if (!r) return;
    const buffer = r.a.createBuffer(1, Math.ceil(r.a.sampleRate * long), r.a.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
    const source = r.a.createBufferSource();
    source.buffer = buffer;
    const filter = r.a.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = pitch;
    const gain = r.a.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(r.to);
    source.start(r.t + start);
  }

  return {
    shutter(): void {
      noise(0, 0.03, 0.9, 3200);
      noise(0.075, 0.05, 0.7, 1900);
    },
    /** Cada especie tiene su voz: el tamaño da el tono, y su nombre, la melodía. */
    sing({ id, look }: Species, delay = 0.16): void {
      const seed = [...id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
      if (look.kind === "owl") {
        for (const [i, at] of [0, 0.34, 0.5].entries()) tone(390 / look.size, 330 / look.size, delay + at, i ? 0.16 : 0.26, 0.9);
      } else if (look.kind === "clock") {
        tone(700, 690, delay, 0.22, 0.7);
        tone(555, 545, delay + 0.3, 0.3, 0.7);
      } else if (["parrot", "toucan", "gull", "raptor", "duck", "pelican", "flamingo"].includes(look.kind)) {
        const base = 900 / look.size;
        for (let i = 0; i < 2 + (seed % 2); i++) tone(base * (1 + hash(seed + i) * 0.4), base * 0.72, delay + i * 0.17, 0.13, 0.16, "sawtooth");
      } else {
        const base = clamp(3300 / look.size ** 1.7, 1500, 4600);
        const notes = 3 + (seed % 4);
        let at = delay;
        for (let i = 0; i < notes; i++) {
          const long = 0.05 + hash(seed + i * 7) * 0.09;
          tone(base * (0.8 + hash(seed + i) * 0.5), base * (0.8 + hash(seed + i + 30) * 0.5), at, long, 0.42);
          at += long + 0.03 + hash(seed + i * 3) * 0.05;
        }
      }
    },
    perfect(streak: number): void {
      const root = 660 * 2 ** (Math.min(streak, 10) / 12);
      [1, 1.25, 1.5].forEach((k, i) => tone(root * k, root * k, 0.05 + i * 0.07, 0.22, 0.36, "triangle"));
    },
    discover(): void {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.1 + i * 0.085, 0.34, 0.4, "triangle"));
    },
    whistle(): void {
      tone(1500, 2300, 0, 0.16, 0.4);
      tone(1800, 2700, 0.2, 0.3, 0.4);
    },
    fill(): void {
      for (let i = 0; i < 7; i++) noise(i * 0.035, 0.03, 0.35, 2400 + hash(i) * 1800);
    },
    buy(): void {
      tone(520, 520, 0, 0.09, 0.4, "triangle");
      tone(780, 780, 0.08, 0.2, 0.4, "triangle");
    },
    no(): void {
      tone(240, 190, 0, 0.13, 0.4, "triangle");
    },
    paper(): void {
      noise(0, 0.16, 0.4, 1400);
    },
  };
}
export type Sound = ReturnType<typeof createSound>;
