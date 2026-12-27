/** Quién viene, qué quiere y con qué se hace. Solo datos. */

export const WHO_IDS = ["rem", "bru", "eva", "con", "cic", "fal", "mom", "sir", "lob"] as const;
export type WhoId = (typeof WHO_IDS)[number];

export const ING_IDS = ["cuerno", "semillas", "seta", "pluma", "guindilla", "escarcha", "polilla", "mandragora"] as const;
export type IngId = (typeof ING_IDS)[number];
export type Form = "entero" | "polvo" | "esencia";
export interface Item {
  id: IngId;
  form: Form;
}
export const INGREDIENTS: Readonly<Record<IngId, { name: string; color: string }>> = {
  cuerno: { name: "Cuerno", color: "#e6cf98" },
  semillas: { name: "Semillas saltarinas", color: "#e08a28" },
  seta: { name: "Seta", color: "#2aa5a0" },
  pluma: { name: "Pluma", color: "#9fcdf0" },
  guindilla: { name: "Guindilla", color: "#e0353a" },
  escarcha: { name: "Escarcha", color: "#cdeefa" },
  polilla: { name: "Polilla", color: "#b7a0dc" },
  mandragora: { name: "Mandrágora", color: "#c08a4e" },
};
/** Golpes de mortero. Lo que está aquí solo entra al caldero molido. */
export const GRIND: Readonly<Partial<Record<IngId, number>>> = { cuerno: 4, semillas: 3 };
/** Lo que se puede destilar, y cuántas vueltas pide. */
export const STILL: Readonly<Partial<Record<IngId, number>>> = { guindilla: 3, escarcha: 3 };

export const POTION_IDS = ["descroa", "fuego", "estiron", "brote", "cuerpo", "sopor", "levedad", "encoge", "voz", "invisible"] as const;
export type PotionId = (typeof POTION_IDS)[number] | "mejunje";
export type Band = "low" | "high";
export interface Potion {
  name: string;
  color: string;
  shape: 0 | 1 | 2;
  band: Band;
  need: readonly Item[];
  /** Lo que dice quien se la bebe sin haberla pedido, y si salió fuerte. */
  wrong: string;
  over: string;
}
const raw = (id: IngId): Item => ({ id, form: "entero" });
const dust = (id: IngId): Item => ({ id, form: "polvo" });
const essence = (id: IngId): Item => ({ id, form: "esencia" });
export const POTIONS: Readonly<Record<PotionId, Potion>> = {
  descroa: { name: "Quitasapos", color: "#86cf45", shape: 0, band: "low", need: [raw("seta"), raw("pluma")], wrong: "Croac. Digo… croac.", over: "¡Ni un croac más en mi vida!" },
  fuego: { name: "Fuego manso", color: "#f2622c", shape: 2, band: "high", need: [raw("guindilla"), dust("cuerno")], wrong: "¡Hip! ¡Fuego! ¡Hip!", over: "¡Manso, he dicho! ¡MANSO!" },
  estiron: { name: "Estirón", color: "#f4bb2e", shape: 1, band: "high", need: [dust("semillas"), raw("mandragora")], wrong: "Uy. Qué vistas.", over: "¡Aquí arriba ya es de noche!" },
  brote: { name: "Flor de un rato", color: "#ff8fc0", shape: 0, band: "low", need: [dust("semillas"), raw("seta")], wrong: "¿Qué me está creciendo?", over: "¡Que alguien traiga una regadera!" },
  cuerpo: { name: "Bulto", color: "#a65fc4", shape: 2, band: "high", need: [dust("cuerno"), raw("seta"), raw("polilla")], wrong: "Me aprieta todo.", over: "¡No quepo en mí!" },
  sopor: { name: "Siestón", color: "#4b62c4", shape: 1, band: "low", need: [raw("mandragora"), raw("escarcha")], wrong: "Zzz… ¿qué?… zzz.", over: "Zzz… hasta marzo… zzz." },
  levedad: { name: "Despegue", color: "#8adcf2", shape: 1, band: "high", need: [raw("pluma"), raw("escarcha"), raw("polilla")], wrong: "¿Alguien me ata a algo?", over: "¡Adiós! ¡Escribiré!" },
  encoge: { name: "Talla mini", color: "#c22f4e", shape: 0, band: "low", need: [raw("guindilla"), raw("seta"), raw("escarcha")], wrong: "¿Por qué habéis crecido todos?", over: "¡No me piséis!" },
  voz: { name: "Gallo fino", color: "#1fc7b0", shape: 2, band: "low", need: [essence("guindilla"), raw("pluma")], wrong: "¡Laaa! Perdón. ¡LAAA!", over: "¡LAAAA! ¡NO PUEDO PARAAAR!" },
  invisible: { name: "Aquí no hay nadie", color: "#e9e3ff", shape: 1, band: "high", need: [essence("escarcha"), raw("polilla")], wrong: "¿Hola? ¿Dónde estoy?", over: "¡He perdido hasta la ropa!" },
  mejunje: { name: "Mejunje", color: "#9a8a5e", shape: 0, band: "high", need: [], wrong: "¡Hip! Veo lunares.", over: "¡Hip! ¡Hip! ¡Los lunares me ven a mí!" },
};

export const ART_IDS = ["vela", "amuleto", "ovillo", "escoba"] as const;
export type ArtId = (typeof ART_IDS)[number];
export type SignId = "luna" | "ojo" | "espiral" | "rayo";
export const ARTICLES: Readonly<Record<ArtId, { name: string; sign: SignId; wrong: string }>> = {
  vela: { name: "Vela que alumbra oscuro", sign: "luna", wrong: "¿Quién ha apagado?" },
  amuleto: { name: "Mal de ojo, pero al revés", sign: "ojo", wrong: "No puedo dejar de mirar." },
  ovillo: { name: "Ovillo que no se acaba", sign: "espiral", wrong: "¿Y yo qué hago con tanto hilo?" },
  escoba: { name: "Escoba que barre sola", sign: "rayo", wrong: "¡Que se escapa!" },
};
export type ProductId = PotionId | ArtId;
export const isArticle = (id: ProductId): id is ArtId => (ART_IDS as readonly string[]).includes(id);
export const productName = (id: ProductId): string => (isArticle(id) ? ARTICLES[id] : POTIONS[id]).name;

export interface Order {
  want: ProductId;
  /** A quién se lo da: el sapo o el yerno. */
  extra?: "frog" | "son";
  say: string;
  good: string;
  /** Lo que se cuenta al cerrar: si acertaste, si salió fuerte y si se fue sin nada. */
  news: string;
  over?: string;
  none: string;
}
export const ORDERS: Readonly<Record<WhoId, readonly [Order, Order]>> = {
  rem: [
    { want: "descroa", extra: "frog", say: "Mi yerno croa desde el martes. Y canta mejor que antes.", good: "Con lo calladito que estaba.", news: "El yerno de doña Remedios ya habla. Ella busca cómo apagarlo.", over: "El yerno ya no croa: declama. Lleva tres horas.", none: "El yerno sigue croando. Lo ha fichado un coro." },
    { want: "sopor", extra: "son", say: "Me lo devolviste hablando. No ha parado desde entonces.", good: "Qué silencio. Te debo la vida.", news: "El yerno duerme. Las vecinas han puesto sillas para mirarlo.", over: "El yerno dormirá hasta marzo. Ya le tienden ropa encima.", none: "El yerno sigue hablando. Va por su segunda mudanza." },
  ],
  bru: [
    { want: "estiron", say: "Mi hermano me saca un palmo. Arréglalo.", good: "¡Bruno ve su casa desde aquí!", news: "Bruno ya le saca un palmo a su hermano. Se pegan igual, pero más arriba.", over: "Bruno no cabe en el pueblo. Lo usan de faro.", none: "El hermano de Bruno sigue mirándolo desde arriba." },
    { want: "brote", say: "Bruno tiene una cita. Y huele a Bruno.", good: "Huelo a primavera. Qué asco. Perfecto.", news: "La cita de Bruno fue bien: a ella le gustan las margaritas. Se comió tres.", over: "A Bruno lo regaron dos veces de camino a su cita.", none: "Bruno fue a la cita oliendo a Bruno." },
  ],
  eva: [
    { want: "cuerpo", say: "Doscientos años y nadie me ha visto el bigote.", good: "¡Tengo barriga! ¡Por fin tengo barriga!", news: "Don Evaristo ha ido al barbero por primera vez en dos siglos.", over: "Don Evaristo pesa tanto que se coló en el sótano.", none: "Don Evaristo sigue sin que nadie le vea el bigote." },
    { want: "fuego", say: "Tengo frío. Bueno, soy el frío.", good: "¡Ay, qué calorcito! Soy un brasero.", news: "En la casa encantada ya no pasan frío. Les han subido el alquiler.", over: "Don Evaristo echa vapor. Lo tienen planchando.", none: "Don Evaristo volvió a meterse en una nevera." },
  ],
  con: [
    { want: "vela", say: "No pego ojo. De día entra una luz horrible.", good: "Negro como mi café. Buenas noches.", news: "El conde durmió ocho siglos. Perdón: horas.", none: "El conde lleva gafas de sol y no quiere hablar de ello." },
    { want: "levedad", say: "Volar, vuelo. Lo que me cuesta es despegar.", good: "¡Sin carrerilla! ¡Sin saltitos!", news: "El conde despegó a la primera. De aterrizar no se habló.", over: "El conde sigue subiendo. Manda postales.", none: "El conde salió andando. Lo vio todo el mundo." },
  ],
  cic: [
    { want: "amuleto", say: "Mi vecino me vigila el huerto. Quiero vigilarlo yo a él.", good: "Que mire, que mire. Ahora miro yo.", news: "El vecino de Cicuta ha puesto una valla. Y luego otra.", none: "El vecino de Cicuta sabe cuántos nabos tiene." },
    { want: "escoba", say: "Barrer es cosa de altos. Quiero una que vaya sola.", good: "¡Vuelve! ¡Esa no es mi casa!", news: "La escoba de Cicuta barrió la casa, la calle y al cartero.", none: "Cicuta ha metido el polvo debajo de Cicuta." },
  ],
  fal: [
    { want: "fuego", say: "Tengo frío hasta los huesos. Que es todo lo que tengo.", good: "¡Qué gusto! Se me aflojan hasta las…", news: "Falange ha entrado en calor. Le piden que ase castañas.", over: "Falange echa humo por donde no tiene orejas.", none: "Falange tirita. Suena a xilófono." },
    { want: "brote", say: "¿Tienes algo para el pelo? Para que salga.", good: "¡Flequillo! ¡Tengo flequillo!", news: "Falange estrena flequillo y pide un espejo cada rato.", over: "A Falange le ha anidado un mirlo en el pelo.", none: "Falange sigue diciendo que se lo rapa él." },
  ],
  mom: [
    { want: "ovillo", say: "Me quedo sin venda. Y debajo no hay gran cosa.", good: "¡Cuatro mil metros! Tengo para otra dinastía.", news: "Tuto estrenó venda. Se lio tanto que lo tomaron por un sofá.", none: "A Tuto le llega la venda por la rodilla. Se tapa con un periódico." },
    { want: "levedad", say: "Me pesa la maldición. Hazla más ligera.", good: "¡Adiós, sarcófago!", news: "Tuto salió volando. Lo recogen por la venda, como a una cometa.", over: "Tuto llegó a la luna. La maldijo por costumbre.", none: "Tuto sigue cargando con su maldición. Y con la tapa." },
  ],
  sir: [
    { want: "voz", say: "Cambié la voz por dos pies. Los pies no llegaron.", good: "¡Laaaa! ¡Que tiemblen los barcos!", news: "Nerea canta otra vez. Tres barcos han pedido el reembolso.", over: "Nerea no puede dejar de cantar. El faro se ha mudado.", none: "Nerea habla por burbujas. Muy maleducadas." },
    { want: "encoge", say: "El barreño me aprieta. O cambia él o cambio yo.", good: "¡Qué amplitud! ¡Qué salón!", news: "Nerea ha alquilado medio barreño a un cangrejo.", over: "Nerea vive en una taza. Dice que tiene vistas.", none: "Nerea sigue encajada. Le han puesto ruedas al barreño." },
  ],
  lob: [
    { want: "invisible", say: "Esta noche ceno con mis suegros. Y hay luna llena.", good: "¿Se me ve el rabo? ¿No? Perfecto.", news: "Lupe cenó con sus suegros. Dicen que estuvo muy callada.", over: "Lupe no se encuentra. Ni ella misma.", none: "Los suegros de Lupe cenan ahora en otro pueblo. Fueron corriendo." },
    { want: "voz", say: "Aúllo y me tiran zapatos. Ya tengo treinta.", good: "¡Auuu-laaaá!", news: "Lupe aúlla tan bien que ahora le tiran flores. Con maceta.", over: "A Lupe la ha fichado la ópera. Ya ha roto la lámpara.", none: "Lupe tiene cuarenta zapatos. Ninguno hace par." },
  ],
};
export interface Chat {
  name: string;
  idle: readonly string[];
  late: string;
  bye: string;
  poke: string;
  /** Si le das un ingrediente crudo. */
  eat: string;
  tea: string;
}
export const CHAT: Readonly<Record<WhoId, Chat>> = {
  rem: { name: "Doña Remedios", idle: ["Ese ogro me ha mirado el bolso.", "A mi edad, esperar es un deporte."], late: "He criado siete hijos en menos tiempo.", bye: "Volveré. Con mi hermana.", poke: "¡Las manos, quietas!", eat: "Eso crudo da gases.", tea: "Le falta azúcar. Y le sobra agua." },
  bru: { name: "Bruno", idle: ["Bruno no tiene prisa. Bruno tiene hambre.", "¿Esto se come? ¿Y esto?"], late: "Bruno empieza a mirar la barra con hambre.", bye: "Bruno se va. El servilletero también.", poke: "Je. Cosquillas.", eat: "Ñam. ¿Hay más?", tea: "La taza estaba rica." },
  eva: { name: "Don Evaristo", idle: ["No me hagas hueco, ya me atravieso solo.", "¿Ha preguntado alguien por mí?"], late: "Mira que me aparezco en otro sitio.", bye: "Desaparezco. Como siempre.", poke: "Eso me lo has atravesado.", eat: "Se ve que no lo pillas.", tea: "Lo acabo de regar todo, ¿verdad?" },
  con: { name: "El conde", idle: ["¿Esa seta lleva ajo?", "Bonito sitio. Ningún espejo."], late: "Va a salir el sol y tú ahí, machacando.", bye: "Déjalo. Ya me muerdo yo solo.", poke: "¡El traje!", eat: "Yo solo tomo tinto.", tea: "¿Es rojo, al menos?" },
  cic: { name: "Cicuta", idle: ["¡Aquí abajo!", "Esto en mi pueblo es gratis."], late: "¡Se me encoge la paciencia!", bye: "¡Pienso contarlo en el pueblo!", poke: "¡El gorro no!", eat: "¿Me ves cara de conejo?", tea: "¿Esto se cobra? ¿No? Otro." },
  fal: { name: "Falange", idle: ["Se me ha dormido un pie. No sé dónde lo dejé.", "Estoy en los huesos de tanto esperar."], late: "Me estoy fosilizando.", bye: "Me voy antes de que me expongan.", poke: "¡Que me falta un tornillo!", eat: "Me lo comería, pero se cae.", tea: "Entra por aquí y sale por allí." },
  mom: { name: "Tuto", idle: ["En mi época esto lo hacían mil esclavos.", "¿Has visto un gato? Lo necesito eterno."], late: "Esperé cuatro mil años. No abuses.", bye: "Maldita sea esta barra. Es literal.", poke: "¡No tires de ahí!", eat: "Me sacaron el estómago. Con un gancho.", tea: "Me ablanda. Me ablanda mucho." },
  sir: { name: "Nerea", idle: ["¿Alguien ha pedido marisco? Que se oiga: ¿alguien?", "Aquí dentro ya vive un cangrejo."], late: "Se me está quedando el agua fría.", bye: "Me voy. Empujadme el barreño.", poke: "¡Que salpico!", eat: "Eso es de tierra. Qué exótico.", tea: "¿Lo echo al barreño y nos bañamos todos?" },
  lob: { name: "Lupe", idle: ["Los rulos son para la luna llena.", "Huele a gnomo. No es una queja."], late: "Me está entrando el pelo de esperar.", bye: "Voy a morder un cojín.", poke: "¡Grrracias, no!", eat: "¿Lleva hueso?", tea: "¿Me lo pones en un cuenco? En el suelo." },
};

export const UPGRADE_IDS = ["vara", "mano", "velas", "tetera", "tarro", "alambique", "cartel", "doble"] as const;
export type UpgradeId = (typeof UPGRADE_IDS)[number];
export const UPGRADES: Readonly<Record<UpgradeId, { name: string; says: string; cost: number }>> = {
  vara: { name: "Vara de medir ancha", says: "Más margen para parar la espuma", cost: 14 },
  mano: { name: "Mano de hierro", says: "El mortero acaba en dos golpes", cost: 22 },
  tetera: { name: "Tetera", says: "Sirve un té y vuelve la paciencia", cost: 34 },
  velas: { name: "Velas gordas", says: "Todos aguantan mucho más", cost: 45 },
  alambique: { name: "Alambique", says: "Trae dos recetas y dos clientas", cost: 60 },
  tarro: { name: "Tarro con cara de pena", says: "Doble propina si atiendes pronto", cost: 85 },
  cartel: { name: "Cartel luminoso", says: "Dos clientes más cada día", cost: 130 },
  doble: { name: "Caldero de dos caños", says: "Las pociones salen de dos en dos", cost: 200 },
};

export const PLACE_IDS = ["pantano", "feria", "puerto", "castillo"] as const;
export type PlaceId = (typeof PLACE_IDS)[number];
export interface Place {
  name: string;
  to: string;
  says: string;
  guests: number;
  /** Multiplican lo que tarda en llegar el siguiente, lo que aguanta y lo que paga. */
  gap: number;
  patience: number;
  pays: number;
  moths: number;
  opens: { day: number; fame: number };
}
export const PLACES: Readonly<Record<PlaceId, Place>> = {
  pantano: { name: "El pantano", to: "Al pantano", says: "8 clientes, sin prisa", guests: 8, gap: 1, patience: 1.2, pays: 1, moths: 4, opens: { day: 1, fame: 0 } },
  feria: { name: "La feria", to: "A la feria", says: "11 clientes, muy seguidos", guests: 11, gap: 0.7, patience: 1, pays: 1, moths: 3, opens: { day: 2, fame: 0 } },
  puerto: { name: "El puerto nevado", to: "Al puerto", says: "Pagan más, esperan menos", guests: 8, gap: 0.9, patience: 0.8, pays: 1.4, moths: 3, opens: { day: 2, fame: 20 } },
  castillo: { name: "El castillo", to: "Al castillo", says: "10 clientes con dinero", guests: 10, gap: 0.75, patience: 0.9, pays: 1.7, moths: 3, opens: { day: 2, fame: 50 } },
};

export const ODD_IDS = ["luna", "apagon", "ratones", "regateo"] as const;
export type OddId = (typeof ODD_IDS)[number];
/** Días raros. */
export const ODDS: Readonly<Record<OddId, { name: string; says: string }>> = {
  luna: { name: "Luna llena", says: "Hoy todo sale fuerte, y se paga más." },
  apagon: { name: "Apagón", says: "Hoy solo se ve cerca de tu mano." },
  ratones: { name: "Plaga de ratones", says: "Hoy vigila el tarro." },
  regateo: { name: "Día de regateo", says: "Hoy todos discuten el precio." },
};
