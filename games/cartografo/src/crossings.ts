import type { Good } from "./world.ts";

/** Lo que cambia una decisión. `oro` va en «premios» y crece con tu partida. */
export interface Effect {
  oro?: number;
  goods?: Partial<Record<Good, number>>;
  /** Aclara un círculo de este radio cerca del barco. */
  chart?: number;
  rumor?: boolean;
  /** Parte del viaje que queda: +0,2 es un 20 % más largo. */
  time?: number;
}

export interface Outcome extends Effect {
  w: number;
  /** Cómo lo cuenta el cuaderno de a bordo. */
  say: string;
}

export interface Crossing {
  id: string;
  ask: string;
  /** La segunda es la prudente: es la que toma el capitán si no contestas. */
  options: [Option, Option];
}
interface Option {
  label: string;
  outcomes: Outcome[];
}

export const CROSSINGS: readonly Crossing[] = [
  {
    id: "cueva",
    ask: "La tripulación encontró una cueva que respira. ¿Entrar?",
    options: [
      { label: "Entrar", outcomes: [
        { w: 5, say: "Dentro de la cueva había un almacén de contrabandistas, sin contrabandistas.", oro: 2, goods: { especias: 4 } },
        { w: 3, say: "La cueva respiraba porque roncaba un oso. Salisteis con cuidado y sin botas.", time: 0.12 },
        { w: 2, say: "Al fondo de la cueva, alguien pintó una costa que nadie conoce.", rumor: true, chart: 40 },
      ] },
      { label: "Pasar de largo", outcomes: [{ w: 1, say: "Dejasteis la cueva respirando tranquila.", oro: 0.5 }] },
    ],
  },
  {
    id: "botella",
    ask: "Un náufrago pide subir. Trae un loro y muchas opiniones.",
    options: [
      { label: "Subirlo a bordo", outcomes: [
        { w: 5, say: "El náufrago conocía estas aguas y señaló un sitio en la carta.", rumor: true },
        { w: 3, say: "El náufrago resultó ser cocinero. La tripulación rema con más ganas.", time: -0.2 },
        { w: 2, say: "El náufrago se bajó en el primer islote. El loro se quedó.", oro: 1 },
      ] },
      { label: "Darle agua y un remo", outcomes: [{ w: 1, say: "El náufrago agradeció el remo y pagó con una moneda antigua.", oro: 0.8 }] },
    ],
  },
  {
    id: "canto",
    ask: "Se oye cantar detrás de unas rocas. ¿Acercarse?",
    options: [
      { label: "Seguir el canto", outcomes: [
        { w: 4, say: "Eran focas. Afinaban muy bien y conocían un paso entre las rocas.", chart: 60 },
        { w: 4, say: "Quien cantaba era un farero aburrido. Os regaló media despensa.", goods: { madera: 5, especias: 3 } },
        { w: 2, say: "Nadie recuerda qué había tras las rocas. El reloj de a bordo va atrasado.", time: 0.18, oro: 1.5 },
      ] },
      { label: "Taparse los oídos", outcomes: [{ w: 1, say: "Pasasteis junto a las rocas con cera en los oídos y buen viento.", time: -0.08 }] },
    ],
  },
  {
    id: "pecio",
    ask: "Hay un barco hundido a poca profundidad. ¿Bucear?",
    options: [
      { label: "Bucear", outcomes: [
        { w: 5, say: "Del pecio salió un cofre pequeño y muy pesado.", oro: 3 },
        { w: 3, say: "En el pecio solo quedaba lastre. Lastre del bueno.", goods: { piedra: 8 } },
        { w: 2, say: "Un pulpo guardaba el pecio y no quiso negociar.", time: 0.1 },
      ] },
      { label: "Marcarlo y seguir", outcomes: [{ w: 1, say: "Anotasteis el pecio en la carta. Los pescadores pagan por esas notas.", oro: 0.7 }] },
    ],
  },
  {
    id: "corriente",
    ask: "Una corriente fuerte tira hacia aguas sin dibujar.",
    options: [
      { label: "Dejarse llevar", outcomes: [
        { w: 6, say: "La corriente os paseó por una costa entera antes de soltaros.", chart: 85, time: 0.1 },
        { w: 3, say: "La corriente iba justo adonde ibais vosotros.", time: -0.25 },
      ] },
      { label: "Remar en contra", outcomes: [{ w: 1, say: "Remasteis contra la corriente. Hay agujetas y buen humor.", chart: 25 }] },
    ],
  },
  {
    id: "mercado",
    ask: "Un mercado flotante hace señas con faroles.",
    options: [
      { label: "Comerciar", outcomes: [
        { w: 5, say: "En el mercado flotante cambiasteis cuerda vieja por especias nuevas.", goods: { especias: 7 } },
        { w: 4, say: "Vendisteis en el mercado flotante tres mapas mal hechos. Encantados.", oro: 2 },
        { w: 1, say: "El mercado flotante os vendió un viento embotellado. Funciona.", time: -0.3 },
      ] },
      { label: "Saludar y seguir", outcomes: [{ w: 1, say: "Desde el mercado flotante os lanzaron fruta. Casi toda, con cariño.", goods: { especias: 2 } }] },
    ],
  },
  {
    id: "bosque",
    ask: "En la costa hay un bosque de troncos rectísimos.",
    options: [
      { label: "Bajar a talar", outcomes: [
        { w: 6, say: "Cargasteis troncos hasta que el barco protestó.", goods: { madera: 11 } },
        { w: 2, say: "Los troncos eran las patas de algo. Se marchó andando.", rumor: true },
        { w: 2, say: "Al talar apareció un muro con dibujos de barcos.", oro: 1.5, goods: { piedra: 3 } },
      ] },
      { label: "Recoger ramas caídas", outcomes: [{ w: 1, say: "Volvisteis de la playa con ramas y un perro que no era de nadie.", goods: { madera: 4 } }] },
    ],
  },
  {
    id: "niebla",
    ask: "La niebla se abre un momento y asoma una luz.",
    options: [
      { label: "Ir hacia la luz", outcomes: [
        { w: 5, say: "La luz era una hoguera. Quien la encendió dejó sus notas al lado.", rumor: true, chart: 45 },
        { w: 4, say: "La luz era un pez farol del tamaño de una barca. Muy amable.", oro: 1.5 },
        { w: 2, say: "La luz se alejaba a la misma velocidad que el barco.", time: 0.15 },
      ] },
      { label: "Mantener el rumbo", outcomes: [{ w: 1, say: "La luz se apagó sola. El rumbo, bien, gracias.", chart: 25 }] },
    ],
  },
  {
    id: "aldea",
    ask: "Una aldea os invita a su fiesta. Dura tres días.",
    options: [
      { label: "Quedarse a bailar", outcomes: [
        { w: 5, say: "En la fiesta os contaron, a gritos, dónde vive algo enorme.", rumor: true, time: 0.12 },
        { w: 4, say: "Ganasteis el concurso de nudos. El premio era un queso y una bolsa de oro.", oro: 2.5, time: 0.12 },
      ] },
      { label: "Brindar y zarpar", outcomes: [{ w: 1, say: "Un brindis en la aldea y de vuelta al mar, con provisiones.", goods: { especias: 2, madera: 2 } }] },
    ],
  },
  {
    id: "atajo",
    ask: "Dos peñascos dejan un paso muy justo. Ahorra camino.",
    options: [
      { label: "Pasar entre los dos", outcomes: [
        { w: 6, say: "Pasasteis entre los peñascos. Sobró una mano a cada lado.", time: -0.3 },
        { w: 3, say: "Los peñascos se quedaron con la pintura y el mascarón. Hubo que parar.", time: 0.15, goods: { piedra: 4 } },
      ] },
      { label: "Rodearlos", outcomes: [{ w: 1, say: "Rodeasteis los peñascos y, de paso, dibujasteis la otra cara.", chart: 35 }] },
    ],
  },
  {
    id: "cantera",
    ask: "Una playa de piedras redondas brilla bajo la luna.",
    options: [
      { label: "Llenar la bodega", outcomes: [
        { w: 6, say: "Las piedras brillantes siguen brillando en la bodega.", goods: { piedra: 10 } },
        { w: 2, say: "Una de las piedras era un huevo. Se lo devolvisteis a su madre, corriendo.", time: -0.15 },
        { w: 2, say: "Entre las piedras había monedas de un país que no existe.", oro: 2.5 },
      ] },
      { label: "Llevarse una", outcomes: [{ w: 1, say: "El grumete guarda la piedra brillante debajo de la almohada.", goods: { piedra: 3 } }] },
    ],
  },
  {
    id: "rival",
    ask: "Otro cartógrafo ofrece cambiar mapas. El suyo tiene manchas.",
    options: [
      { label: "Cambiar mapas", outcomes: [
        { w: 5, say: "Las manchas del mapa ajeno eran islas de verdad.", chart: 90 },
        { w: 3, say: "Las manchas del mapa ajeno eran de sopa. De buena sopa.", goods: { especias: 4 } },
        { w: 2, say: "El otro cartógrafo os contó un secreto para que no contarais el suyo.", rumor: true },
      ] },
      { label: "Venderle una copia", outcomes: [{ w: 1, say: "El otro cartógrafo pagó bien una copia y la dobló mal.", oro: 1.2 }] },
    ],
  },
  {
    id: "estatua",
    ask: "Una estatua en un islote señala con el dedo.",
    options: [
      { label: "Ir adonde señala", outcomes: [
        { w: 5, say: "Adonde señalaba la estatua había otra estatua, que señalaba otra cosa.", rumor: true },
        { w: 4, say: "La estatua señalaba su propio pedestal. Estaba hueco y lleno.", oro: 2.5 },
      ] },
      { label: "Dibujarla y seguir", outcomes: [{ w: 1, say: "El dibujo de la estatua gustó mucho en puerto.", oro: 0.7 }] },
    ],
  },
  {
    id: "calma",
    ask: "Ni una gota de viento. La tripulación mira los remos.",
    options: [
      { label: "Remar de noche", outcomes: [
        { w: 6, say: "Remasteis de noche y las estrellas os corrigieron el mapa.", time: -0.18, chart: 30 },
        { w: 3, say: "De noche chocasteis con una ballena dormida. Os empujó, molesta.", time: -0.35 },
      ] },
      { label: "Esperar y pescar", outcomes: [{ w: 1, say: "La calma dio para pescar, remendar velas y contar mentiras.", goods: { especias: 2 }, oro: 0.4 }] },
    ],
  },
];
