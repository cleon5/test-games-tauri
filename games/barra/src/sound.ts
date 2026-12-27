/** Todo el sonido se hace al momento: no hay archivos. */
let context: AudioContext | null = null;
let resting = 0;
export const sound = { on: true };

/** El navegador solo deja sonar después de un clic. */
export function wakeSound(): void {
  window.clearTimeout(resting);
  context ??= new AudioContext();
  if (context.state === "suspended") void context.resume();
}
/** Con la persiana bajada, el audio tampoco gasta. */
export function restSound(): void {
  window.clearTimeout(resting);
  resting = window.setTimeout(() => void context?.suspend(), 700);
}
function tone(from: number, seconds: number, type: OscillatorType = "sine", volume = 0.12, to = from, delay = 0): void {
  if (!context || !sound.on) return;
  const [osc, gain, start] = [context.createOscillator(), context.createGain(), context.currentTime + delay];
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0008, start + seconds);
  osc.connect(gain).connect(context.destination);
  osc.start(start);
  osc.stop(start + seconds);
}
function hiss(seconds: number, volume = 0.08, frequency = 1200, q = 0.8): void {
  if (!context || !sound.on) return;
  const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const [source, filter, gain] = [context.createBufferSource(), context.createBiquadFilter(), context.createGain()];
  source.buffer = buffer;
  filter.type = "bandpass";
  filter.frequency.value = frequency;
  filter.Q.value = q;
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(context.destination);
  source.start();
}
export const SFX = {
  pick: () => tone(420, 0.07, "triangle", 0.08, 620),
  plop: () => { tone(300, 0.16, "sine", 0.16, 90); hiss(0.12, 0.05, 700); },
  pound: () => { tone(130, 0.12, "triangle", 0.22, 55); hiss(0.08, 0.12, 2200); },
  ding: () => { tone(880, 0.5, "sine", 0.1); tone(1320, 0.6, "sine", 0.07, 1320, 0.07); },
  coin: () => { tone(1250, 0.09, "square", 0.025); tone(1870, 0.22, "square", 0.025, 1870, 0.06); },
  blow: () => hiss(0.3, 0.1, 420, 0.5),
  scream: () => { tone(700, 0.75, "sawtooth", 0.07, 1500); tone(720, 0.75, "square", 0.03, 1350); },
  slide: () => hiss(0.35, 0.05, 3000, 0.4),
  glug: () => [0, 0.16, 0.32].forEach((w) => tone(240 + w * 200, 0.1, "sine", 0.14, 130, w)),
  pop: () => tone(260, 0.1, "sine", 0.12, 780),
  no: () => tone(190, 0.18, "triangle", 0.1, 130),
  blind: () => hiss(0.45, 0.09, 900, 0.3),
  spark: (i = 0) => tone(700 + i * 35, 0.12, "sine", 0.06, 900 + i * 40),
  squeak: () => tone(1700, 0.12, "sine", 0.07, 2500),
  step: () => tone(90, 0.06, "sine", 0.06, 60),
  boil: () => hiss(0.8, 0.14, 1600, 0.3),
  purr: () => [0, 0.09, 0.18, 0.27, 0.36].forEach((w) => tone(58, 0.08, "sawtooth", 0.05, 46, w)),
  crank: () => tone(180, 0.05, "square", 0.03, 120),
};
