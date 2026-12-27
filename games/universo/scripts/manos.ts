import { HIGH, MATCHES, PIN_BELOW, SUPERNOVA_MASS } from "../src/balance.ts";
import type { Spot } from "../src/dust.ts";
import type { Game } from "../src/sim.ts";

const clamp = (n: number, least: number, most: number) => Math.min(most, Math.max(least, n));
/** Lo que avanza el dedo entre dos puntos del gesto, en décimas de segundo. */
const TENTHS = 6;

/**
 * Un jugador simulado. Cada `every` segundos barre tres veces el polvo hacia una estrella a medio hacer, o junta una nube
 * nueva; estalla con cerillas las grandes y prende alguna nube. Se llama antes de cada paso.
 */
export function hands(game: Game, random: () => number, every = 6): () => void {
  let now = 0;
  let next = 3;
  let path: Spot[] = [];

  function matches(): void {
    if (Math.round(now * 10) % 20 || !game.matches || game.burning) return;
    const big = game.stars
      .filter((s) => !s.fixed && s.mass >= SUPERNOVA_MASS && (s.mass >= PIN_BELOW - 50 || s.spent < 0.6))
      .sort((a, b) => b.mass - a.mass)[0];
    // Guarda dos para las grandes.
    const spot = big ?? (game.matches > MATCHES.count - 2 ? game.clouds()[0] : undefined);
    if (spot && game.strikeMatch()) game.touchFlame(spot.x, spot.y);
  }

  function plan(): Spot[] {
    const half = game.stars.filter((s) => !s.fixed && s.mass >= 90 && s.mass < SUPERNOVA_MASS && s.spent < 0.7).sort((a, b) => b.mass - a.mass)[0];
    let end: Spot = { x: game.width / 2, y: HIGH / 2 };
    if (half) end = { x: half.x + (random() - 0.5) * 6, y: half.y + (random() - 0.5) * 6 };
    else {
      let best = 0;
      for (let i = 0; i < 30; i++) {
        const spot = { x: 8 + random() * (game.width - 16), y: 8 + random() * (HIGH - 16) };
        const free = Math.min(99, ...game.stars.map((s) => Math.hypot(s.x - spot.x, s.y - spot.y)));
        if (free > best) [best, end] = [free, spot];
      }
    }
    const turn = random() * 2 * Math.PI;
    return [0, 1, 2].flatMap((i) => [{ x: end.x + 26 * Math.cos(turn + i * 2.1), y: end.y + 26 * Math.sin(turn + i * 2.1) }, end]);
  }

  function sweep(): void {
    if (!path.length && now >= next) {
      next = now + every;
      const points = plan();
      path = points.slice(1).flatMap((to, i) =>
        Array.from({ length: TENTHS }, (_, k) => {
          const [from, t] = [points[i]!, (k + 1) / TENTHS];
          return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
        }));
    }
    const spot = path.shift();
    if (!spot) {
      game.finger = null;
      return;
    }
    const at = { x: clamp(spot.x, 1, game.width - 1), y: clamp(spot.y, 1, HIGH - 1) };
    const from = game.finger ?? at;
    // En la app el dedo se calcula tres veces por paso.
    for (let i = 1; i <= 3; i++) {
      game.finger = {
        x: from.x + ((at.x - from.x) * i) / 3, y: from.y + ((at.y - from.y) * i) / 3,
        vx: clamp((at.x - from.x) * 10, -70, 70), vy: clamp((at.y - from.y) * 10, -70, 70),
      };
      game.stir(1 / 30);
    }
  }

  return () => {
    now += 0.1;
    matches();
    sweep();
  };
}
