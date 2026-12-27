import { deltaX, type Point } from "./grid.ts";
import { pick, type Random } from "./random.ts";

export type RumorKind = "maravilla" | "criatura" | "isla";

const WHO = ["Un pescador de {puerto}", "La tabernera de {puerto}", "Un farero jubilado", "Una niña de {puerto}", "El peor pirata del puerto", "Un contrabandista retirado", "El cocinero de otro barco"] as const;
const WHAT: Record<RumorKind, readonly string[]> = {
  maravilla: ["jura haber visto algo imposible {rumbo}", "habla de un sitio que no cabe en los mapas, {rumbo}", "dibujó en una servilleta algo que está {rumbo}", "dice que {rumbo} hay algo que nadie le cree", "guarda la postal de un lugar rarísimo {rumbo}", "se apuesta la barba a que hay algo único {rumbo}"],
  criatura: ["perdió las redes {rumbo}. Algo se las comió", "oyó respirar el agua {rumbo}", "cuenta que {rumbo} las olas tienen ojos", "notó que algo le rozaba la quilla {rumbo}", "dice que {rumbo} no se posan ni las gaviotas"],
  isla: ["vio volar pájaros de tierra {rumbo}", "asegura que {rumbo} huele a pinos", "encontró cocos flotando {rumbo}", "vio humo de chimeneas {rumbo}", "oyó cantar un gallo {rumbo}", "pescó una silla casi nueva {rumbo}", "dice que {rumbo} la marea trae hojas"],
};

/** Rumbo en palabras, de un punto a otro. */
export function bearing(from: Point, to: Point): string {
  const angle = Math.atan2(to.y - from.y, deltaX(from.x, to.x));
  const names = ["al este", "al sureste", "al sur", "al suroeste", "al oeste", "al noroeste", "al norte", "al noreste"];
  return names[(Math.round(angle / (Math.PI / 4)) + 8) % 8]!;
}

/** Entre los rumores que ya corren, `told`, no se repite ni quién lo cuenta ni qué. */
export function rumorText(kind: RumorKind, port: string, from: Point, to: Point, random: Random, told: readonly string[] = []): string {
  const fresh = (lines: readonly string[]) => {
    const left = lines.filter((line) => !told.some((text) => line.split(/\{\w+\}/).every((part) => text.includes(part.trim()))));
    return pick(left.length ? left : lines, random);
  };
  return `${fresh(WHO).replace("{puerto}", port)} ${fresh(WHAT[kind]).replace("{rumbo}", bearing(from, to))}.`;
}
