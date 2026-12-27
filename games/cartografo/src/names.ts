import { pick, shuffled, type Random } from "./random.ts";

/** Cada mundo habla una lengua: de ahí salen los nombres de sus islas. */
const TONGUES = [
  { start: ["Or", "Va", "Li", "Ta", "Me", "Su", "Al", "Is", "Ne", "Bra", "Cor", "Du"], mid: ["ve", "ri", "mo", "la", "sa", "ne", "do", "li"], end: ["la", "ra", "nia", "ssa", "via", "mar", "dona", "ta"] },
  { start: ["Kel", "Dor", "Hal", "Tor", "Skar", "Bjar", "Vin", "Grim", "Ul", "Fro", "Es"], mid: ["de", "ga", "vi", "mo", "ra", "sti"], end: ["holm", "vik", "ness", "gard", "sund", "øy", "mark", "fell"] },
  { start: ["Ao", "Ka", "Mo", "Hi", "Nua", "Ta", "Ra", "Wai", "Tu", "Lo", "Ma"], mid: ["na", "ro", "hi", "ma", "te", "ku", "la"], end: ["nui", "rua", "tea", "roa", "hiva", "moa", "tapu", "ki"] },
  { start: ["Az", "Zar", "Qa", "Sha", "Bel", "Tam", "Sir", "Far", "Mir", "Yas"], mid: ["a", "ba", "i", "ma", "ra", "za"], end: ["mur", "hán", "sir", "dún", "bad", "zul", "jar", "mín"] },
] as const;

/** Trozos que en español suenan a otra cosa. */
const ODD = /put|cac|cul|pen[ei]|tet|ped|mea|nazi|moco|cag|pis|sex|mier|zor/i;

export function islandNames(random: Random): () => string {
  const tongue = pick(TONGUES, random);
  const used = new Set<string>();
  return () => {
    for (;;) {
      const mid = random() < 0.55 ? pick(tongue.mid, random) : "";
      const name = pick(tongue.start, random) + mid + pick(tongue.end, random);
      if (ODD.test(name) || used.has(name) || /(.)\1\1/.test(name)) continue;
      used.add(name);
      return name;
    }
  };
}

const SEAS = ["Mar de los Bostezos", "Mar Zurdo", "Mar de las Siete Dudas", "Mar de Hojalata", "Mar del Buen Rodeo", "Mar Callado", "Mar de la Última Vela", "Mar de los Relojes", "Mar Hondo", "Mar de las Cartas Perdidas", "Mar Tardío", "Mar de Nadie"] as const;
export const seaName = (random: Random): string => pick(SEAS, random);

export const SHIPS = ["La Testaruda", "Santa Brisa", "Gaviota Coja", "La Cuarta Carabela", "Doña Marea", "El Percebe", "La Bienpintada", "Viento en Contra"] as const;

const RUIN_KINDS = ["Templo", "Observatorio", "Teatro", "Mercado", "Muralla", "Cisterna", "Faro caído", "Trono"] as const;
const RUIN_FACTS = [
  "Las puertas miden el doble que una persona.",
  "En el suelo hay un mapa de este mismo mar, con una isla de más.",
  "Alguien barrió hace poco.",
  "Las paredes repiten tu nombre, mal escrito.",
  "Todas las estatuas miran al este.",
  "Hay una mesa puesta para doce.",
  "Los escalones están gastados solo de bajada.",
  "Falta una piedra, y encaja con la que lleva el grumete al cuello.",
  "El techo es un cielo con estrellas que no salen aquí.",
  "Dentro llueve un poco, aunque fuera haga sol.",
  "Hay huellas que entran. Ninguna sale.",
  "Quien lo construyó era zurdo y tenía prisa.",
  "La puerta principal da a otra puerta principal.",
  "Alguien contó los días en la pared y se cansó en el cuatro mil.",
  "Una higuera sostiene lo que queda del tejado.",
  "Si pones la oreja en el suelo, se oye un taller.",
  "Hay un cartel. Dice «vuelvo enseguida» en una lengua muerta.",
  "Las sombras llegan un poco antes que las cosas.",
  "Guarda un trono pequeñísimo y muy usado.",
  "Todo está en su sitio menos una cuchara.",
  "Huele a pan los martes.",
  "Las columnas suenan si las golpeas. Están afinadas en re.",
  "Un gato vive aquí. Según los grabados, siempre ha sido el mismo.",
  "El mosaico del patio enseña vuestro barco, llegando.",
] as const;

export interface Ruin {
  name: string;
  fact: string;
}
/** Reparte las historias sin repetir hasta que se acaban. */
export function ruinTeller(random: Random): (island: string) => Ruin {
  let deck: string[] = [];
  return (island) => {
    if (!deck.length) deck = shuffled(RUIN_FACTS, random);
    return { name: `${pick(RUIN_KINDS, random)} de ${island}`, fact: deck.pop()! };
  };
}
