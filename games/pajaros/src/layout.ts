import type { DecorId } from "./balance.ts";

/** Medidas de la franja en píxeles CSS. El dibujo está pegado al borde de abajo. */
export const H = 404;
/** Altura del cable en los postes, y la del segundo. */
export const WIRE = H - 96;
export const UPPER = WIRE - 58;
export const SAG = 13;
/** Lo que baja todo al agacharlo: quedan el cable y los pájaros. */
export const DUCK = 74;

export const CART = { x: 12, item: 48, top: H - 26 } as const;
export const CART_W = CART.item * 5 + 10;

export interface Layout {
  width: number;
  posts: number[];
  /** Un sitio por comedero, en el orden en que se compran. */
  feeders: number[];
  decor: Record<DecorId, number>;
  sign: { x: number; y: number };
}

const away = (x: number, posts: number[], gap: number): number => {
  const near = posts.find((p) => Math.abs(p - x) < gap);
  return near === undefined ? x : near + (x < near ? -gap : gap);
};

export function layoutFor(width: number): Layout {
  const first = CART.x + CART_W + 26;
  const last = width - 30;
  const spans = Math.max(2, Math.round((last - first) / 520));
  const posts = Array.from({ length: spans + 1 }, (_, i) => Math.round(first + ((last - first) * i) / spans));
  // Cuatro huecos iguales entre el letrero y el último poste.
  const [from, to] = [first + 128, last - 56];
  const spots = [0, 1, 2, 3].map((i) => away(from + ((to - from) * (i + 0.5)) / 4, posts, 50));
  const second = posts[1]!;
  const third = posts.length > 3 ? posts[2]! : second;
  return {
    width, posts,
    feeders: [spots[1]!, spots[2]!, spots[0]!, spots[3]!],
    decor: {
      maceta: second,
      casita: third,
      bebedero: away((spots[1]! + spots[2]!) / 2, posts, 62),
      faroles: posts[0]!,
      papel: second,
      veleta: posts.at(-1)!,
      // En el suelo, entre comedero y comedero.
      tronco: away((spots[0]! + spots[1]!) / 2, posts, 66),
      hamaca: away((spots[2]! + spots[3]!) / 2, posts, 66),
      // Entre el último comedero y los binoculares.
      faro: Math.round((spots[3]! + 30 + last - 62) / 2),
      // Encima de los postes.
      buzon: posts[0]!,
      luna: second,
    },
    sign: { x: first + 12, y: WIRE + 14 },
  };
}
