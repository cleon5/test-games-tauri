export const RESOURCES = ["esporas", "cultura", "ciencia"] as const;
export type Resource = (typeof RESOURCES)[number];
export const PATHS = ["pacifico", "guerrero", "cientifico"] as const;
export type Path = (typeof PATHS)[number];
export const CUP_IDS = ["cafe", "te", "chocolate", "mate"] as const;
export type CupId = (typeof CUP_IDS)[number];

/** Todo lo que se puede multiplicar. `rebaja` baja precios; `pago` es lo que dan tus intervenciones. */
export type Stat = Resource | "crecer" | "pago" | "rebaja";
export type Boost = Partial<Record<Stat, number>>;

/** Un latido es un año en la taza. */
export const PULSE_S = 30;
export const NEWS_S = [240, 360] as const;
export const SPOON_S = [1200, 1900] as const;
export const AWAY_CAP_S = 8 * 3600;

export const GROWTH = 0.0058;
/** Un brote pequeño corre mucho más: al principio cada latido tiene que verse. */
export const YOUNG = { until: 500, by: 7 };
/** Lo que da cada celda por segundo, según el nivel desde el que cuenta. */
export const YIELDS: Record<Resource, readonly (readonly [level: number, perSecond: number])[]> = {
  esporas: [[1, 0.03]],
  cultura: [[2, 0.02], [3, 0.05]],
  ciencia: [[4, 0.02], [5, 0.05]],
};

export interface Goal {
  cost: number;
  /** Parte de la taza que tiene que haber llegado a la era. */
  share: number;
}
export interface Era {
  name: string;
  /** Con la que se paga todo en esta era. */
  resource: Resource;
  goal: Goal;
}
export const ERAS: readonly Era[] = [
  { name: "Colonias", resource: "esporas", goal: { cost: 120_000, share: 0.2 } },
  { name: "Tribus", resource: "cultura", goal: { cost: 900_000, share: 0.3 } },
  { name: "Ciudades", resource: "cultura", goal: { cost: 60_000_000, share: 0.36 } },
  { name: "Industria", resource: "ciencia", goal: { cost: 9_000_000, share: 0.42 } },
  { name: "Cohetes", resource: "ciencia", goal: { cost: 900_000_000, share: 0.48 } },
];
export const LAST_ERA = ERAS.length;

export const PATH_INFO: Record<Path, { name: string; effect: string; boost: Boost }> = {
  pacifico: { name: "Pacífico", effect: "La mancha crece un 20 % más y la cultura sube un 30 %", boost: { crecer: 1.2, cultura: 1.3 } },
  guerrero: { name: "Guerrero", effect: "Un 50 % más de esporas y tus torpezas pagan un 30 % más", boost: { esporas: 1.5, pago: 1.3 } },
  cientifico: { name: "Científico", effect: "Un 30 % más de ciencia y todo cuesta un 12 % menos", boost: { ciencia: 1.3, rebaja: 0.88 } },
};

export interface Tech {
  id: string;
  era: number;
  name: string;
  joke: string;
  effect: string;
  boost: Boost;
  cost: number;
  /** Cuelga de la primera de su era. */
  root: boolean;
  /** Solo si la era empezó por este camino. */
  path?: Path;
}

const WORDS: Record<Stat, (by: number) => string> = {
  esporas: (by) => `Esporas ×${by}`,
  cultura: (by) => `Cultura ×${by}`,
  ciencia: (by) => `Ciencia ×${by}`,
  crecer: (by) => `La mancha crece ×${by}`,
  pago: (by) => `Tus torpezas pagan ×${by}`,
  rebaja: (by) => `Todo cuesta un ${Math.round((1 - by) * 100)} % menos`,
};
const describe = (boost: Boost) =>
  Object.entries(boost).map(([stat, by], i) => {
    const text = WORDS[stat as Stat](by).replace(".", ",");
    return i ? text.charAt(0).toLowerCase() + text.slice(1) : text;
  }).join(" y ");

type Row = [id: string, name: string, joke: string, boost: Boost, cost: number, path?: Path];
const ROWS: readonly (readonly Row[])[] = [
  [
    ["fondo", "Pegarse al fondo", "Nadie sabía hacer otra cosa.", { crecer: 1.3 }, 120],
    ["alas", "Esporas con alas", "Todavía no vuelan, pero ya presumen.", { esporas: 1.8 }, 900],
    ["reparto", "Reparto del azúcar", "Una para ti, dos para mí.", { crecer: 1.4 }, 5_000],
  ],
  [
    ["fuego", "Fuego mojado", "Se apaga. Se vuelve a inventar.", { cultura: 1.6 }, 400],
    ["pintura", "Pintura en la loza", "Un gigante con bata. Nadie sabe quién es.", { cultura: 1.8 }, 3_000],
    ["rueda", "La rueda, que flota", "Gira de maravilla y no lleva a ningún sitio.", { crecer: 1.4 }, 12_000],
    ["asamblea", "Asamblea de grumos", "Votan levantando lo que tengan.", { crecer: 1.25, cultura: 1.3 }, 8_000, "pacifico"],
    ["palillos", "Palillos afilados", "El enemigo también es blando.", { esporas: 2, pago: 1.3 }, 8_000, "guerrero"],
    ["siete", "Contar hasta siete", "El ocho se deja para la próxima era.", { rebaja: 0.85 }, 8_000, "cientifico"],
  ],
  [
    ["alcantarilla", "Alcantarillas", "Desaguan en la misma taza.", { cultura: 1.7 }, 40_000],
    ["catedral", "Catedral de la Cucharilla", "Tardaron cien años. Está torcida.", { cultura: 2 }, 180_000],
    ["alumbrado", "Alumbrado público", "Ahora se ve el moho.", { esporas: 2, crecer: 1.25 }, 600_000],
    ["tratado", "Tratado del Borde", "Todos ceden el sitio que nadie quería.", { cultura: 1.4, crecer: 1.25 }, 400_000, "pacifico"],
    ["muralla", "Muralla de posos", "Detiene invasiones y también el correo.", { esporas: 2.2, pago: 1.4 }, 400_000, "guerrero"],
    ["universidad", "Universidad del Asa", "La matrícula se paga en grumos.", { rebaja: 0.8 }, 400_000, "cientifico"],
  ],
  [
    ["vapor", "Máquina de vapor de café", "Funciona mejor antes de las once.", { ciencia: 1.7 }, 15_000],
    ["turno", "Turno de noche", "En la taza siempre es de noche.", { ciencia: 2 }, 80_000],
    ["refinado", "Azúcar refinado", "Dice «por favor» y «gracias».", { crecer: 1.5 }, 260_000],
    ["sindicato", "Sindicato de esporas", "Consiguen la siesta de ocho horas.", { crecer: 1.25, ciencia: 1.4 }, 180_000, "pacifico"],
    ["acorazado", "Acorazado Cruasán", "Temible hasta que se moja.", { ciencia: 1.4, pago: 1.5 }, 180_000, "guerrero"],
    ["cafeina", "Cafeína pura", "Terminan la tesis en una noche.", { ciencia: 1.8 }, 180_000, "cientifico"],
  ],
  [
    ["telescopio", "Telescopio", "Han visto la luz de la cocina.", { ciencia: 1.8 }, 1_500_000],
    ["traje", "Traje espacial de nata", "Hermético y delicioso.", { ciencia: 2 }, 7_000_000],
    ["descafeinado", "Combustible descafeinado", "No despega, pero duerme bien.", { crecer: 1.5 }, 18_000_000],
    ["carta", "Carta a los Otros Platos", "«Venimos en son de merienda».", { crecer: 1.25, ciencia: 1.4 }, 12_000_000, "pacifico"],
    ["misil", "Misil Magdalena", "Esponjoso al impacto.", { ciencia: 1.4, pago: 1.6 }, 12_000_000, "guerrero"],
    ["calculo", "Cálculo de la Cucharilla", "La órbita sale con decimales y con miedo.", { ciencia: 1.8 }, 12_000_000, "cientifico"],
  ],
];
export const TECHS: readonly Tech[] = ROWS.flatMap((rows, i) =>
  rows.map(([id, name, joke, boost, cost, path], at) => ({
    id, name, joke, boost, cost, era: i + 1, root: at === 0, effect: describe(boost), ...(path && { path }),
  })),
);

export const UPGRADES = {
  azucar: { name: "Azúcar", effect: "La mancha crece un 3 % más y da un 15 % más de esporas", cost: 10, growth: 1.55, boost: { esporas: 1.15 } as Boost, grow: 0.03 },
  vela: { name: "Temperatura", effect: "Más calor: un 20 % más de todo", cost: 150, growth: 2.6, boost: { esporas: 1.2, cultura: 1.2, ciencia: 1.2 } as Boost, grow: 0 },
} as const;
export type UpgradeId = keyof typeof UPGRADES;
export const UPGRADE_IDS = Object.keys(UPGRADES) as UpgradeId[];

/** Tus tres torpezas. `pays` son segundos de producción. */
export const ACTS = {
  gota: { name: "Gota de café", effect: "Moja un corro: ahí la mancha crece mucho más deprisa", max: 3, recharge: 40, pays: 12 },
  soplo: { name: "Soplar", effect: "Esparce lo que haya debajo y funda pueblos lejos", max: 2, recharge: 100, pays: 14 },
  galleta: { name: "Galleta", effect: "Se vuelve continente: lo que vive encima rinde el triple hasta que se deshace", max: 1, recharge: 420, pays: 45 },
} as const;
export type ActId = keyof typeof ACTS;
export const ACT_IDS = Object.keys(ACTS) as ActId[];

export const DROP = { radius: 10, hole: 1, wet: 5 };
export const BLOW = { towns: 3, near: 13, far: 30, radius: 1.2, reach: 7 };
export const COOKIE = { radius: 13 };
/** La cuchara avisa, remueve y se va. Espantarla paga; dejarla no quita nada. */
export const SPOON = { warns: 14, stirs: 6, pays: 150 };
export const PARTY = { seconds: 60, by: 2 };
export const WAR = { radius: 5, pays: 40 };

export interface Cup {
  name: string;
  /** «Año 12 después del Café». */
  after: string;
  rule: string;
  boost: Boost;
  /** Multiplica lo que tarda en volver cada torpeza. */
  recharge?: Partial<Record<ActId, number>>;
  sugar?: number;
  /** Hojas que ya flotan al empezar. */
  leaves?: number;
  /** Con nata, soplar no funda pueblos, pero paga más. */
  skin?: number;
  /** Cada cuántos segundos bebe alguien. */
  sip?: number;
}
export const CUPS: Record<CupId, Cup> = {
  cafe: { name: "Café", after: "del Café", rule: "Sin sorpresas: solo es café, y está frío.", boost: {} },
  te: { name: "Té", after: "del Té", rule: "Crece un 40 % más y con más cultura, pero da menos esporas. Ya flotan tres hojas.", boost: { crecer: 1.4, cultura: 1.4, esporas: 0.6 }, leaves: 3 },
  chocolate: { name: "Chocolate", after: "del Chocolate", rule: "Espeso: crece un 15 % menos, pero todo rinde el doble y el azúcar cuesta la mitad. Soplar rompe la nata: no funda pueblos y paga el triple.", boost: { crecer: 0.85, esporas: 2, cultura: 2, ciencia: 2 }, sugar: 0.5, skin: 3 },
  mate: { name: "Mate", after: "del Mate", rule: "Cada 4 minutos alguien da un sorbo: se lleva un trozo de mancha y paga un minuto entero. Las gotas vuelven el doble de rápido.", boost: {}, recharge: { gota: 0.5 }, sip: 240 },
};
export const SIP = { radius: 8, pays: 60, x: 66, y: 30 };

/** Los posos de cada leyenda se quedan para siempre. */
export const POSO = { produce: 0.08, grow: 0.025 };
export const upgradeCost = (id: UpgradeId, level: number): number => UPGRADES[id].cost * UPGRADES[id].growth ** level;
