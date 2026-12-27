import type { Good } from "./world.ts";

/** Lo que piden las islas. El primer bien es el que más falta hace. */
export const PLEAS: readonly { text: string; goods: readonly [Good] | readonly [Good, Good] }[] = [
  { text: "Se nos hunde el muelle. Con disimulo, por favor.", goods: ["madera", "piedra"] },
  { text: "Hay boda el sábado y faltan las mesas.", goods: ["madera", "especias"] },
  { text: "Queremos una torre más alta que la de los vecinos.", goods: ["piedra", "madera"] },
  { text: "El barco de la escuela hace agua por tres sitios.", goods: ["madera"] },
  { text: "La sopa de este año no sabe a nada.", goods: ["especias"] },
  { text: "Alguien prestó el puente y no lo han devuelto.", goods: ["piedra", "madera"] },
  { text: "Vamos a levantar una estatua. Aún no sabemos de quién.", goods: ["piedra", "especias"] },
  { text: "La feria abre mañana y no hay feria.", goods: ["madera", "especias"] },
  { text: "El horno del pueblo lleva una semana enfadado.", goods: ["piedra", "especias"] },
  { text: "Al médico se le ha acabado todo menos la paciencia.", goods: ["especias", "madera"] },
  { text: "El gigante de la colina quiere un banco para sentarse.", goods: ["piedra"] },
  { text: "Prometimos fuegos artificiales sin saber hacerlos.", goods: ["especias", "piedra"] },
];
