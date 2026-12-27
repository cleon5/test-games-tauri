import { hash, INK, PAPER, RED, traceRays, YELLOW } from "./art.ts";
import type { Spot } from "./dust.ts";
import { rayRoom, STAGE, starSize, WINDOW } from "./layout.ts";

const BURST_S = 0.65;
const FLASH_S = 0.2;
const SHARD_S = 0.9;
const WORDS_S = 1.5;
/** El renglón de los elementos en la etiqueta: hasta ahí vuelan los trozos. */
const GOAL = { x: 780, y: 283 };
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (n: number, least: number, most: number) => Math.min(most, Math.max(least, n));

/** Lo que salta fuera del cajón: rayos, trozos y lo que ganas. Todo en píxeles de la mesa. */
export function createSparks(canvas: HTMLCanvasElement, onLanded: () => void) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  let flashes: { x: number; y: number; seed: number; from: number }[] = [];
  let bursts: { x: number; y: number; reach: number; seed: number; from: number }[] = [];
  let shards: { x: number; y: number; angle: number; far: number; color: string; from: number }[] = [];
  let words: { x: number; y: number; text: string; from: number }[] = [];
  let scale = 0;
  let dirty = false;

  function drawBurst({ x, y, reach, seed, from }: (typeof bursts)[number], now: number): void {
    const t = (now - from) / 1000;
    const [out, fade] = [Math.min(1, t * 5.5), clamp((t - 0.3) * 3, 0, 1)];
    const beat = calm.matches ? 0 : Math.floor(now / 90);
    for (const [color, share, turn] of [[RED, 1, 0], [YELLOW, 0.8, 7], [PAPER, 0.5, 13]] as const) {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 22; i++) {
        const angle = (i / 22) * 2 * Math.PI + turn;
        const wide = 0.1 * (1 - fade);
        const far = Math.min(rayRoom(x, y, angle) - 4, reach * share * out * (0.7 + 0.5 * hash(seed + i + turn + beat)));
        ctx.moveTo(x + far * fade * Math.cos(angle), y + far * fade * Math.sin(angle));
        ctx.lineTo(x + far * Math.cos(angle - wide), y + far * Math.sin(angle - wide));
        ctx.lineTo(x + far * Math.cos(angle + wide), y + far * Math.sin(angle + wide));
        ctx.closePath();
      }
      ctx.fill();
    }
  }

  function drawShard({ x, y, angle, far, color, from }: (typeof shards)[number], now: number): void {
    if (now < from) return;
    const k = Math.min(1, (now - from) / 1000 / SHARD_S);
    const ease = k * k * (3 - 2 * k);
    const swing = far * Math.sin(k * Math.PI);
    ctx.save();
    ctx.translate(x + Math.cos(angle) * swing + (GOAL.x - x) * ease, y + Math.sin(angle) * swing + (GOAL.y - y) * ease);
    ctx.rotate(angle + k * 4.5);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(6, 5);
    ctx.lineTo(-6, 4);
    ctx.fill();
    ctx.restore();
  }

  function drawWords({ x, y, text, from }: (typeof words)[number], now: number): void {
    const t = (now - from) / 1000 / WORDS_S;
    ctx.globalAlpha = clamp((1 - t) * 3, 0, 1);
    ctx.font = '18px "Franklin Gothic Medium", "Arial Narrow", Arial, sans-serif';
    ctx.textAlign = "center";
    ctx.lineWidth = 4;
    ctx.lineJoin = "round";
    ctx.strokeStyle = PAPER;
    ctx.fillStyle = INK;
    const up = calm.matches ? 26 : 26 + 22 * t;
    ctx.strokeText(text, x, y - up);
    ctx.fillText(text, x, y - up);
    ctx.globalAlpha = 1;
  }

  return {
    /** Una estrella recién nacida. */
    flash: ({ x, y }: Spot, now: number) => void flashes.push({ x, y, seed: Math.floor(x), from: now }),
    burst({ x, y }: Spot, mass: number, elements: number, now: number): void {
      bursts.push({ x, y, reach: 60 + starSize(mass) * 5, seed: Math.floor(x + y), from: now });
      const count = clamp(Math.round(elements), 2, 9);
      for (let i = 0; i < count; i++) {
        shards.push({ x, y, angle: hash(x + i) * 6.3, far: 40 + 50 * hash(y + i), color: [RED, "#3fa27c", INK][i % 3]!, from: now + i * 60 });
      }
    },
    say: ({ x, y }: Spot, text: string, now: number) => void words.push({ x, y, text, from: now }),
    clear(): void {
      flashes = [];
      bursts = [];
      shards = [];
      words = [];
    },
    draw(now: number, zoom: number): void {
      const busy = flashes.length + bursts.length + shards.length + words.length > 0;
      if (!busy && !dirty) return;
      if (Math.abs(zoom - scale) > 1e-3) {
        scale = zoom;
        canvas.width = Math.round(WINDOW.open[0] * scale);
        canvas.height = Math.round(WINDOW.open[1] * scale);
      }
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, WINDOW.open[0], WINDOW.open[1]);
      ctx.translate(STAGE.x, STAGE.y);
      const age = (from: number) => (now - from) / 1000;
      flashes = flashes.filter((f) => age(f.from) < FLASH_S);
      bursts = bursts.filter((b) => age(b.from) < BURST_S);
      words = words.filter((w) => age(w.from) < WORDS_S);
      if (shards.some((s) => age(s.from) >= SHARD_S)) onLanded();
      shards = shards.filter((s) => age(s.from) < SHARD_S);
      for (const { x, y, seed, from } of flashes) {
        ctx.fillStyle = PAPER;
        ctx.beginPath();
        traceRays(ctx, x, y, 17 * Math.min(1, age(from) * 7), 10, 2, seed);
        ctx.fill();
      }
      for (const burst of bursts) drawBurst(burst, now);
      for (const shard of shards) drawShard(shard, now);
      for (const word of words) drawWords(word, now);
      dirty = busy;
    },
  };
}
