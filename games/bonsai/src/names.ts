import { seededRandom } from "./random.ts";

const FIRST = ["Viejo", "Abuela", "Vecino", "Tía", "Capitán", "Doña", "Primo", "Señora", "Compadre", "Don"];
const LAST = ["Lluvia", "Siesta", "Niebla", "Tejado", "Grillo", "Martes", "Rocío", "Farol", "Garza", "Charco", "Musgo", "Trueno", "Ceniza", "Umbral", "Sereno", "Tordo"];

/** Cada árbol tiene su nombre, que también sale de la semilla. */
export function nameOf(seed: number): string {
  const random = seededRandom(seed ^ 0x51ed270b);
  const pick = (list: string[]) => list[Math.floor(random() * list.length)]!;
  return `${pick(FIRST)} ${pick(LAST)}`;
}
