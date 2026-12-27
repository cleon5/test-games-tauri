/** Lo que mide el paño de un mes, y por dónde pueden salir estrellas en él. */
export const PANO = 1640;
export const FIELD = { left: 40, right: 1600, top: 72, bottom: 424 } as const;
/** La esquina de la luna queda libre. */
export const MOON = { left: 1415, bottom: 185 } as const;

/** Con menos segundos de uso, el minuto no cuenta. */
export const IDLE = 12;
/** Minutos seguidos sin foco que cortan una racha. */
export const BREAK = 5;
/** Con tantos minutos sin uso, empieza otro día. */
export const NIGHT = 240;
/** Si el reloj retrocede más que esto, es que alguien lo corrigió. */
export const CLOCK = 5;
/** Minutos de foco que pide cada estrella: las dos primeras, menos. */
export const NEED = { first: [10, 30], rest: 60 } as const;
/** Estrellas al día, como mucho. */
export const DAILY = 8;

export type Grade = 0 | 1 | 2 | 3;
/** Débil, clara, brillante y grande: lo que vale cada una, y el tramo seguido que piden las dos últimas. */
export const VALUE = [1, 3, 5, 8] as const;
export const BRIGHT = 30;
export const BIG = 50;

/** Lo más larga que puede ser una línea. */
export const REACH = { plain: 160, thread: 230 } as const;
/** Estrellas que hacen falta para cerrar, las que dejan de subir el pago y las de la grande del mes. */
export const CLOSE = 3;
export const FULL = 12;
export const PER_STAR = 0.1;

export type ShapeId = "path" | "branch" | "loop" | "comet" | "glasses";
export const SHAPES: Record<ShapeId, { name: string; times: number }> = {
  path: { name: "camino", times: 1 },
  branch: { name: "rama", times: 1.25 },
  loop: { name: "lazo", times: 1.5 },
  comet: { name: "cometa", times: 1.75 },
  glasses: { name: "gafas", times: 2 },
};

/** Estrellas débiles que enseña el telescopio cada mes. */
export const WEAK = { plain: 12, brass: 24 } as const;
/** Cada cuántos minutos de uso puede pasar una fugaz, y cuántas veces pasa. */
export const SHOT = { every: 5, odds: 0.25 } as const;
/** Huecos del tejado para las que caen. */
export const SLOTS = 12;
export const ROOF = { plain: 5, cat: 12 } as const;
export const WISH_DUST = 10;

export type ItemId = "brass" | "thread" | "cat";
export const SHOP: readonly { id: ItemId; name: string; price: number; why: string }[] = [
  { id: "brass", name: "Telescopio de latón", price: 30, why: "Enseña doce estrellas débiles más al mes" },
  { id: "thread", name: "Hilo largo", price: 90, why: "Une estrellas más separadas" },
  { id: "cat", name: "Gato", price: 180, why: "Guarda hasta doce estrellas caídas" },
];

export const NAME_MAX = 22;
/** Programas que se recuerdan sin que hayas dicho nada de ellos. */
export const APPS_KEPT = 30;
/** Tope de paños: un reloj mal puesto no debe crear cien. */
export const MONTHS_MAX = 24;
