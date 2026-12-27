/** Filas por tela: ocho horas, a una por minuto. */
export const ROWS = 480;
/** Hilos de urdimbre de cada telar, y por cuánto multiplican lo que vale su tela. */
export const LOOMS = [{ warps: 48, times: 1 }, { warps: 56, times: 1.25 }, { warps: 64, times: 1.5 }] as const;
export type Warps = (typeof LOOMS)[number]["warps"];
/** Con menos segundos de uso, el minuto es pausa. */
export const IDLE = 12;
/** Minuto de racha en que el hilo pasa a ámbar. */
export const STREAK = 40;
/** Minutos de pausa seguidos que cortan una racha. */
export const BREAK = 3;
/** Una pausa más corta se teje al volver. */
export const HOLD = 90;
/** Si el reloj retrocede más que esto, es que alguien lo corrigió. */
export const CLOCK = 5;
/** Con tantos minutos sin uso, empieza otro día. */
export const NIGHT = 240;
/** Con menos filas, la tela sigue mañana. */
export const SHORT = 60;
/** Telas dobladas que caben. */
export const PILE = 7;
export const GOLD_ODDS = 1 / 170;
/** Lo que vale una fila: fría, cálida, ámbar u oro. */
export const VALUE = { f: 1, c: 1, a: 2, o: 10 } as const;
/** Lo que paga cada prenda por el valor de sus filas. */
export const TIMES = { shop: 1.5, order: 3, perfect: 5 } as const;
/** La muestra del primer día. */
export const SAMPLE = { rows: 12, pay: 25 } as const;
/** Un pedido con detalle paga más si lo lleva esta parte de la prenda. */
export const DETAIL = { share: 0.8, times: 1.5 } as const;
/** El frasco: filas que tiñe, por cuánto las multiplica, y qué parte de tu última venta cuesta. */
export const BATH = { rows: 60, times: 2, part: 0.1, least: 25 } as const;
/** Telas que mira el tablón para no pedirte lo que no tejes. */
export const RECENT = 5;
