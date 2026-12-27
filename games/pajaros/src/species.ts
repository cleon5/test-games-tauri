/** Las 60 especies: quiénes son, cuándo vienen y de qué color se pintan. */
export type Food = "semillas" | "fruta" | "nectar" | "gusanos";
export type Rarity = "comun" | "poco" | "raro" | "legendario";

export type Kind =
  | "song" | "slim" | "dove" | "hummer" | "swallow" | "pecker" | "parrot" | "toucan" | "trogon" | "jay" | "wren"
  | "quail" | "runner" | "raptor" | "gull" | "booby" | "duck" | "owl" | "flamingo" | "pelican"
  | "origami" | "cloud" | "moon" | "ghost" | "clock" | "serpent";

export type TailType = "plain" | "square" | "fork" | "fan" | "train" | "racket" | "up" | "bolt" | "flame";
export type BeakType =
  | "cone" | "thin" | "tiny" | "needle" | "stout" | "chisel" | "hook" | "toucan" | "curve" | "raptor" | "gull" | "dagger" | "flat";
export type CrestType = "peak" | "swept" | "topknot" | "spikes" | "tufts" | "flame" | "horns";

export interface Look {
  kind: Kind;
  size: number;
  body: string;
  wing: string;
  tail: string;
  beak: string;
  leg?: string;
  head?: string;
  belly?: string;
  breast?: string;
  throat?: string;
  cap?: string;
  mask?: string;
  cheek?: string;
  brow?: string;
  nape?: string;
  rump?: string;
  bars?: string;
  tips?: string;
  /** Pecas del vientre. */
  spots?: string;
  /** Rayas del vientre. */
  streaks?: string;
  eye?: string;
  ring?: string;
  /** Punta o segundo color del pico. */
  beak2?: string;
  crest?: [CrestType, string];
  tailType?: [TailType, number];
  beakType?: [BeakType, number];
  /** Lo que solo tiene esa especie. */
  extra?: "key" | "glass" | "alebrije" | "sparks" | "scales";
}

export interface Species {
  id: string;
  name: string;
  /** Nombre científico, o mote si no existe. */
  sci: string;
  page: number;
  rarity: Rarity;
  food: Food[];
  /** Solo viene entre estas horas; puede cruzar la medianoche. */
  hours?: [number, number];
  weekend?: boolean;
  storm?: boolean;
  /** Solo en los primeros minutos de cada hora. */
  onTheHour?: boolean;
  /** Pista mientras no la conoces. */
  hint: string;
  /** Lo que se lee al conocerla. */
  note: string;
  look: Look;
}

export const PAGES = [
  { name: "El barrio", bonus: "Las primeras vecinas" },
  { name: "El bosque", bonus: "Llegan del monte" },
  { name: "La selva", bonus: "Llegan del sur" },
  { name: "Desierto y costa", bonus: "Llegan del norte y del mar" },
  { name: "Las que nadie cree", bonus: "Nadie sabe de dónde llegan" },
] as const;
export const PER_PAGE = 12;

const DARK = "#26222b";

export const SPECIES: Species[] = [
  // --- 1. El barrio ---
  {
    id: "gorrion", name: "Gorrión", sci: "Passer domesticus", page: 1, rarity: "comun", food: ["semillas", "fruta"],
    hint: "Vive en todas las cuadras. Le bastan unas semillas.", note: "Vive casi siempre donde hay gente. Si hay migajas, hay gorriones.",
    look: { kind: "song", size: 0.95, body: "#b98d5f", belly: "#dcd0bb", head: "#8a5a3a", cap: "#7d7a78", throat: DARK, cheek: "#e9dfcc", wing: "#7e4f2f", bars: "#e9dfcc", tail: "#5f4030", beak: "#3b3533", leg: "#a77860" },
  },
  {
    id: "zanate", name: "Zanate", sci: "Quiscalus mexicanus", page: 1, rarity: "comun", food: ["semillas", "gusanos", "fruta"],
    hint: "Negro con brillo morado, y muy seguro de sí mismo.", note: "El macho brilla en azul y morado, y levanta el pico para presumir.",
    look: { kind: "slim", size: 1.12, body: "#2c2a4a", head: "#3d2c63", wing: "#1f2238", tail: "#23203a", beak: "#17151c", leg: "#17151c", eye: "#ffd84a", breast: "#33406e", tailType: ["fan", 27], beakType: ["stout", 10] },
  },
  {
    id: "tortolita", name: "Tortolita", sci: "Columbina inca", page: 1, rarity: "comun", food: ["semillas"],
    hint: "Pequeña, gris y con escamas dibujadas.", note: "Sus plumas parecen escamas. En invierno duermen apiladas unas sobre otras.",
    look: { kind: "dove", size: 0.85, body: "#c9b6a4", belly: "#e4d4c6", head: "#cdbdb0", wing: "#b19c8a", tail: "#8f7d70", beak: "#4a4245", leg: "#d0697a", eye: "#c23b32", extra: "scales", tailType: ["plain", 20] },
  },
  {
    id: "paloma", name: "Paloma", sci: "Columba livia", page: 1, rarity: "comun", food: ["semillas", "fruta"],
    hint: "La dueña de la plaza.", note: "Sabe volver a casa desde cientos de kilómetros. No siempre tiene prisa.",
    look: { kind: "dove", size: 1.1, body: "#8f9bb0", head: "#5a6680", breast: "#5f8d84", belly: "#a9b3c4", wing: "#a5b0c2", bars: "#363c4e", tail: "#4c5569", beak: "#3f3b45", leg: "#d4576b", eye: "#e8702f" },
  },
  {
    id: "golondrina", name: "Golondrina tijereta", sci: "Hirundo rustica", page: 1, rarity: "poco", food: ["gusanos"], hours: [6, 20],
    hint: "Cola de tijera. Solo caza bichos, y solo de día.", note: "Come volando. Cada año cruza el continente y vuelve al mismo techo.",
    look: { kind: "swallow", size: 0.95, body: "#27478c", belly: "#f1d7b5", throat: "#b0482c", cap: "#27478c", mask: "#1b3266", wing: "#1b3266", tail: "#1b3266", beak: DARK, leg: "#4a3a3a", tailType: ["fork", 25] },
  },
  {
    id: "pinzon", name: "Pinzón mexicano", sci: "Haemorhous mexicanus", page: 1, rarity: "comun", food: ["semillas", "fruta"],
    hint: "Pechito rojo, como si hubiera comido fresas.", note: "El rojo le viene de lo que come: cuanta más fruta, más encendido.",
    look: { kind: "song", size: 0.9, body: "#a08468", belly: "#e6dac7", streaks: "#8f7358", head: "#cf3f3c", breast: "#d75548", cheek: "#9c705c", wing: "#75604e", bars: "#d8c6ad", tail: "#665343", beak: "#7b6a5c", leg: "#7a5b4c" },
  },
  {
    id: "colibri", name: "Colibrí berilo", sci: "Saucerottia beryllina", page: 1, rarity: "poco", food: ["nectar"], hours: [6, 20],
    hint: "Verde y diminuto. Solo bebe néctar.", note: "Es de los pocos que pueden volar hacia atrás. Su corazón late cientos de veces por minuto.",
    look: { kind: "hummer", size: 0.95, body: "#2fa36b", head: "#38b878", belly: "#c39a6b", breast: "#4cc98a", wing: "#7d4a34", tail: "#8c4a3b", beak: DARK, beak2: "#cc4f3d" },
  },
  {
    id: "cardenal", name: "Cardenal rojo", sci: "Cardinalis cardinalis", page: 1, rarity: "poco", food: ["semillas"],
    hint: "Rojo entero, con copete y antifaz.", note: "La hembra también canta, algo poco común entre los pájaros del norte.",
    look: { kind: "jay", size: 1.0, body: "#d92b2b", head: "#e23431", mask: "#2a1a1c", belly: "#e8514a", wing: "#b02026", tail: "#a81f25", beak: "#f08a35", leg: "#6f4338", crest: ["peak", "#e23431"], beakType: ["cone", 7.5] },
  },
  {
    id: "cenzontle", name: "Cenzontle", sci: "Mimus polyglottos", page: 1, rarity: "poco", food: ["fruta", "gusanos"],
    hint: "El de las cuatrocientas voces. Fruta o gusanos.", note: "Su nombre náhuatl habla de cuatrocientas voces. Imita a otras aves y hasta alarmas.",
    look: { kind: "slim", size: 1.0, body: "#a7a5a6", belly: "#efece6", head: "#9d9b9d", wing: "#5b5a60", bars: "#ffffff", tail: "#45444a", beak: "#2f2c30", leg: "#4c464a", eye: "#e5b43a", tailType: ["plain", 23], beakType: ["thin", 8] },
  },
  {
    id: "mosquero", name: "Mosquero cardenal", sci: "Pyrocephalus rubinus", page: 1, rarity: "poco", food: ["gusanos"], hours: [6, 20],
    hint: "Una brasa con antifaz café. Come bichos.", note: "Sale del cable, atrapa un insecto en el aire y vuelve al mismo sitio.",
    look: { kind: "song", size: 0.88, body: "#5c4238", belly: "#f04a35", breast: "#f04a35", throat: "#f04a35", head: "#f4513a", mask: "#4d372f", wing: "#4d372f", tail: "#443029", beak: "#26201f", leg: "#2f2624", beakType: ["thin", 6] },
  },
  {
    id: "primavera", name: "Primavera", sci: "Turdus rufopalliatus", page: 1, rarity: "comun", food: ["fruta", "gusanos"],
    hint: "Capa canela y pico amarillo. Muy frutera.", note: "Solo vive en México de forma natural. Canta antes de que salga el sol.",
    look: { kind: "song", size: 1.08, body: "#8f9096", head: "#8a8c93", breast: "#c9773f", belly: "#dc9a62", wing: "#a5562f", tail: "#74757c", beak: "#f0b23a", leg: "#d2a05a", ring: "#f0b23a", beakType: ["thin", 7] },
  },
  {
    id: "tecolote", name: "Tecolote", sci: "Megascops kennicottii", page: 1, rarity: "raro", food: ["gusanos"], hours: [19, 6],
    hint: "De noche. Lo llaman los gusanos.", note: "De día se hace pasar por corteza de árbol. De noche te mira a ti.",
    look: { kind: "owl", size: 1.0, body: "#8d7b6c", belly: "#c9bba8", streaks: "#5b4a40", head: "#8a7767", cheek: "#d5c8b6", wing: "#6d5b4e", tail: "#6d5b4e", beak: "#b7a98c", eye: "#ffd23d", leg: "#c9bba8", crest: ["tufts", "#6d5b4e"] },
  },

  // --- 2. El bosque ---
  {
    id: "bellotero", name: "Carpintero bellotero", sci: "Melanerpes formicivorus", page: 2, rarity: "comun", food: ["semillas", "gusanos"],
    hint: "Cara de payaso y gorra roja.", note: "Guarda miles de bellotas en agujeros que hace uno por uno en el mismo árbol.",
    look: { kind: "pecker", size: 1.0, body: "#24242c", belly: "#f0ece2", streaks: "#24242c", head: "#24242c", cap: "#d9302e", cheek: "#f4e8bd", throat: "#24242c", wing: "#1c1c24", bars: "#ffffff", tail: "#1c1c24", beak: "#3a3a42", leg: "#6b6b70", eye: "#f6f2e4" },
  },
  {
    id: "chara", name: "Chara crestada", sci: "Cyanocitta stelleri", page: 2, rarity: "comun", food: ["semillas", "fruta"],
    hint: "Azul de noche con copete. Escandalosa.", note: "Imita el grito del gavilán para que las demás le dejen la comida.",
    look: { kind: "jay", size: 1.12, body: "#2f62b8", head: "#23304f", breast: "#27406f", brow: "#d9ecff", wing: "#2653a8", bars: "#17305f", tail: "#2450a2", beak: "#1c1c24", leg: "#1c1c24", crest: ["swept", "#23304f"], tailType: ["plain", 20], beakType: ["stout", 8] },
  },
  {
    id: "chipe", name: "Chipe rojo", sci: "Cardellina rubra", page: 2, rarity: "poco", food: ["gusanos"], hours: [6, 20],
    hint: "Bolita roja con orejera plateada.", note: "Solo existe en los bosques altos de México.",
    look: { kind: "song", size: 0.78, body: "#d8322f", belly: "#e24a40", cheek: "#dfe2e8", wing: "#9b2a2a", tail: "#8f2727", beak: "#6b4038", leg: "#8b5a50", beakType: ["thin", 5] },
  },
  {
    id: "dominico", name: "Jilguerito dominico", sci: "Spinus psaltria", page: 2, rarity: "comun", food: ["semillas"],
    hint: "Amarillo por abajo, negro por arriba. Semillas y ya.", note: "Mete trozos del canto de otras especies dentro del suyo.",
    look: { kind: "song", size: 0.78, body: "#3b4a30", belly: "#f6cd2f", breast: "#f8d63f", cap: "#20201f", throat: "#f6cd2f", wing: "#20201f", bars: "#ffffff", tail: "#20201f", beak: "#6d6560", leg: "#7b665b" },
  },
  {
    id: "clarin", name: "Clarín jilguero", sci: "Myadestes occidentalis", page: 2, rarity: "poco", food: ["fruta"], hours: [5, 12],
    hint: "Solo canta por la mañana. Le gusta la fruta.", note: "Su canto suena como una puerta de metal afinada. Se oye a lo lejos en la niebla.",
    look: { kind: "song", size: 1.0, body: "#9c9794", belly: "#c6c0ba", head: "#8f8a88", wing: "#a56f43", tail: "#6a6361", beak: "#4a4342", leg: "#6d5b55", ring: "#ffffff", tailType: ["plain", 18], beakType: ["thin", 5] },
  },
  {
    id: "magnifico", name: "Colibrí magnífico", sci: "Eugenes fulgens", page: 2, rarity: "poco", food: ["nectar"], hours: [6, 20],
    hint: "Corona morada, garganta verde. Néctar.", note: "Parece negro hasta que le da la luz. Entonces se enciende.",
    look: { kind: "hummer", size: 1.15, body: "#1f4a40", head: "#7a2fb0", throat: "#2ee08a", breast: "#16332d", belly: "#3b4b46", wing: "#3b3240", tail: "#20483b", beak: DARK },
  },
  {
    id: "trogon", name: "Trogón mexicano", sci: "Trogon mexicanus", page: 2, rarity: "raro", food: ["fruta"],
    hint: "Verde y rojo con collar blanco, como la bandera.", note: "Lleva los tres colores de la bandera y puede quedarse quieto muchísimo rato.",
    look: { kind: "trogon", size: 1.08, body: "#1f7a55", head: "#1c6a4a", belly: "#dd2f35", breast: "#ffffff", mask: "#1a2320", wing: "#7e8b8d", tail: "#18473a", tips: "#ffffff", beak: "#f3cf3e", leg: "#8d7466", ring: "#e4593a" },
  },
  {
    id: "saltapared", name: "Saltapared barranqueño", sci: "Catherpes mexicanus", page: 2, rarity: "comun", food: ["gusanos"],
    hint: "Colita parada y canto que baja la escalera.", note: "Su canto baja nota por nota, como si se cayera despacio por una barranca.",
    look: { kind: "wren", size: 0.85, body: "#a55f34", head: "#a1826a", throat: "#ffffff", breast: "#f4ebdf", belly: "#9c5226", spots: "#5b3018", wing: "#8d4e2a", tail: "#b7693a", beak: "#4b3c37", leg: "#4b3c37" },
  },
  {
    id: "pavito", name: "Pavito migratorio", sci: "Setophaga ruticilla", page: 2, rarity: "poco", food: ["gusanos"],
    hint: "Negro con brasas en las alas. Está de paso.", note: "Abre la cola de golpe para asustar a los insectos y hacerlos salir.",
    look: { kind: "song", size: 0.82, body: "#23232b", belly: "#f5efe6", breast: "#23232b", wing: "#1b1b22", bars: "#f58026", tail: "#f58026", beak: "#26242a", leg: "#26242a", tailType: ["fan", 15], beakType: ["thin", 5] },
  },
  {
    id: "calandria", name: "Calandria dorso rayado", sci: "Icterus pustulatus", page: 2, rarity: "poco", food: ["nectar", "fruta"],
    hint: "Naranja vivo. Néctar o fruta.", note: "Teje un nido colgante, como un calcetín largo atado a la rama.",
    look: { kind: "slim", size: 0.98, body: "#f5931e", head: "#fa8b1e", belly: "#fbb03b", throat: "#26201f", wing: "#26222b", bars: "#ffffff", tail: "#26222b", beak: "#4d5560", leg: "#5b6470", tailType: ["plain", 20], beakType: ["thin", 9] },
  },
  {
    id: "buho", name: "Búho cornudo", sci: "Bubo virginianus", page: 2, rarity: "raro", food: ["gusanos"], hours: [20, 6],
    hint: "Grande, con cuernos y de noche.", note: "Los cuernos son plumas. No oye con ellos, pero le quedan muy bien.",
    look: { kind: "owl", size: 1.28, body: "#86613f", belly: "#d6b98f", streaks: "#5a3b25", head: "#7c5736", cheek: "#cf8e4f", throat: "#ffffff", wing: "#5f4330", tail: "#5f4330", beak: "#2f2a2a", eye: "#ffc21f", leg: "#d6b98f", crest: ["tufts", "#4b3322"] },
  },
  {
    id: "serrana", name: "Cotorra serrana", sci: "Rhynchopsitta pachyrhyncha", page: 2, rarity: "raro", food: ["semillas"], weekend: true,
    hint: "Verde con frente roja. Baja el fin de semana.", note: "Vive en la sierra y come casi solo piñones. Está en peligro de extinción.",
    look: { kind: "parrot", size: 1.12, body: "#3c9a3e", head: "#47a944", cap: "#d42c2c", belly: "#58b34c", wing: "#2c7d36", bars: "#d42c2c", tail: "#246b33", beak: "#24222a", leg: "#5b5652", eye: "#f0b428", ring: "#f0d66a", tailType: ["plain", 24] },
  },

  // --- 3. La selva ---
  {
    id: "tucan", name: "Tucán pico canoa", sci: "Ramphastos sulfuratus", page: 3, rarity: "poco", food: ["fruta"],
    hint: "Más pico que pájaro.", note: "El pico es enorme pero casi hueco: pesa poco y le sirve para refrescarse.",
    look: { kind: "toucan", size: 1.18, body: "#1e1d25", head: "#1e1d25", throat: "#f9dc3c", breast: "#f9dc3c", belly: "#1e1d25", rump: "#d8302f", wing: "#16151c", tail: "#16151c", beak: "#8ccf3f", beak2: "#d63c3a", leg: "#5b8fd0", ring: "#7ec850" },
  },
  {
    id: "guacamaya", name: "Guacamaya roja", sci: "Ara macao", page: 3, rarity: "raro", food: ["fruta", "semillas"],
    hint: "Roja, amarilla y azul. Se oye antes de verse.", note: "Vuela en pareja, tan cerca una de otra que las alas casi se tocan.",
    look: { kind: "parrot", size: 1.35, body: "#dc2a2c", head: "#e2322f", cheek: "#f7efe4", belly: "#dc2a2c", wing: "#2866c9", bars: "#ffce2e", tail: "#c92328", tips: "#2866c9", beak: "#f1e6cf", beak2: "#26222b", leg: "#4c4648", eye: "#f8e27b", tailType: ["plain", 40] },
  },
  {
    id: "quetzal", name: "Quetzal", sci: "Pharomachrus mocinno", page: 3, rarity: "legendario", food: ["fruta"], hours: [5, 11],
    hint: "Al amanecer, con fruta. Hay que tener suerte.", note: "Las plumas de la cola miden más que él. Para los mexicas valían más que el oro.",
    look: { kind: "trogon", size: 1.18, body: "#0f9d6b", head: "#13ad77", belly: "#d8263a", breast: "#0f9d6b", wing: "#0c8a5e", bars: "#25d293", tail: "#12b57d", beak: "#f5cc3b", leg: "#6e6a50", crest: ["peak", "#19c287"], tailType: ["train", 62] },
  },
  {
    id: "momoto", name: "Momoto corona negra", sci: "Momotus lessonii", page: 3, rarity: "poco", food: ["gusanos", "fruta"],
    hint: "Mueve la cola como péndulo de reloj.", note: "Cuando ve peligro, balancea la cola de lado a lado: tic, tac.",
    look: { kind: "trogon", size: 1.1, body: "#5fa05a", head: "#2fa3b8", mask: "#1b1b22", cap: "#1b1b22", belly: "#b58b4c", breast: "#9ba256", wing: "#3a9b8c", tail: "#2a8fa8", beak: "#2a272c", leg: "#5b5254", eye: "#d23b2c", tailType: ["racket", 40], beakType: ["curve", 11] },
  },
  {
    id: "loro", name: "Loro cabeza amarilla", sci: "Amazona oratrix", page: 3, rarity: "comun", food: ["semillas", "fruta"],
    hint: "Verde con la cabeza de sol. Contesta.", note: "Aprende palabras con facilidad, y por eso lo atraparon tanto. Está en peligro.",
    look: { kind: "parrot", size: 1.12, body: "#3fa345", head: "#fbd53a", belly: "#5cb84f", wing: "#2f8a3d", bars: "#d8383a", tail: "#4fb048", beak: "#efe2c4", leg: "#a69a8c", eye: "#f29a2e", tailType: ["square", 13] },
  },
  {
    id: "perico", name: "Perico pecho sucio", sci: "Eupsittula nana", page: 3, rarity: "comun", food: ["fruta", "semillas"],
    hint: "Llega gritando. El pecho, color aceituna.", note: "Anida dentro de termiteros vivos. A las termitas no parece importarles.",
    look: { kind: "parrot", size: 0.92, body: "#55aa3f", head: "#4ba33c", breast: "#8d8a4a", belly: "#9a9a55", wing: "#3b8f45", bars: "#2f6fc0", tail: "#4a9d3f", beak: "#c9b9a0", leg: "#8d8478", eye: "#f2c43c", ring: "#ffffff", tailType: ["plain", 24] },
  },
  {
    id: "tangara", name: "Tángara azulgris", sci: "Thraupis episcopus", page: 3, rarity: "comun", food: ["fruta"],
    hint: "Azul de camisa lavada. Fruta.", note: "Casi siempre anda en pareja y discute por el mejor plátano.",
    look: { kind: "song", size: 0.95, body: "#8fb6d6", head: "#a4c5df", belly: "#a9cbe4", wing: "#3f7fc4", bars: "#74aee4", tail: "#3570b4", beak: "#3f434c", leg: "#4a4c55" },
  },
  {
    id: "mielero", name: "Mielero patas rojas", sci: "Cyanerpes cyaneus", page: 3, rarity: "poco", food: ["nectar"],
    hint: "Azul eléctrico, con calcetas rojas.", note: "Mete el pico curvo hasta el fondo de la flor. Las patas parecen pintadas.",
    look: { kind: "song", size: 0.82, body: "#2a49d1", head: "#2f55dc", cap: "#5fd8e6", mask: "#15162a", belly: "#2a49d1", wing: "#15162a", bars: "#f3d33b", tail: "#15162a", beak: "#1c1c24", leg: "#e8342f", beakType: ["curve", 11] },
  },
  {
    id: "canelo", name: "Colibrí canelo", sci: "Amazilia rutila", page: 3, rarity: "comun", food: ["nectar"],
    hint: "Pecho de canela y pico rojo.", note: "Defiende sus flores contra todos, aunque sean diez veces más grandes.",
    look: { kind: "hummer", size: 1.0, body: "#5c9a55", head: "#6ba85c", throat: "#c9743c", breast: "#cd7a40", belly: "#d28a52", wing: "#5b4238", tail: "#a14e2b", beak: "#d2412f", beak2: DARK },
  },
  {
    id: "oropendola", name: "Oropéndola", sci: "Psarocolius montezuma", page: 3, rarity: "poco", food: ["fruta", "nectar"],
    hint: "Cola amarilla. Canta de cabeza.", note: "Para cantar se cuelga boca abajo y hace un ruido como de agua en un tubo.",
    look: { kind: "slim", size: 1.28, body: "#6e2f22", head: "#26201f", cheek: "#a9d6e8", wing: "#5c2519", tail: "#f7cc2f", beak: "#2a272c", beak2: "#f08030", leg: "#26222b", tailType: ["plain", 25], beakType: ["dagger", 15] },
  },
  {
    id: "anteojos", name: "Búho de anteojos", sci: "Pulsatrix perspicillata", page: 3, rarity: "raro", food: ["gusanos"], hours: [20, 6],
    hint: "De noche, con lentes blancos.", note: "Las crías lo tienen al revés: cuerpo blanco y antifaz negro.",
    look: { kind: "owl", size: 1.2, body: "#4b3125", belly: "#f1d596", head: "#3f291f", cheek: "#3f291f", brow: "#ffffff", throat: "#ffffff", wing: "#3f291f", tail: "#3f291f", beak: "#e5d8a2", eye: "#ff9f1f", leg: "#f1d596" },
  },
  {
    id: "arasari", name: "Tucancillo collarejo", sci: "Pteroglossus torquatus", page: 3, rarity: "raro", food: ["fruta"], weekend: true,
    hint: "Primo flaco del tucán. Fines de semana.", note: "Duermen varios en el mismo hueco, con la cola doblada sobre la espalda.",
    look: { kind: "toucan", size: 1.0, body: "#1f3a30", head: "#1e1d25", breast: "#f6d13c", belly: "#f6d13c", streaks: "#c93230", rump: "#d8302f", wing: "#1f4a3a", tail: "#1b3b30", beak: "#efe3bf", beak2: "#26222b", leg: "#5f8f5a", ring: "#d8402f", eye: "#f7e07a", tailType: ["plain", 22], beakType: ["toucan", 18] },
  },

  // --- 4. Desierto y costa ---
  {
    id: "correcaminos", name: "Correcaminos", sci: "Geococcyx californianus", page: 4, rarity: "poco", food: ["gusanos"], hours: [6, 20],
    hint: "Prefiere el suelo, pero por gusanos se sube.", note: "Corre a unos 30 km/h y caza víboras de cascabel. No hace «bip bip».",
    look: { kind: "runner", size: 1.18, body: "#8a7358", belly: "#ece2cf", streaks: "#5c4a38", head: "#6b5642", cheek: "#5aa9d8", wing: "#5f4c3a", bars: "#e6d8bf", tail: "#3f4a4c", tips: "#ffffff", beak: "#3a3436", leg: "#7d8a98", eye: "#f0b83a", crest: ["spikes", "#4a3a2e"] },
  },
  {
    id: "matraca", name: "Matraca del desierto", sci: "Campylorhynchus brunneicapillus", page: 4, rarity: "comun", food: ["gusanos", "fruta"],
    hint: "Suena como coche que no arranca.", note: "Hace su nido entre las espinas de la choya, donde nadie se atreve a entrar.",
    look: { kind: "wren", size: 1.08, body: "#8c6a4c", cap: "#6b3f29", brow: "#ffffff", throat: "#f4ecdf", breast: "#f0e5d2", spots: "#33262a", belly: "#d9a870", wing: "#75573f", bars: "#f4ecdf", tail: "#6b523f", beak: "#5b5254", leg: "#8d7868", eye: "#c5472f", tailType: ["plain", 18] },
  },
  {
    id: "capulinero", name: "Capulinero negro", sci: "Phainopepla nitens", page: 4, rarity: "poco", food: ["fruta"],
    hint: "Negro, con copete despeinado y ojo rojo.", note: "Puede comer más de mil bayas de muérdago en un día.",
    look: { kind: "jay", size: 0.98, body: "#25252f", head: "#25252f", wing: "#1a1a22", bars: "#ffffff", tail: "#1a1a22", beak: "#1a1a22", leg: "#1a1a22", eye: "#e4322c", crest: ["spikes", "#25252f"], tailType: ["plain", 21], beakType: ["thin", 5] },
  },
  {
    id: "codorniz", name: "Codorniz chiquiri", sci: "Callipepla gambelii", page: 4, rarity: "comun", food: ["semillas"],
    hint: "Redonda y con una coma en la frente.", note: "Los polluelos corren detrás de la madre a las pocas horas de nacer.",
    look: { kind: "quail", size: 1.0, body: "#8b95a3", head: "#26222b", cap: "#a8482a", brow: "#ffffff", breast: "#97a2b0", belly: "#ecd9ab", spots: "#8a3b25", wing: "#7d6a5a", tail: "#75808e", beak: "#26222b", leg: "#6e675f", crest: ["topknot", "#26222b"], tailType: ["plain", 9] },
  },
  {
    id: "alasblancas", name: "Paloma alas blancas", sci: "Zenaida asiatica", page: 4, rarity: "comun", food: ["semillas", "nectar"],
    hint: "Una coma blanca en el ala y párpado azul.", note: "Lleva polen de un saguaro a otro mientras bebe de sus flores.",
    look: { kind: "dove", size: 1.02, body: "#b3947a", belly: "#c8b6a6", head: "#b7937a", wing: "#94785f", bars: "#ffffff", tail: "#7f6a58", beak: "#26222b", leg: "#d2414f", eye: "#f07a2c", ring: "#3f8fe0" },
  },
  {
    id: "violeta", name: "Colibrí cabeza violeta", sci: "Calypte costae", page: 4, rarity: "poco", food: ["nectar"], hours: [6, 20],
    hint: "Bigotes morados que se encienden al sol.", note: "Las plumas moradas del cuello le salen como bigotes.",
    look: { kind: "hummer", size: 0.92, body: "#5fa07a", head: "#8a35d6", throat: "#a042f0", breast: "#f0ece4", belly: "#d9ded0", wing: "#5b5560", tail: "#4f7a64", beak: DARK },
  },
  {
    id: "caracara", name: "Caracara", sci: "Caracara plancus", page: 4, rarity: "raro", food: ["gusanos"],
    hint: "Peinado de lado y cara naranja. Impone.", note: "Muchos creen que es el ave del escudo nacional, pero esa es el águila real.",
    look: { kind: "raptor", size: 1.22, body: "#2f2824", head: "#f2e8d8", cheek: "#ef7a2c", cap: "#211c1a", breast: "#e9dcc6", spots: "#4a3b33", belly: "#2f2824", wing: "#26201d", tail: "#efe4d2", tips: "#26201d", beak: "#a9c4d8", leg: "#f0b63a", crest: ["swept", "#211c1a"] },
  },
  {
    id: "flamenco", name: "Flamenco", sci: "Phoenicopterus ruber", page: 4, rarity: "raro", food: ["gusanos"], hours: [6, 20],
    hint: "Rosa, y en una sola pata.", note: "Nace gris. El rosa le sale de los camaroncitos y las algas que come.",
    look: { kind: "flamingo", size: 1.0, body: "#f7809a", wing: "#ee5a7c", tips: "#26222b", tail: "#ee5a7c", beak: "#f6e3da", beak2: "#26222b", leg: "#e8637f", eye: "#f8e27b" },
  },
  {
    id: "pelicano", name: "Pelícano café", sci: "Pelecanus occidentalis", page: 4, rarity: "poco", food: ["gusanos"],
    hint: "Trae bolsa propia.", note: "Se lanza de cabeza al mar desde veinte metros. Aquí el cable aguanta.",
    look: { kind: "pelican", size: 1.02, body: "#7d6a58", wing: "#665444", tail: "#665444", head: "#f7e7b2", nape: "#6b3a28", beak: "#c9b28a", beak2: "#7c6450", leg: "#3b3a40", eye: "#cfe4ee" },
  },
  {
    id: "gaviota", name: "Gaviota ploma", sci: "Larus heermanni", page: 4, rarity: "comun", food: ["fruta", "gusanos", "semillas"],
    hint: "Pico rojo. Come lo que haya.", note: "Casi todas las del mundo nacen en una sola isla del golfo de California.",
    look: { kind: "gull", size: 1.12, body: "#8b929c", head: "#f6f4ef", belly: "#a7aeb8", wing: "#5b626e", tips: "#23232b", tail: "#23232b", beak: "#dd3230", beak2: "#23232b", leg: "#26262e" },
  },
  {
    id: "llanero", name: "Tecolote llanero", sci: "Athene cunicularia", page: 4, rarity: "raro", food: ["gusanos"], hours: [18, 7],
    hint: "Patas largas y ceño fruncido. Al caer el sol.", note: "Vive en madrigueras bajo tierra. Si te acercas, sacude la cabeza.",
    look: { kind: "owl", size: 0.95, body: "#a07a55", belly: "#efe3cc", streaks: "#a07a55", head: "#96704c", cheek: "#e6d6ba", brow: "#ffffff", wing: "#86633f", tail: "#86633f", beak: "#d8cda4", eye: "#ffdf3a", leg: "#e6d6ba" },
  },
  {
    id: "bobo", name: "Bobo patas azules", sci: "Sula nebouxii", page: 4, rarity: "raro", food: ["gusanos", "fruta"], weekend: true,
    hint: "Viene a bailar el fin de semana.", note: "Para enamorar, levanta primero una pata azul y luego la otra. Despacio.",
    look: { kind: "booby", size: 1.18, body: "#f5f0e6", head: "#d3b893", streaks: "#a98a66", belly: "#ffffff", wing: "#6b4d38", tail: "#6b4d38", beak: "#6f8896", leg: "#2ba6e6", eye: "#f7dc62" },
  },

  // --- 5. Las que nadie cree ---
  {
    id: "origami", name: "Papelito", sci: "Hecho a mano", page: 5, rarity: "comun", food: ["semillas"],
    hint: "Tiene dobleces donde otros tienen plumas.", note: "Alguien dobló mil para pedir un deseo. Este se escapó.",
    look: { kind: "origami", size: 1.05, body: "#e8447c", belly: "#f77fa8", wing: "#c42d62", tail: "#ff9dbd", beak: "#c42d62", leg: "#8a2248" },
  },
  {
    id: "cuerda", name: "Pájaro de cuerda", sci: "Mod. 1954, hojalata", page: 5, rarity: "comun", food: ["semillas"],
    hint: "Si se para, dale vuelta a la llave.", note: "Canta siempre lo mismo y siempre un poquito más lento.",
    look: { kind: "song", size: 1.1, body: "#2a9d9b", belly: "#f3c13a", breast: "#f3c13a", wing: "#d6452f", bars: "#f3c13a", tail: "#1f6f7a", beak: "#e98b2a", leg: "#7c8088", eye: "#ffffff", extra: "key" },
  },
  {
    id: "vitral", name: "Vitralito", sci: "Capilla lateral", page: 5, rarity: "poco", food: ["fruta"], hours: [7, 19],
    hint: "Solo con sol: la luz lo atraviesa.", note: "Si se posa junto a la ventana, pinta la mesa de colores.",
    look: { kind: "dove", size: 1.0, body: "#3f7fd0", belly: "#f2b632", breast: "#e2493f", head: "#4bb79a", wing: "#8a52c9", bars: "#f2b632", tail: "#e2493f", beak: "#f2b632", leg: "#33313a", extra: "glass" },
  },
  {
    id: "alebrije", name: "Alebrije", sci: "Soñado en 1936", page: 5, rarity: "raro", food: ["fruta", "nectar"], weekend: true,
    hint: "Sale de un sueño, en fin de semana.", note: "Pedro Linares soñó con animales imposibles y los hizo de cartón. Este voló.",
    look: { kind: "parrot", size: 1.2, body: "#e8347e", head: "#25b3a7", belly: "#f7a823", wing: "#6a3fc4", bars: "#9be23c", tail: "#f7a823", tips: "#e8347e", beak: "#f7e03c", leg: "#25b3a7", eye: "#f7e03c", crest: ["horns", "#f7e03c"], extra: "alebrije", tailType: ["fan", 28] },
  },
  {
    id: "nube", name: "Nubecilla", sci: "Cumulus pequeñus", page: 5, rarity: "raro", food: ["nectar", "fruta"], storm: true,
    hint: "Se desprende de la tormenta.", note: "Si la aprietas, llueve. No la aprietes.",
    look: { kind: "cloud", size: 1.05, body: "#eef4fb", belly: "#c5d6ea", wing: "#d7e4f3", tail: "#c5d6ea", beak: "#f2a63a", leg: "#8fa6c0" },
  },
  {
    id: "patito", name: "Patito de hule", sci: "Tina de baño", page: 5, rarity: "poco", food: ["semillas", "gusanos"], storm: true,
    hint: "Flota. Aparece cuando llueve.", note: "Se cayó de un barco en 1992 y desde entonces viaja solo.",
    look: { kind: "duck", size: 1.05, body: "#ffd32e", head: "#ffd93f", belly: "#ffe06a", wing: "#f7be1c", tail: "#f7be1c", beak: "#f2742b", leg: "#f2742b" },
  },
  {
    id: "lunar", name: "Pájaro luna", sci: "Cuarto creciente", page: 5, rarity: "raro", food: ["nectar"], hours: [19, 6],
    hint: "De noche, y bebe néctar.", note: "Cuando no está en el cable, fíjate: tampoco está en el cielo.",
    look: { kind: "moon", size: 1.1, body: "#fdf0b8", belly: "#e8d58a", wing: "#cdbdf0", tail: "#cdbdf0", beak: "#f2b13a", leg: "#a996dc" },
  },
  {
    id: "fantasma", name: "Pájaro fantasma", sci: "Ya no se sabe", page: 5, rarity: "raro", food: ["gusanos"], hours: [22, 5],
    hint: "Muy noche. Los gusanos lo atraviesan.", note: "Pide comida por costumbre.",
    look: { kind: "ghost", size: 1.1, body: "#e9ecfb", belly: "#c9cff0", wing: "#d7dbf6", tail: "#c9cff0", beak: "#8d93c8", leg: "#c9cff0" },
  },
  {
    id: "cucu", name: "Cucú", sci: "Selva Negra, 1890", page: 5, rarity: "raro", food: ["semillas", "gusanos"], onTheHour: true,
    hint: "Puntual: solo con la hora en punto.", note: "Trae su casa. Dice la hora aunque no le preguntes.",
    look: { kind: "clock", size: 1.1, body: "#8a4f2a", belly: "#f6ead0", wing: "#3f7d4a", tail: "#c79a3a", beak: "#f2a63a", leg: "#c79a3a", head: "#4aa3d8" },
  },
  {
    id: "trueno", name: "Ave del trueno", sci: "120 decibeles", page: 5, rarity: "raro", food: ["gusanos"], storm: true,
    hint: "Llega con el relámpago.", note: "No hace ruido al aletear. El ruido llega después.",
    look: { kind: "raptor", size: 1.28, body: "#3a3f78", head: "#4a50a0", breast: "#5a62bc", belly: "#3a3f78", wing: "#2a2e5c", bars: "#ffe03a", tail: "#ffe03a", beak: "#ffe03a", leg: "#ffe03a", eye: "#ffe03a", crest: ["swept", "#ffe03a"], tailType: ["bolt", 26], extra: "sparks" },
  },
  {
    id: "fenix", name: "Fénix", sci: "Otra vez", page: 5, rarity: "legendario", food: ["nectar", "fruta"], hours: [5, 9],
    hint: "Nace con el sol. Néctar o fruta.", note: "Tiene la misma edad que ayer.",
    look: { kind: "trogon", size: 1.28, body: "#f2542d", head: "#f7842d", breast: "#f7a62d", belly: "#ffd23f", wing: "#d93a2a", bars: "#ffd23f", tail: "#f7842d", beak: "#ffd23f", leg: "#a8322a", crest: ["flame", "#ffd23f"], tailType: ["flame", 46], extra: "sparks" },
  },
  {
    id: "serpiente", name: "Serpiente emplumada", sci: "Quetzalcóatl, chiquito", page: 5, rarity: "legendario", food: ["fruta", "gusanos"],
    hint: "Se enrosca en el cable. Prometió volver.", note: "Prometió regresar. No dijo de qué tamaño.",
    look: { kind: "serpent", size: 1.2, body: "#16a37a", belly: "#f3cf45", wing: "#dd3a4a", tail: "#2bc79a", beak: "#f3cf45", leg: "#16a37a", head: "#1cb98b", crest: ["flame", "#dd3a4a"] },
  },
];

export const byId = new Map(SPECIES.map((s) => [s.id, s]));

/** Trae cartas; no está en el álbum. */
export const MESSENGER: Species = {
  id: "mensajera", name: "Paloma mensajera", sci: "Correo aéreo", page: 0, rarity: "comun", food: [],
  hint: "", note: "Trae una carta para ti.",
  look: { kind: "dove", size: 1.12, body: "#f4efe4", head: "#fbf7ee", belly: "#ffffff", breast: "#f4efe4", wing: "#dcd4c4", bars: "#3a6fb8", tail: "#d2c9b8", beak: "#e7a24b", leg: "#d4576b", eye: "#26222b", cap: "#3a6fb8" },
};
