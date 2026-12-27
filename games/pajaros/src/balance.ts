import type { Food, Rarity } from "./species.ts";

/** Lo que cuesta llenar un comedero de 10 raciones. Las semillas son gratis: nadie se queda atascado. */
export const FOODS: Record<Food, { name: string; price: number; effect: string }> = {
  semillas: { name: "Semillas", price: 0, effect: "Gratis. Vienen casi todas las del barrio" },
  fruta: { name: "Fruta", price: 10, effect: "Trogones, tucanes, calandrias" },
  nectar: { name: "Néctar", price: 16, effect: "Colibríes y otras de pico fino" },
  gusanos: { name: "Gusanos", price: 22, effect: "Cazadoras, y las de la noche" },
};
export const FOOD_IDS = Object.keys(FOODS) as Food[];

export type UpgradeId = "cable" | "comedero" | "costal" | "camara" | "binoculares";
export const UPGRADES: Record<UpgradeId, { name: string; base: number; growth: number; max: number }> = {
  cable: { name: "Más cable", base: 60, growth: 2.9, max: 6 },
  comedero: { name: "Otro comedero", base: 220, growth: 8, max: 3 },
  costal: { name: "Costal", base: 40, growth: 2.9, max: 6 },
  camara: { name: "Cámara", base: 90, growth: 3, max: 6 },
  binoculares: { name: "Binoculares", base: 260, growth: 8, max: 3 },
};
export const UPGRADE_IDS = Object.keys(UPGRADES) as UpgradeId[];

/**
 * Cada adorno cambia una regla y pertenece a una temporada: así siempre hay algo por lo que ahorrar.
 * Los precios siguen a lo que se gana en cada una (mídelo con `simular`); en la escena solo se ofrece el siguiente.
 */
export type DecorId = "maceta" | "bebedero" | "casita" | "faroles" | "tronco" | "papel" | "hamaca" | "veleta" | "faro" | "luna" | "buzon";
export const DECOR: Record<DecorId, { name: string; season: number; price: number; effect: string }> = {
  maceta: { name: "Bugambilia", season: 1, price: 500, effect: "Las que beben néctar vienen el doble" },
  bebedero: { name: "Bebedero de talavera", season: 1, price: 2200, effect: "Cada visita deja 25 % más plumas" },
  casita: { name: "Casita", season: 1, price: 8000, effect: "Todas se quedan la mitad más de tiempo" },
  faroles: { name: "Farolitos", season: 2, price: 45_000, effect: "Las de noche llegan tres horas antes" },
  tronco: { name: "Tronco hueco", season: 2, price: 130_000, effect: "Una de cada dos visitas no gasta comida" },
  papel: { name: "Papel picado", season: 3, price: 280_000, effect: "Las de fin de semana vienen cualquier día" },
  hamaca: { name: "Hamaca", season: 3, price: 800_000, effect: "Se acomodan: dos fotos por visita" },
  veleta: { name: "Veleta", season: 4, price: 1_300_000, effect: "El doble de tormentas, y avisa cuándo" },
  faro: { name: "Faro", season: 4, price: 3_500_000, effect: "Las bandadas duran el doble" },
  luna: { name: "Luna de papel", season: 5, price: 4_800_000, effect: "Las de noche vienen a cualquier hora" },
  buzon: { name: "Buzón", season: 5, price: 8_000_000, effect: "La mitad de las cartas trae invitación" },
};
/** Con esta parte del precio ya se insinúa en la escena. */
export const DECOR_HINT = 0.25;
export const DECOR_IDS = Object.keys(DECOR) as DecorId[];

export const RARITY: Record<Rarity, { name: string; weight: number; pay: number; stay: number }> = {
  comun: { name: "Común", weight: 100, pay: 2, stay: 50 },
  poco: { name: "Poco común", weight: 30, pay: 5, stay: 70 },
  raro: { name: "Rara", weight: 5, pay: 20, stay: 110 },
  legendario: { name: "Legendaria", weight: 1.2, pay: 80, stay: 170 },
};

/**
 * Visitas de media hasta que aparece cada desconocida, si su comida está puesta y puede venir.
 * Una por temporada: al principio llegan casi seguidas y al final son un acontecimiento. Con la franja puesta hay de 150 a 300 visitas por hora.
 */
export const MEET: Record<Rarity, readonly number[]> = {
  comun: [9, 170, 530, 1000, 1500],
  poco: [80, 800, 2200, 4000, 5800],
  raro: [600, 4500, 11000, 19000, 26000],
  legendario: [600, 8000, 20000, 30000, 38000],
};
/** Las que tienen menos ratos para venir, los aprovechan más. */
export const RUSH = { night: 4, hours: 1.4, weekend: 3, storm: 30, onTheHour: 6 } as const;

/** Segundos medios entre visitas con un comedero lleno. */
export const GAP_S = 26;
/** Sin comida solo pasan las curiosas. */
export const HUNGRY_GAP = 3.5;
/** Tras una foto, el flash corre la voz. */
export const AFTER_PHOTO_S = [7, 15] as const;
/** Lo que acelera cada comedero de más. */
export const FEEDER_PACE = 0.2;
/** Lo que se quedan las que ya posaron. */
export const AFTER_SHOT_S = [9, 16] as const;
/** Una desconocida espera más, para que te dé tiempo. */
export const UNKNOWN_STAY = 2;

export const PERCHES = 5;
export const PERCHES_PER_WIRE = 2;
/** Desde este nivel hay un segundo cable. */
export const SECOND_WIRE = 3;
export const SERVINGS = 10;
export const SERVINGS_GROWTH = 1.5;

/** Lo que paga una foto según sus estrellas, en visitas de esa especie. */
export const STAR_PAY = [0, 2, 4, 8] as const;
export const FIRST_PHOTO = 12;
export const CAMERA_PAY = 0.25;
/** Cada foto perfecta seguida suma esto, hasta el doble. */
export const STREAK = 0.1;
export const STREAK_MAX = 10;
/** Cada página del álbum completa. */
export const PAGE_BONUS = 0.5;
/** Las raras, un poco menos raras con cada página y cada nivel de binoculares. */
export const LUCK = 0.12;
/** Las aves de cada temporada pagan esto más que las de la anterior. */
export const PAGE_PAY = 2.2;
/** Las de temporadas pasadas se dejan ver menos. */
export const OLD_PAGE = 0.35;
/** Tantas visitas sin conocer a nadie doblan la suerte; el doble de tantas, la triplican. */
export const DROUGHT = 1000;
export const DROUGHT_MAX = 5;
export const TODAY = 3;

export const WHISTLE_S = 40;

/** Minutos entre sucesos; la primera vez llegan antes, para que se vean. */
export const EVENTS = {
  letter: { first: 5, every: [35, 60], stay: 240 },
  flock: { first: 9, every: [32, 55], lasts: 60 },
  storm: { first: 14, every: [45, 80], lasts: 240 },
} as const;
export const FLOCK_FEATHERS_PER_S = 2.4;
/** Lo que vale el sobre con plumas, en visitas comunes. */
export const LETTER_FEATHERS = 45;
/** Cuántas cartas traen una invitación; la primera, siempre. */
export const INVITED = 0.2;
export const INVITED_MAILBOX = 0.5;

export const NIGHT = [20, 6] as const;
/** De noche las de día vienen poco, y medio dormidas. */
export const SLEEPY = 0.3;
export const MAX_AWAY_H = 8;
