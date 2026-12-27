const NOISES = {
  plop: ["sine", 420, 110, 0.16, 0.2], pop: ["sine", 700, 1300, 0.06, 0.1], squish: ["triangle", 170, 90, 0.12, 0.16], ding: ["sine", 1180, 1760, 0.18, 0.08],
  puff: ["sawtooth", 90, 50, 0.22, 0.05], glug: ["sine", 240, 520, 0.13, 0.16], boing: ["triangle", 180, 420, 0.2, 0.13],
} as const;
export type Noise = keyof typeof NOISES;
const KEY = "sonido-caldero";
/** Lo que tarda en dejar de ser respuesta a un gesto tuyo. */
const ANSWER_MS = 2500;

/** Solo suena como respuesta a lo que haces: por su cuenta, el juego nunca hace ruido. */
export function createSound() {
  let audio: AudioContext | null = null;
  let on = localStorage.getItem(KEY) !== "no";
  let asked = -Infinity;
  return {
    get on(): boolean {
      return on;
    },
    set on(value: boolean) {
      on = value;
      localStorage.setItem(KEY, value ? "si" : "no");
    },
    /** Acabas de tocar algo. */
    gesture(): void {
      asked = performance.now();
      if (on) audio ??= new AudioContext();
    },
    play(noise: Noise): void {
      if (!on || !audio || performance.now() - asked > ANSWER_MS) return;
      const [type, from, to, long, volume] = NOISES[noise];
      const [tone, gain, t] = [audio.createOscillator(), audio.createGain(), audio.currentTime];
      tone.type = type;
      tone.frequency.setValueAtTime(from * (0.92 + Math.random() * 0.16), t);
      tone.frequency.exponentialRampToValueAtTime(to, t + long);
      gain.gain.setValueAtTime(volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + long);
      tone.connect(gain).connect(audio.destination);
      tone.start(t);
      tone.stop(t + long);
    },
  };
}
export type Sound = ReturnType<typeof createSound>;
