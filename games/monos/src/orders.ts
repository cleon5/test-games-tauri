import { ORDER } from "./balance.ts";
import { withoutAccents } from "./dictionary.ts";
import type { Category } from "./sim.ts";

/** Lo que pide la lora: palabras con cierta forma, o de una lista que trae ella. */
export type Order =
  | { kind: "starts"; letter: string }
  | { kind: "ends"; letter: string }
  | { kind: "long"; length: number }
  | { kind: "theme"; name: string; words: string[] };

export const SAMPLE = 100;
const ENOUGH = 20;
/** Parte de lo reciente que debe servir: menos es imposible y más no tiene gracia. */
const SHARE = [0.1, 0.4] as const;

export function fits(order: Order, word: string): boolean {
  const plain = withoutAccents(word);
  if (order.kind === "starts") return plain[0] === order.letter;
  if (order.kind === "ends") return plain.at(-1) === order.letter;
  if (order.kind === "long") return plain.length >= order.length;
  return order.words.some((w) => withoutAccents(w) === plain);
}

/** Los temas que no se pueden pedir con su nombre tal cual. */
const THEMES: Record<string, string> = {
  Comida: "cosas de comer",
  Cuerpo: "partes del cuerpo",
};

export function say(order: Order): string {
  const want = `Quiero ${ORDER.words}`;
  if (order.kind === "starts") return `${want} que empiecen por ${order.letter.toUpperCase()}`;
  if (order.kind === "ends") return `${want} que acaben en ${order.letter.toUpperCase()}`;
  if (order.kind === "long") return `${want} de ${order.length} letras o más`;
  return `${want} ${THEMES[order.name] ?? order.name.toLowerCase()}`;
}

/** Elige un tema o algo que los monos ya escriben a menudo. */
export function chooseOrder(recent: string[], themes: Category[], random: () => number): Order {
  const pick = <T,>(items: T[]): T => items[Math.floor(random() * items.length)]!;
  const last = recent.slice(-SAMPLE);
  const theme = random() < 0.5 || last.length < ENOUGH;
  if (!theme) {
    const letters = [..."abcdefghijklmnñopqrstuvwxyz"];
    const rules: Order[] = [
      ...letters.flatMap((letter) => [{ kind: "starts" as const, letter }, { kind: "ends" as const, letter }]),
      ...[5, 6, 7, 8, 9].map((length) => ({ kind: "long" as const, length })),
    ];
    const good = rules.filter((rule) => {
      const share = last.filter((word) => fits(rule, word)).length / last.length;
      return share >= SHARE[0] && share <= SHARE[1];
    });
    if (good.length) return pick(good);
  }
  const { name, words } = pick(themes);
  return { kind: "theme", name, words };
}
