import { CUPS, ERAS, type CupId, type Path } from "./balance.ts";

/** Lo que una crónica hace en la taza, además de contarse. */
export type Effect = "guerra" | "fiesta" | "brote";

interface Template {
  text: string;
  /** Desde y hasta qué era puede salir. */
  eras?: readonly [from: number, to: number];
  path?: Path;
  cup?: CupId;
  effect?: Effect;
}

/** Quién vive en la taza. Los nombres salen al empezarla y ya no cambian. */
export interface Cast {
  towns: string[];
  leaders: string[];
}

const TOWNS = [
  "la colonia del borde", "Villa Poso", "Nueva Espuma", "San Grumo", "Costa Nata", "el valle del Asa",
  "Puerto Cucharilla", "Poso Hondo", "la marca del pintalabios", "Santa Borra", "Villamoho", "Grumópolis",
];
const LEADERS = [
  "la doctora Levadura", "fray Hongo", "la generala Nata", "el profesor Grumo", "doña Espora",
  "el capitán Poso", "la abuela Borra", "Moho el Joven", "la poeta Lúa Micelio", "don Requemado",
];

/** {a} y {b} son pueblos; {l}, alguien con mando. Sin adjetivos que concuerden con ellos. */
export const TEMPLATES: readonly Template[] = [
  { text: "{a} declara la guerra a la cuchara. La cuchara no se da por enterada.", eras: [1, 3], effect: "guerra" },
  { text: "{a} cumple un día y ya reclama el fondo entero.", eras: [1, 1] },
  { text: "{a} y {b} se tocan. Cada parte dice que empezó la otra.", eras: [1, 2] },
  { text: "Primer debate de la historia: ¿hay vida fuera de la taza?", eras: [1, 1] },
  { text: "Una espora jura haber visto el asa. Nadie la cree.", eras: [1, 1] },
  { text: "{a} intenta mudarse. Tarda un año en recorrer un milímetro.", eras: [1, 1] },
  { text: "Primera ley de {a}: no comerse a los vecinos antes de la cena.", eras: [1, 2] },
  { text: "Cae un grano de azúcar en {a}. Se suspenden todas las obligaciones.", eras: [1, 2], effect: "brote" },
  { text: "{l} descubre que el fondo está abajo. Se funda una escuela.", eras: [1, 2], effect: "brote" },
  { text: "{a} organiza la primera fiesta. Asisten nueve mil y nadie se mueve.", eras: [1, 1], effect: "fiesta" },

  { text: "{l} inventa el fuego. Se moja. Lo vuelve a inventar.", eras: [2, 2] },
  { text: "{a} adora a la Cuchara. {b} adora al Tenedor y nadie les habla.", eras: [2, 3] },
  { text: "{a} cambia tres grumos por una canción. La canción sale perdiendo.", eras: [2, 2] },
  { text: "{l} cuenta las estrellas: hay una, y es la luz del horno.", eras: [2, 3] },
  { text: "En {a} pintan un gigante con bata y ojeras. Los sabios callan.", eras: [2, 2] },
  { text: "Danza de la lluvia en {a}. Llueve café. Nadie sabe cómo pararla.", eras: [2, 2], effect: "brote" },
  { text: "{a} celebra el Día de la Mancha. Dura una semana.", eras: [2, 3], effect: "fiesta" },
  { text: "Los de {b} cruzan a {a} en una miga. Los reciben con otra miga.", eras: [2, 3] },
  { text: "{l} exige tributo a {b}: dos cristales de azúcar y una disculpa.", eras: [2, 3], effect: "guerra" },

  { text: "{a} inaugura su primer atasco. Acuden las autoridades, tarde.", eras: [3, 4] },
  { text: "Sube el alquiler en el borde: tiene vistas al mantel.", eras: [3, 5] },
  { text: "{l} promete acabar con la humedad. Gana por mayoría absoluta.", eras: [3, 5] },
  { text: "En {a} construyen una torre para tocar el borde. Se cae el presupuesto.", eras: [3, 3] },
  { text: "Prohibido nadar en el centro: «ahí está muy cargado».", eras: [3, 4] },
  { text: "Abre la primera cafetería de {a}. Sirven suelo.", eras: [3, 4] },
  { text: "{a} estrena alcaldía y {b} estrena envidia.", eras: [3, 4] },
  { text: "Carnaval en {a}: todos se disfrazan de levadura.", eras: [3, 5], effect: "fiesta" },
  { text: "{b} corta el paso del azúcar a {a}. Habrá consecuencias amargas.", eras: [3, 4], effect: "guerra" },
  { text: "{l} publica un mapa del mundo. Es un círculo y está vendidísimo.", eras: [3, 3] },

  { text: "La fábrica de {a} produce vapor. Falta decidir para qué.", eras: [4, 4] },
  { text: "{l} patenta la cucharilla mecánica. Cunde el pánico.", eras: [4, 5] },
  { text: "Huelga en {a}: piden ocho horas y menos cafeína.", eras: [4, 5] },
  { text: "El tren de {a} a {b} llega puntual. Se abre una investigación.", eras: [4, 5] },
  { text: "Niebla en {a}. Los expertos culpan al café, que está delante.", eras: [4, 5] },
  { text: "Exposición Universal en {a}. Lo más visitado, una servilleta.", eras: [4, 5], effect: "fiesta" },
  { text: "{l} electrifica {b}. Ahora se ve lo que hay y piden apagarlo.", eras: [4, 4], effect: "brote" },
  { text: "{a} bloquea el puerto de {b} con un churro.", eras: [4, 5], effect: "guerra" },

  { text: "Un satélite confirma que la taza es redonda. Hay manifestaciones.", eras: [5, 5] },
  { text: "{l} pisa el asa: «Es un pequeño paso para un grumo».", eras: [5, 5] },
  { text: "Reciben una señal de otra taza. Dice «lávame».", eras: [5, 5] },
  { text: "{a} y {b} compiten por llegar primero al azucarero.", eras: [5, 5] },
  { text: "Turismo espacial: tres días en el platillo, desayuno incluido.", eras: [5, 5] },
  { text: "El telescopio de {a} encuentra una mosca. Se reescribe la física.", eras: [5, 5] },
  { text: "{l} propone colonizar el microondas. Se le agradecen los servicios.", eras: [5, 5] },

  { text: "{a} y {b} firman la paz. No estaban en guerra, pero por si acaso.", path: "pacifico" },
  { text: "{a} regala un puente a {b}. No hay río. Lloran igual.", path: "pacifico", effect: "fiesta" },
  { text: "Cumbre de {a}: acuerdan estar de acuerdo y luego meriendan.", path: "pacifico" },
  { text: "{a} invade {b} por un malentendido con la merienda.", path: "guerrero", effect: "guerra" },
  { text: "{l} conquista un sitio que ya era suyo. Desfile a las cinco.", path: "guerrero", effect: "guerra" },
  { text: "{b} se rinde antes de que nadie ataque. {a} se ofende.", path: "guerrero" },
  { text: "{l} demuestra que el café no es infinito. Le retiran la beca.", path: "cientifico" },
  { text: "{a} mide la taza: tres mil {a}s de ancho. Buscan otra unidad.", path: "cientifico" },
  { text: "Explota el laboratorio de {b}. «Resultados muy prometedores».", path: "cientifico", effect: "brote" },

  { text: "Aparece una hoja de té cerca de {a}. Ya tiene tres propietarios.", cup: "te" },
  { text: "{l} lee el futuro en los posos. El futuro pide un poco de limón.", cup: "te" },
  { text: "La nata tapa {a}. Se declara festivo hasta nuevo aviso.", cup: "chocolate", effect: "fiesta" },
  { text: "{l} se hunde en el espeso y sale tres años después, más dulce.", cup: "chocolate" },
  { text: "{a} pide explicaciones al cielo por el último sorbo.", cup: "mate" },
  { text: "{l} predica que la Bombilla da y la Bombilla quita.", cup: "mate" },
];

/** Las que salen porque ha pasado algo. */
export const STORIES = {
  nace: ["Alguien olvida la taza en la mesa. En el fondo, algo dice «hola»."],
  gota: [
    "Llueve café en {a}. Se agradece, aunque nadie lo había pedido.",
    "Un diluvio se lleva el ayuntamiento de {a}. Queda más sitio.",
    "Gota gigante en {b}. {l} la declara patrimonio.",
  ],
  soplo: [
    "Un huracán con olor a menta cruza {a} y funda cuatro pueblos.",
    "Vuelan esporas, tejados y la peluca de {l}.",
    "El Viento habla. Dice «fffff». Surgen dos religiones.",
  ],
  nata: ["Se rompe la nata sobre {a}. Debajo había gente."],
  galletaPrimera: ["¡Tierra! {l} descubre la Galleta y le pone su nombre."],
  galleta: [
    "Aparece otro continente. Este cruje.",
    "Cae tierra firme al lado de {a}. Sube el precio de lo mojado.",
  ],
  miga: ["El continente se ablanda y se hunde. {l} recomienda habérselo comido."],
  cucharaViene: ["Se acerca la Cucharada Misteriosa. {a} esconde la vajilla."],
  cucharaRemueve: ["La Cuchara remueve el mundo. {a} amanece donde estaba {b}."],
  cucharaHuye: ["¡La Cuchara se retira! {l} se atribuye el mérito."],
  sorbo: ["Alguien da un sorbo. Falta un barrio de {a}."],
  pacifico: ["{l} entierra el hacha. Después olvida dónde, y es un problema."],
  guerrero: ["{l} desentierra el hacha. No era un hacha, pero ya está todo el mundo gritando."],
  cientifico: ["{l} pregunta «¿por qué?» y ya no hay quien pare la reunión."],
  listo: ["El cohete está listo. {l} pregunta quién se ha dejado la luz encendida."],
} as const;
export type StoryId = keyof typeof STORIES;

const any = <T>(list: readonly T[], random: () => number): T => list[Math.floor(random() * list.length)]!;

function some<T>(list: readonly T[], count: number, random: () => number): T[] {
  const left = [...list];
  return Array.from({ length: count }, () => left.splice(Math.floor(random() * left.length), 1)[0]!);
}

export const newCast = (random: () => number): Cast => ({ towns: some(TOWNS, 5, random), leaders: some(LEADERS, 3, random) });

/** Rellena los huecos, contrae «de el» y «a el», y pone mayúscula tras cada punto. */
export function fill(text: string, cast: Cast, random: () => number): string {
  const [a, b] = some(cast.towns, 2, random) as [string, string];
  const names: Record<string, string> = { a, b, l: any(cast.leaders, random) };
  return text
    .replace(/\{([abl])\}/g, (_, key: string) => names[key]!)
    .replace(/\b(de|a) el /g, (_, word: string) => (word === "de" ? "del " : "al "))
    .replace(/(^|[.!?»]\s+|: «|«|¡|¿)(\p{Ll})/gu, (whole, before: string, letter: string) =>
      before === "" || /^[.!?]/.test(before) ? before + letter.toUpperCase() : whole);
}

export const tell = (id: StoryId, cast: Cast, random: () => number): string => fill(any(STORIES[id], random), cast, random);

export interface Moment {
  era: number;
  path: Path | null;
  cup: CupId;
}

/** Una crónica que encaje con el momento y no esté entre las últimas. */
export function chronicle(moment: Moment, cast: Cast, recent: readonly number[], random: () => number) {
  const fits = TEMPLATES.map((t, index) => ({ ...t, index })).filter(
    (t) =>
      (!t.eras || (moment.era >= t.eras[0] && moment.era <= t.eras[1])) &&
      (!t.path || t.path === moment.path) &&
      (!t.cup || t.cup === moment.cup),
  );
  const fresh = fits.filter((t) => !recent.includes(t.index));
  const { index, text, effect } = any(fresh.length ? fresh : fits, random);
  return { index, text: fill(text, cast, random), effect };
}

export const eraStory = (era: number): string =>
  [
    "",
    "",
    "Empieza la Era de las Tribus. Alguien ha encendido algo y ahora todos quieren uno.",
    "Empieza la Era de las Ciudades. Se inventan la plaza, la queja y la plaza para quejarse.",
    "Empieza la Era de la Industria. El humo es progreso, dice el dueño del humo.",
    "Empieza la Era de los Cohetes. Por primera vez, alguien mira hacia arriba y ve la tapa del azucarero.",
  ][era] ?? "";

/** Cómo quedará en la memoria una civilización. */
export function legendOf(paths: readonly Path[], cast: Cast, cup: CupId): { name: string; fate: string } {
  const times = (path: Path) => paths.filter((p) => p === path).length;
  const top = (["pacifico", "guerrero", "cientifico"] as const).find((p) => times(p) * 2 > paths.length);
  const kind = top ? { pacifico: "La Mancomunidad", guerrero: "El Imperio", cientifico: "La Academia" }[top] : "La Confederación";
  const last = paths.at(-1) ?? "pacifico";
  const fate = {
    pacifico: "Se fue despidiéndose de cada azulejo.",
    guerrero: "Se fue a conquistar el fregadero.",
    cientifico: "Se fue a medir la cocina y no ha vuelto con el dato.",
  }[last];
  const town = cast.towns[0]!;
  return { name: `${kind} de ${town} (${CUPS[cup].name})`.replace(" de el ", " del "), fate };
}

export const eraName = (era: number): string => ERAS[era - 1]!.name;
