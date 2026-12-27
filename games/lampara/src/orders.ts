/** Quién pide cada color, qué quiere pintar y por qué. Uno por color del recetario. */
export type Thing =
  | "puerta" | "calcetin" | "tetera" | "sombrero" | "taza" | "sillon" | "guitarra" | "jarron"
  | "barco" | "pez" | "paraguas" | "bicicleta" | "buzon" | "maceta" | "rana" | "silla";

export interface Order {
  thing: Thing;
  who: string;
  words: string;
}

const order = (thing: Thing, who: string, words: string): Order => ({ thing, who, words });

export const ORDERS: Record<string, Order> = {
  Mandarina: order("puerta", "Peluquería Lola", "Para la puerta. Que se vea desde el autobús."),
  Coral: order("calcetin", "Tomás", "El calcetín izquierdo. El derecho lo perdí en 2019."),
  Miel: order("tetera", "Don Anselmo", "Para mi suegra. Alegre, pero que no se note."),
  Frambuesa: order("sombrero", "Ada", "Voy a una boda. No es la mía, pero casi."),
  Rubor: order("taza", "Julián, de contabilidad", "Para mi jefa. Que note aprecio, no miedo."),
  Melocotón: order("sillon", "Abuela Pura", "Ahí duerme el gato. El gato es naranja."),
  Vainilla: order("puerta", "Comunidad del 4.º B", "Votamos durante tres horas. Ganó este."),
  Granate: order("guitarra", "Los Truenos", "Tocamos flojo. Que al menos se vea fuerte."),
  Malva: order("jarron", "Tía Remedios", "Tapa una grieta. No mire la grieta."),
  Ocaso: order("barco", "Capitán Ruiz", "Para volver tarde y que haga juego."),
  Laguna: order("barco", "Capitán Ruiz", "Que no sea azul mar. Ya lo perdí una vez."),
  Índigo: order("guitarra", "Berta", "Solo me sé canciones tristes."),
  Espuma: order("taza", "Bar Marina", "Se nos rompen seis al día. Que dé pena."),
  Celeste: order("pez", "Nico, 6 años", "Es un pez volador. Por eso."),
  Abismo: order("paraguas", "Inspector Vidal", "Que no me vean llegar."),
  Turquesa: order("bicicleta", "Irene", "Me la han robado dos veces. Que les dé vergüenza."),
  Lavanda: order("calcetin", "Tomás", "Apareció el derecho. Ahora no pegan."),
  Marea: order("buzon", "Farero de Cabo Gris", "Llega una carta al año. Que lo encuentren."),
  Bruma: order("sillon", "Hotel Niebla", "Que el cliente dude si está ahí."),
  Medianoche: order("sombrero", "Mago Fermín", "El conejo se niega a salir del rojo."),
  Brote: order("maceta", "Vivero Sur", "Aún no ha salido nada. Que la anime."),
  Hoja: order("rana", "Nico, 6 años", "Es una rana. Las ranas son verdes, por si no sabía."),
  Oliva: order("sillon", "Marga", "Ya tiene manchas de aceite. A ver si así no se notan."),
  Menta: order("taza", "Dentista Soler", "Para la sala de espera. Que calme un poco."),
  Musgo: order("rana", "Nico, 6 años", "Otra rana. Esta vive debajo de una piedra."),
  Pino: order("puerta", "Refugio del Puerto", "Nieva ocho meses. Echamos de menos el bosque."),
  Liquen: order("jarron", "Museo Comarcal", "Es del siglo XII. Bueno, lo será."),
  Corteza: order("guitarra", "Luthier Paz", "Es de madera. Quiero que parezca de madera."),
  Champiñón: order("sombrero", "Sra. Ferrán", "Discreto. Que nadie pregunte."),
  Helecho: order("bicicleta", "Guarda del parque", "Para seguir a los jabalíes sin ofenderlos."),
  Teja: order("buzon", "Don Anselmo", "Que haga juego con el tejado. El tejado no opina."),
  Pizarra: order("maceta", "Vivero Sur", "La planta es muy sosa. No la opaque."),
  Ciruela: order("paraguas", "Sra. Ferrán", "Quiero un paraguas serio, pero con vicio."),
  Ocre: order("silla", "Escuela de pintura", "Se sientan veinte al día. Sufrida, por favor."),
  Arena: order("silla", "Socorrista", "Que no se note la arena. Ya me rendí."),
  Cobre: order("tetera", "Tetería Samir", "Era de cobre. Luego la lavé."),
  Cuarzo: order("jarron", "Tía Remedios", "Ha crecido la grieta."),
  Amatista: order("pez", "Acuario municipal", "Se llama Violeta. Esperaba más de nosotros."),
  Hierro: order("bicicleta", "Herrero Lucas", "Que de lejos parezca que pesa."),
  Plomo: order("buzon", "Ventanilla 3", "Neutro. No, más neutro."),
};

/** Lo que dice el cliente según el resultado, en el mismo orden que `TIERS`. */
export const REPLIES = [
  [
    "Es exactamente ese. Me da un poco de miedo.", "¡Ese! No toque nada más.", "Perfecto. Se lo contaré a mi vecina, que es peor.",
    "Lo ha clavado. Ahora no sé de qué quejarme.",
  ],
  [
    "Casi, casi. De noche nadie lo nota.", "No es el que pedí, pero me gusta más.", "Muy bien. En casa dirán que es el mismo de antes.",
    "Se le parece mucho. Como mi primo a mi otro primo.",
  ],
  ["Bueno. Es un color, eso seguro.", "Lo acepto porque tengo prisa.", "Si entorno los ojos, sí."],
] as const;
export const REFUSALS = [
  "Eso es otro color. No me enfado, pero es otro.", "Mmm. No. Pruebe a mirar la muestra.", "¿Lo ha hecho con los ojos cerrados?",
];
