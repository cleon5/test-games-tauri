import { hash } from "./pen.ts";

/** Todo se sintetiza. Solo suena como respuesta a un clic tuyo: la franja nunca hace ruido por su cuenta. */
export function createSound(on: () => boolean) {
  let audio: AudioContext | null = null;
  let out: GainNode | null = null;

  function ready(): { a: AudioContext; to: GainNode; t: number } | null {
    if (!on()) return null;
    if (!audio) {
      audio = new AudioContext();
      out = audio.createGain();
      out.gain.value = 0.15;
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
    gain.gain.exponentialRampToValueAtTime(volume, t + Math.min(0.015, long * 0.3));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + long);
    osc.connect(gain).connect(r.to);
    osc.start(t);
    osc.stop(t + long + 0.02);
  }
  function noise(start: number, long: number, volume: number, pitch: number, q = 1): void {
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
    filter.Q.value = q;
    const gain = r.a.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(r.to);
    source.start(r.t + start);
  }
  /** Botones que caen en una lata. */
  const coins = (n: number, start = 0) => {
    for (let i = 0; i < n; i++) {
      const at = start + i * 0.042 + hash(i) * 0.02;
      tone(1700 + hash(i * 3) * 1500, 1500 + hash(i * 3) * 1300, at, 0.09, 0.22, "triangle");
    }
  };
  return {
    kick(): void {
      tone(150, 52, 0, 0.2, 0.9);
      noise(0, 0.09, 0.7, 420);
      noise(0.05, 0.12, 0.25, 2600, 4);
    },
    pack(into: boolean): void {
      tone(into ? 300 : 460, into ? 560 : 260, 0, 0.09, 0.4);
      noise(0, 0.06, 0.25, 900);
    },
    join(): void {
      noise(0, 0.03, 0.6, 3400, 3);
      noise(0.09, 0.04, 0.8, 2500, 3);
      tone(660, 660, 0.1, 0.12, 0.35, "triangle");
      tone(990, 990, 0.18, 0.24, 0.35, "triangle");
    },
    send(): void {
      for (let i = 0; i < 5; i++) tone(520 + i * 60, 760 + i * 60, i * 0.065, 0.05, 0.3);
    },
    buy(): void {
      tone(523, 523, 0, 0.1, 0.4, "triangle");
      tone(784, 784, 0.09, 0.22, 0.4, "triangle");
    },
    rich(): void {
      coins(12);
      [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.1 + i * 0.08, 0.3, 0.36, "triangle"));
    },
    escape(ok: boolean): void {
      // Silbato, y luego lo que pase.
      for (let i = 0; i < 6; i++) tone(i % 2 ? 2350 : 2150, i % 2 ? 2150 : 2350, i * 0.045, 0.05, 0.22, "square");
      if (ok) coins(4, 0.3);
      else tone(320, 90, 0.3, 0.5, 0.5, "sawtooth");
    },
    no(): void {
      tone(230, 180, 0, 0.14, 0.4, "triangle");
    },
    tin(): void {
      noise(0, 0.05, 0.6, 1500, 6);
      coins(4, 0.04);
    },
    sign(): void {
      noise(0, 0.05, 0.7, 700, 3);
    },
  };
}
export type Sound = ReturnType<typeof createSound>;
