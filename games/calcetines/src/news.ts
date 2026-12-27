import { MARKETS } from "./balance.ts";
import { upper, type WorldDef } from "./worlds.ts";

/** Una noticia mueve un tipo, un mercado, todo o a la policía. */
export type Headline =
  | { on: "tipo"; boost: number; text: string }
  | { on: "mercado"; boost: number; text: string }
  | { on: "todo"; boost: number; text: string }
  | { on: "policia"; boost: number; text: string };

/** {k} es el tipo en plural; {K}, con mayúscula, y {m}, el mercado. */
export const HEADLINES: readonly Headline[] = [
  { on: "tipo", boost: 2, text: "{K} curan el insomnio, asegura un colchón" },
  { on: "tipo", boost: 2.2, text: "Muere el rey sin herederos: el trono será de quien traiga {k}" },
  { on: "tipo", boost: 1.8, text: "{K} salen en la telenovela «Amor a 30 grados»" },
  { on: "tipo", boost: 2.5, text: "Un pulpo se casa y quiere {k} para los ocho" },
  { on: "tipo", boost: 1.9, text: "{K} dan suerte los martes, y casi siempre es martes" },
  { on: "tipo", boost: 2.1, text: "Desaparecen {k} del museo. El guardia iba descalzo" },
  { on: "tipo", boost: 1.7, text: "Una cabra crítica de moda se come {k} y pide más" },
  { on: "tipo", boost: 2, text: "Astronauta friolento encarga {k} para la Luna" },
  { on: "tipo", boost: 0.5, text: "Aparece un cajón lleno: sobran {k}" },
  { on: "tipo", boost: 0.6, text: "{K} dan comezón, según un estudio pagado por el talco" },
  { on: "tipo", boost: 0.55, text: "Vuelca un camión con {k} en la autopista del Desagüe" },
  { on: "tipo", boost: 0.6, text: "Una abuela teje {k} sin parar y hunde el mercado" },
  { on: "mercado", boost: 1.6, text: "{m} celebra su aniversario. Nadie recuerda cuál" },
  { on: "mercado", boost: 1.5, text: "Atraca un crucero de zapatos en {m}, y vienen con la cartera abierta" },
  { on: "mercado", boost: 1.7, text: "Regalan churros en {m}: colas de tres cuadras" },
  { on: "mercado", boost: 0.65, text: "Inundación de suavizante en {m}: precios resbalosos" },
  { on: "mercado", boost: 0.7, text: "Cantan mal en {m} y se va la clientela" },
  { on: "todo", boost: 1.35, text: "Ola de frío en el otro mundo. Se acabaron las cobijas" },
  { on: "todo", boost: 1.3, text: "Pagan aguinaldo a los fantasmas: hoy compran todos" },
  { on: "todo", boost: 0.75, text: "El otro mundo prende la calefacción y nadie sale a comprar" },
  { on: "policia", boost: 0.3, text: "Los agentes Izquierdo y Derecho toman vacaciones. Por separado" },
  { on: "policia", boost: 0.4, text: "La Policía de los Pares pierde un guante y suspende las rondas" },
  { on: "policia", boost: 1.8, text: "Ascienden a los agentes Izquierdo y Derecho, y quieren lucirse" },
];

export interface News {
  headline: number;
  kind: number;
  market: number;
}

export function headlineText(def: WorldDef, news: News): string {
  const many = def.kinds[news.kind]!.many;
  const market = MARKETS[news.market]!.the;
  return upper(HEADLINES[news.headline]!.text.replaceAll("{k}", many).replaceAll("{K}", upper(many)).replaceAll("{m}", market));
}

export interface Celebrity {
  id: "piegrande" | "flamenco" | "cenicienta" | "ciempies";
  name: string;
  /** ¿Quiere juegos completos? Si no, sueltos. */
  sets: boolean;
  count: number;
  says: string;
}
/** {n} es lo que pide: «un par», «dos estuches», «una liga suelta». */
export const CELEBRITIES: readonly Celebrity[] = [
  { id: "piegrande", name: "Pie Grande", sets: true, count: 1, says: "No me tomes fotos. Dame {n}" },
  { id: "flamenco", name: "El Flamenco", sets: false, count: 1, says: "Solo apoyo una pata. Me basta con {n}" },
  { id: "cenicienta", name: "La Cenicienta", sets: false, count: 1, says: "El zapato ya lo di por perdido. Busco {n}" },
  { id: "ciempies", name: "El Ciempiés", sets: true, count: 2, says: "Necesito cincuenta. Empecemos con {n}" },
];

/** Cómo se perdió cada cosa. Están en masculino; `originText` las pone como toque. */
const ORIGINS: readonly string[] = [
  "Era de un contador", "Huele a lunes", "Lo buscaron bajo la cama", "Tenía planes para el viernes", "Se perdió en una mudanza",
  "Trae arena de Acapulco", "Vio cosas que no puede contar", "Lo dejaron en visto", "Nunca pisó un gimnasio", "Le echan la culpa al perro",
  "Fue testigo de una boda", "Todavía espera a su gemelo", "Salió por cigarros y no volvió", "Lo dan por muerto en tres casas",
  "Le hicieron un altar", "Pertenecía a un jefe", "Estuvo en la mochila de un primo", "Se fue sin despedirse", "Cayó por un descuido", "Juró no volver",
];

export function originText(def: WorldDef, seed: number): string {
  const text = ORIGINS[Math.abs(seed) % ORIGINS.length]!;
  return def.thing.fem ? text.replace(/^Lo /, "La ").replace("por muerto", "por muerta").replace("su gemelo", "su gemela") : text;
}
