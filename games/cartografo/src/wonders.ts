export interface Wonder {
  id: string;
  name: string;
  where: "tierra" | "mar";
  note: string;
}

export const WONDERS: readonly Wonder[] = [
  { id: "faro", name: "El faro sin llama", where: "tierra", note: "Solo alumbra de día. De noche nadie lo encuentra." },
  { id: "campanas", name: "El árbol de las campanas", where: "tierra", note: "Con viento del oeste da las horas. Siempre las cuatro." },
  { id: "remolino", name: "El remolino dormido", where: "mar", note: "Gira tan despacio que los peces hacen cola." },
  { id: "puente", name: "El puente a ninguna parte", where: "tierra", note: "A mitad de camino hay un peaje. Nadie lo ha pagado." },
  { id: "sal", name: "La ciudad de sal", where: "tierra", note: "Cuando llueve pierde un barrio." },
  { id: "cascada", name: "La cascada que sube", where: "tierra", note: "Arriba hay un lago lleno y muy confundido." },
  { id: "ballena", name: "El arco de la ballena", where: "tierra", note: "Cabe un barco entre dos costillas." },
  { id: "torre", name: "La torre que se inclina al viento", where: "tierra", note: "Los vecinos duermen con las sillas atadas." },
  { id: "lunas", name: "La laguna de dos lunas", where: "tierra", note: "En el cielo hay una. En el agua, dos." },
  { id: "coloso", name: "El coloso arrodillado", where: "tierra", note: "Busca algo que se le cayó hace mil años." },
  { id: "vidrio", name: "El jardín de vidrio", where: "tierra", note: "Se riega con arena y se poda con mucho cuidado." },
  { id: "organo", name: "El órgano de las mareas", where: "mar", note: "Columnas de basalto. Con marea alta toca desafinado." },
  { id: "tortuga", name: "La isla tortuga", where: "mar", note: "La dibujaste al norte. Ya no está al norte." },
  { id: "volcan", name: "El volcán azul", where: "tierra", note: "Escupe humo frío y huele a menta." },
  { id: "escalera", name: "La escalera del mar", where: "mar", note: "Baja trescientos escalones. El último está seco." },
  { id: "biblioteca", name: "La biblioteca hundida", where: "mar", note: "Los libros se devuelven solos, con la corriente." },
  { id: "reloj", name: "El reloj de sol nocturno", where: "tierra", note: "Marca la hora con la sombra de una estrella." },
  { id: "mastiles", name: "El bosque de mástiles", where: "mar", note: "Cien barcos echaron raíces." },
  { id: "horizonte", name: "La puerta del horizonte", where: "mar", note: "Por más que avances, sigue entornada." },
  { id: "molino", name: "El molino de nubes", where: "tierra", note: "Entra niebla por un lado y sale lana por el otro." },
  { id: "huevo", name: "El huevo de piedra", where: "tierra", note: "Está tibio. No conviene quedarse a preguntar." },
  { id: "aurora", name: "La aurora anclada", where: "mar", note: "Alguien le echó el ancla para verla también en verano." },
  { id: "colmena", name: "El palacio colmena", where: "tierra", note: "Mil habitaciones de seis paredes y una sola reina." },
  { id: "mano", name: "La mano del gigante", where: "tierra", note: "Asoma de la arena. Parece saludar." },
  { id: "espejo", name: "El espejo de la duna", where: "tierra", note: "Te devuelve el reflejo un segundo tarde." },
  { id: "barco", name: "El barco de piedra", where: "mar", note: "Flota. Nadie ha conseguido explicarlo." },
  { id: "tinta", name: "La fuente de tinta", where: "tierra", note: "De aquí sale la de todos los mapas. También la de este." },
  { id: "roc", name: "El nido del roc", where: "tierra", note: "Está hecho con mástiles y una casa entera." },
  { id: "perla", name: "La perla luna", where: "mar", note: "Sube y baja a la vez que la marea. O al revés." },
  { id: "ecos", name: "La cueva de los ecos pintados", where: "tierra", note: "Lo que gritas dentro aparece dibujado en la pared." },
];

export interface Creature {
  id: string;
  name: string;
  note: string;
}

export const CREATURES: readonly Creature[] = [
  { id: "serpiente", name: "Serpiente de tres jorobas", note: "Se deja contar las jorobas, pero no medir." },
  { id: "isla", name: "Ballena isla", note: "Lleva palmeras en el lomo y no le gustan las hogueras." },
  { id: "kraken", name: "Kraken tímido", note: "Saluda con un brazo y esconde los otros siete." },
  { id: "narval", name: "Narval espadachín", note: "Pide duelo a los mascarones de proa." },
  { id: "obispo", name: "Pez obispo", note: "Bendice las redes. Los pescadores no saben qué pensar." },
  { id: "hipocampo", name: "Hipocampo", note: "Medio caballo, medio pez y muy orgulloso de ambas mitades." },
  { id: "cangrejo", name: "Cangrejo farolero", note: "Lleva una luz encendida para no pisarse las patas." },
  { id: "medusa", name: "Medusa reina", note: "La corona no se la quita ni para dormir." },
  { id: "raya", name: "Raya cometa", note: "Vuela un poco cuando cree que nadie mira." },
  { id: "morsa", name: "Morsa almirante", note: "Manda sobre todo lo que alcanza a oírla roncar." },
];

/** Lo que hay debajo de cada X. */
export const RELICS: readonly { id: string; name: string; note: string }[] = [
  { id: "brujula", name: "La brújula que señala a casa", note: "A casa de otra persona, eso sí." },
  { id: "catalejo", name: "El catalejo de ayer", note: "Enseña el mismo sitio, un día antes." },
  { id: "corona", name: "La corona de hojalata", note: "Pertenece al rey de una isla sin gente." },
  { id: "loro", name: "El loro de oro", note: "Repite el precio que le pones." },
  { id: "llave", name: "La llave del mar", note: "Falta saber dónde está la cerradura." },
  { id: "tintero", name: "El tintero sin fondo", note: "Ha manchado ya a cuatro generaciones." },
  { id: "dado", name: "El dado de siete caras", note: "La séptima solo sale si no la miras." },
  { id: "botas", name: "Las botas de Neptuno", note: "Siempre mojadas por dentro." },
  { id: "campana", name: "La campana del primer barco", note: "Suena una vez al año, sin que nadie la toque." },
  { id: "mapa", name: "El mapa de este mapa", note: "Al doblarlo se te arruga el escritorio." },
];
