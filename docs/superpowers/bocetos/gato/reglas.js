"use strict";
/* ================================================================== Reglas
   Sin dibujo ni navegador: el simulador (simular.mjs) usa este archivo tal cual. */

/** `low` y `high`: cuántas veces su precio paga recién puesto y ya dorado. `time`: segundos en dorarse. */
const ITEMS = {
  // Salón
  copa:       { name: "Copa",           price: 5,    low: 0.6, high: 2.4, time: 14,  h: 66, rule: "Se dora enseguida. Buen señuelo." },
  taza:       { name: "Taza",           price: 20,   low: 0.5, high: 2.6, time: 28,  h: 44, rule: "Sin sorpresas." },
  cactus:     { name: "Cactus",         price: 80,   low: 0.5, high: 2.8, time: 45,  h: 78, rule: "Pincha: el gato tarda el doble.", prickly: true },
  reloj:      { name: "Despertador",    price: 320,  low: 0.5, high: 3,   time: 70,  h: 62, rule: "Al caer suena y asusta al gato un rato.", alarm: true },
  jarron:     { name: "Jarrón",         price: 1300, low: 0.4, high: 4,   time: 120, h: 90, rule: "El que más paga. Y él lo sabe." },
  joya:       { name: "Huevo de joyas", price: 2400, low: 0.5, high: 4,   time: 90,  h: 74, rule: "No se compra: llega en un paquete.", rare: true },
  // Cocina
  huevo:      { name: "Huevo",          price: 5,    low: 0.6, high: 2.4, time: 14,  h: 46, rule: "Se dora enseguida. En los dos sentidos." },
  leche:      { name: "Leche",          price: 20,   low: 0.5, high: 2.6, time: 28,  h: 70, rule: "El gato baja a lamerla y descansa más.", milk: true },
  platos:     { name: "Pila de platos", price: 80,   low: 0.5, high: 2.8, time: 45,  h: 50, rule: "Cae plato a plato: cuenta como cuatro seguidas.", pile: 4 },
  mermelada:  { name: "Mermelada",      price: 320,  low: 0.5, high: 3,   time: 70,  h: 58, rule: "Pesa: arrima a sus vecinos al borde.", heavy: true },
  sopera:     { name: "Sopera",         price: 1300, low: 0.4, high: 4,   time: 120, h: 70, rule: "La herencia de la abuela." },
  tarta:      { name: "Tarta de boda",  price: 2400, low: 0.5, high: 4,   time: 90,  h: 92, rule: "No se compra: llega en un paquete.", rare: true },
  // Biblioteca
  tintero:    { name: "Tintero",        price: 5,    low: 0.6, high: 2.4, time: 14,  h: 50, rule: "Se dora enseguida y lo pone todo perdido." },
  libro:      { name: "Libro gordo",    price: 20,   low: 0.5, high: 2.6, time: 28,  h: 68, rule: "Pesa: arrima a sus vecinos al borde.", heavy: true },
  nieve:      { name: "Bola de nieve",  price: 80,   low: 0.5, high: 2.8, time: 45,  h: 64, rule: "Al romperse nieva y el gato se queda mirando.", milk: true },
  mundo:      { name: "Globo del mundo", price: 320, low: 0.5, high: 3,   time: 70,  h: 82, rule: "Se va rodando con África en la mano." },
  busto:      { name: "Busto",          price: 1300, low: 0.4, high: 4,   time: 120, h: 90, rule: "Alguien muy importante, o eso decía él.", heavy: true },
  arena:      { name: "Reloj de arena", price: 2400, low: 0.5, high: 4,   time: 90,  h: 84, rule: "No se compra: llega en un paquete.", rare: true },
};
const HOUSES = [
  { id: "salon", name: "El salón", items: ["copa", "taza", "cactus", "reloj", "jarron"], rare: "joya" },
  { id: "cocina", name: "La cocina", items: ["huevo", "leche", "platos", "mermelada", "sopera"], rare: "tarta" },
  { id: "biblioteca", name: "La biblioteca", items: ["tintero", "libro", "nieve", "mundo", "busto"], rare: "arena" },
];
/** Cada gato: cuánto descansa entre trastadas y su rasgo, que es lo que se hereda al mudarse. */
const CATS = {
  tizon:    { name: "Tizón",       mood: "travieso", rest: 1,    trait: "manazas",  says: "Manazas: a veces tira también lo de al lado." },
  croqueta: { name: "Croqueta",    mood: "perezosa", rest: 1.7,  trait: "ronroneo", says: "Ronroneo: las cosas a su lado se doran el triple de rápido." },
  duquesa:  { name: "Duquesa",     mood: "cazadora",  rest: 0.55, trait: "zarpazo",  says: "Zarpazo: su salto al láser alcanza más lejos." },
  baron:    { name: "El Barón",    mood: "perezoso", rest: 1.4,  trait: "alcurnia", says: "Alcurnia: lo que tira él paga la mitad más.", stray: true },
  pelusa:   { name: "Pelusa",      mood: "cazadora",  rest: 0.7,  trait: "locura",   says: "Locura: corre por la repisa el doble de veces.", stray: true },
};
const UPGRADES = {
  alta:   { name: "Repisa alta", price: 150, rule: "Tres sitios más. Lo que cae de arriba empuja lo de abajo." },
  rug:    { name: "Alfombra", price: 450, rule: "Las cosas rebotan una vez antes de romperse, y el bote también paga." },
  vacuum: { name: "Aspiradora", price: 1500, rule: "Recoge sola las monedas del suelo." },
};
const MOVE_AT = 9000;

const BOARDS = [{ x0: 330, x1: 930, y: -172 }, { x0: 618, x1: 930, y: -342 }];
const SLOTS = 9, REACH = 52, STANCE = 60;
const levelOf = (i) => (i < 6 ? 0 : 1);
const slotX = (i) => (i < 6 ? 390 + i * 96 : 390 + (i - 3) * 96);
const LIGHT = { max: 5, refill: 25 };
const STALK = ["walk", "stare", "you", "lift", "hold", "tap", "glare", "ouch"];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const between = (r, a, b) => a + (b - a) * r();
const ripe = (o) => Math.min(1, o.age / ITEMS[o.id].time);
/** Lo que cuesta comprar aquí: cada casa es más cara, pero paga el doble que la anterior. */
const cost = (g, price) => Math.round((price * 1.7 ** g.moves) / 5) * 5;
const pay = (g, o) => { const k = ITEMS[o.id]; return Math.max(1, Math.round((o.base ?? k.price) * (o.bonus ?? 1) * (k.low + (k.high - k.low) * ripe(o)) * 2 ** g.moves)); };
/** Una torre es una cosa con otra encima (`up`). Cae entera, y cada piso cuenta como otra seguida. */
const stackOf = (o) => { const list = []; for (; o; o = o.up) list.push(o); return list; };
const worth = (g, o) => stackOf(o).reduce((s, q) => s + pay(g, q), 0);
const tall = (o) => stackOf(o).reduce((s, q) => s + ITEMS[q.id].h * 0.92, 0);
const has = (g, trait) => CATS[g.cat.id].trait === trait || g.traits.includes(trait);
const houseOf = (g) => HOUSES[g.moves % HOUSES.length];
const slotsOf = (g) => (g.up.alta ? SLOTS : 6);

let uid = 0;
/** `depth`: empujones que aguanta antes del último. 0 al borde, 1 en medio, 2 al fondo. */
const thing = (id, depth, base) => ({ id, depth, base, age: 0, uid: ++uid, pricked: false });
const newCat = (id) => ({ id, state: "rest", t: 4, at: 0, x: 640, level: 0, side: 1, slot: -1, target: 0, stubborn: 0, teased: 0, revenge: false, near: 0, low: false, leapt: false, fx: 0, petted: -99, hop: null, passed: [], annoy: 0, lure: null, nip: false });

function newGame() {
  const g = {
    time: 0, money: 10, floor: 0, moves: 0, traits: [], shelf: Array(SLOTS).fill(null), chain: 0, chainUntil: -1, quakes: [], alarm: 0,
    up: { alta: false, rug: false, vacuum: false }, crowd: ["tizon", "croqueta", "duquesa"],
    laser: { on: false, x: 0, y: 0, power: LIGHT.max, held: 0 },
    cat: newCat("tizon"), guest: null, nextGuest: 75, nextZoom: 48, parcel: null, nextParcel: 100,
    here: 0, album: {}, tricks: {}, can: null, ball: null, fly: null, nextFly: 40, stats: { bought: 0, falls: 0, earned: 0, laser: 0, hits: 0, shoves: 0, best: 0, golden: 0, chains: 0, revenges: 0, zooms: 0 },
  };
  furnish(g);
  return g;
}
/** Una casa nueva empieza con dos cosas puestas. */
function furnish(g) {
  const [a, b] = houseOf(g).items;
  g.shelf.fill(null); g.shelf[1] = thing(a, 0); g.shelf[4] = thing(b, 2);
}

function go(c, state, t = 0) { c.state = state; c.t = t; c.at = 0; }
function rest(g, r, a = 5.5, b = 10) { go(g.cat, "rest", between(r, a, b) * CATS[g.cat.id].rest); }

function put(g, id, slot, depth, free = false) {
  if (slot < 0 || slot >= slotsOf(g) || g.shelf[slot] || (!free && g.money < cost(g, ITEMS[id].price))) return false;
  if (!free) { g.money -= cost(g, ITEMS[id].price); g.stats.bought++; }
  // Un paquete vale según cómo te vaya: al principio no puede pagar la casa entera.
  return place(g, thing(id, depth, free ? clamp(g.here * 0.12 / 2 ** g.moves, 40, ITEMS[id].price) : undefined), slot, depth);
}
/** Deja una cosa que ya es tuya en un hueco, o encima de otra. */
function place(g, o, slot, depth) {
  g.shelf[slot] = Object.assign(o, { depth, up: null });
  if (g.cat.state === "sleep") go(g.cat, "rest", 3);
  return true;
}
const canPile = (g, i, id) => { const o = g.shelf[i]; return !!o && stackOf(o).length < 3 && tall(o) + ITEMS[id].h * 0.92 < (g.up.alta && i > 2 && i < 6 ? 158 : 215); };
function pile(g, i, o) { const list = stackOf(g.shelf[i]); list[list.length - 1].up = Object.assign(o, { up: null }); return list.length + 1; }
/** Paga una cosa de la caja sin ponerla todavía. */
function purchase(g, id) {
  if (g.money < cost(g, ITEMS[id].price)) return null;
  g.money -= cost(g, ITEMS[id].price); g.stats.bought++;
  return thing(id, 1);
}
/** Coge lo de más arriba. Si el gato estaba a punto de tirarlo, se pica. */
function lift(g, i, ev) {
  const list = stackOf(g.shelf[i]), o = list.pop(), c = g.cat;
  if (list.length) list[list.length - 1].up = null; else g.shelf[i] = null;
  if (c.slot === i && ["you", "lift", "hold", "glare"].includes(c.state) && !g.shelf[i]) { go(c, "lost", 1.4); tease(g, ev); }
  return o;
}
/** Frotar una cosa la hace dorarse antes. */
function polish(g, i, px) { for (const o of stackOf(g.shelf[i])) o.age += Math.min(px, 60) * 0.004; }
function upgrade(g, id) {
  if (g.up[id] || g.money < cost(g, UPGRADES[id].price)) return false;
  g.money -= cost(g, UPGRADES[id].price); g.up[id] = true;
  return true;
}
/** Cambia el gato que juega. El que sale vuelve al rascador. */
function swap(g, id) {
  if (g.cat.id === id || !g.crowd.includes(id) || ["leap", "zoom", "held"].includes(g.cat.state)) return false;
  g.cat = { ...newCat(id), x: 372, state: "rest", t: 3 };
  return true;
}
const moveGoal = (g) => MOVE_AT * 2.6 ** g.moves;
const canMove = (g) => g.here >= moveGoal(g);
/** Mudanza: se quedan las monedas y las cosas; vienen los gatos, las mejoras y un rasgo heredado. */
function move(g, id) {
  if (!canMove(g) || !g.crowd.includes(id)) return false;
  const { trait } = CATS[id];
  if (!g.traits.includes(trait)) g.traits.push(trait);
  g.moves++; g.money = cost(g, 10); g.floor = 0; g.here = 0; g.guest = null; g.parcel = null; g.quakes = []; g.alarm = 0; g.can = null; g.ball = null; g.fly = null;
  furnish(g); g.cat = newCat(g.cat.id);
  return true;
}
/** Tu mano: devuelve la cosa un paso hacia dentro. Pierde valor y el gato se pica. */
function shove(g, i) {
  const o = g.shelf[i], c = g.cat;
  if (!o || o.depth >= 2) return false;
  o.depth++;
  for (const q of stackOf(o)) q.age = Math.min(q.age, ITEMS[q.id].time) * 0.85;
  g.stats.shoves++;
  if (c.slot === i && STALK.includes(c.state) && c.state !== "walk") { c.stubborn = Math.min(4, c.stubborn + 1); go(c, "glare", 0.8); }
  return true;
}
/** Acariciar: descansa más. Si es un gato de visita, a la tercera se queda. */
function pet(g) {
  const c = g.cat;
  if (!["rest", "sleep", "purr"].includes(c.state)) return false;
  if (g.time > c.petted + 8) { c.t += 2.5; c.petted = g.time; }
  return true;
}
function petGuest(g, ev = []) {
  const v = g.guest;
  if (!v || ["in", "out", "stay"].includes(v.state)) return false;
  v.pets++; v.t += 1.2;
  if (v.pets >= 3 && !g.crowd.includes(v.id)) { g.crowd.push(v.id); go(v, "stay", 1.6); ev.push({ type: "adopt", id: v.id }); }
  return true;
}

/** Lo que paga cada mano: la tuya, la mitad. La gracia es que lo tire él. */
const BY = { hand: 0.5, guest: 2 };
function fall(g, o, slot, by, ev) {
  const pieces = ITEMS[o.id].pile ?? 1;
  g.chain = g.time < g.chainUntil ? g.chain + pieces : pieces; g.chainUntil = g.time + 1.3;
  let times = (1 + Math.min(4, (g.chain - 1) / 2)) * (BY[by] ?? 1);
  if (g.up.rug) times *= 1.4;
  if (!BY[by] && has(g, "alcurnia")) times *= 1.5;
  if (g.chain === 2) g.stats.chains++;
  if (by === "leap") g.stats.hits++;
  ev.push({ type: "fall", slot, item: Object.assign(o, { up: null }), won: Math.max(1, Math.round(pay(g, o) * times)), chain: g.chain, by, gold: ripe(o) >= 1 });
}
function drop(g, i, by, ev) {
  const list = stackOf(g.shelf[i]), any = (k) => list.some((o) => ITEMS[o.id][k]);
  g.shelf[i] = null;
  const level = levelOf(i);
  if (any("heavy")) g.quakes.push({ t: 0.5, slots: [i - 1, i + 1].filter((n) => levelOf(n) === level) });
  if (level === 1) g.quakes.push({ t: 0.16, slots: [i - 3], bonk: true });
  if (any("alarm")) g.alarm = 0.6;
  for (const o of list) fall(g, o, i, by, ev);
  return { milk: any("milk") };
}
/** Se cobra al romperse, no al caer: entre medias la puedes atrapar. */
function settle(g, e, paid = 0) {
  const { item: o, won } = e, seen = (g.album[o.id] ??= { n: 0, gold: false });
  g.floor += won - paid; g.here += won; seen.n++; seen.gold ||= e.gold; e.first = seen.n === 1;
  g.stats.falls++; g.stats.earned += won; g.stats.best = Math.max(g.stats.best, won);
  if (e.gold) g.stats.golden++;
}
/** Atraparla al vuelo: vuelve a tu mano y vale una cuarta parte más. */
function rescue(g, e, ev) {
  const o = e.item; if (e.by !== "hand") o.bonus = Math.min(2, (o.bonus ?? 1) + 0.25); g.chainUntil = -1;
  if (e.by === "paw" || e.by === "leap") tease(g, ev);
  return o;
}
/** Un gato a media trastada se queda con las ganas si la cosa ya no está. */
function push(g, i, by, ev) {
  const o = g.shelf[i];
  if (--o.depth < 0) return drop(g, i, by, ev);
  ev.push({ type: "tap", slot: i });
  return null;
}

function pick(g, r) {
  const list = g.shelf.map((o, i) => o && { i, pay: worth(g, o), w: (1 + Math.log10(worth(g, o))) * [3, 1.4, 1][o.depth] * (levelOf(i) !== g.cat.level ? 1 : Math.abs(slotX(i) - g.cat.x) < 130 ? 3 : 1.5) }).filter(Boolean);
  if (g.cat.revenge) return list.sort((a, b) => b.pay - a.pay)[0].i;
  let n = r() * list.reduce((s, o) => s + o.w, 0);
  for (const o of list) if ((n -= o.w) <= 0) return o.i;
  return list[0].i;
}
const richest = (g) => g.shelf.reduce((a, o, i) => (o && (a < 0 || worth(g, o) > worth(g, g.shelf[a])) ? i : a), -1);
/** Dónde se pone para llegar a un hueco, y hacia dónde mira. */
function stance(x, from, level) {
  const { x0, x1 } = BOARDS[level], left = x - STANCE, right = x + STANCE;
  return left < x0 + 24 ? right : right > x1 - 24 ? left : Math.abs(left - from) < Math.abs(right - from) ? left : right;
}
function stalk(g, r) {
  const c = g.cat;
  if (!g.shelf.some(Boolean)) { c.revenge = false; return go(c, "sleep"); }
  c.slot = pick(g, r); c.stubborn = 0;
  c.target = stance(slotX(c.slot), c.x, levelOf(c.slot));
  go(c, "walk");
}
function tease(g, ev) {
  const c = g.cat;
  if (++c.teased < 3 || !g.shelf.some(Boolean)) return;
  c.teased = 0; c.revenge = true; g.stats.revenges++;
  ev.push({ type: "revenge" });
}

/** Un paso hacia `to` en la repisa `level`; si está en la otra, primero va al sitio del salto. */
const DOOR = [578, 648];
function travel(c, to, level, v, dt) {
  const goal = c.level === level ? to : DOOR[c.level], d = goal - c.x;
  c.x += clamp(d, -v * dt, v * dt);
  if (Math.abs(d) > 3) c.side = Math.sign(d);
  if (Math.abs(d) > v * dt) return false;
  if (c.level === level) return true;
  c.hop = { from: c.level, to: level, back: c.state, t: 0 };
  return false;
}
const inReach = (l) => l.x > BOARDS[0].x0 - 90 && l.x < BOARDS[0].x1 + 90 && l.y > -560;
const lightLevel = (g, l) => (g.up.alta && l.x > BOARDS[1].x0 - 10 && l.y < BOARDS[1].y + 40 ? 1 : 0);
/** Se agacha al lado del punto, no encima: así se le ve la cara. */
const besideDot = (c, l, level) => clamp(l.x + (c.x <= l.x ? -54 : 54), BOARDS[level].x0 + 26, BOARDS[level].x1 - 26);
const onBoard = (l, level) => l.y < BOARDS[level].y + 14 && l.y > BOARDS[level].y - 130;

/** Lo que se le va detrás: tu láser, el ovillo parado en la repisa o una mosca posada. */
function lureOf(g) {
  if (g.laser.on) return { x: g.laser.x, y: g.laser.y, held: g.laser.held, kind: "laser" };
  if (g.ball?.still > 0) return { x: g.ball.x, y: g.ball.y, held: g.ball.still, kind: "ball" };
  if (g.fly?.sat > 0) return { x: g.fly.x, y: g.fly.y, held: g.fly.sat, kind: "fly" };
  return null;
}

/* ---- Lo que le haces al gato */
const LOOSE = ["hop", "leap", "zoom", "held", "startle", "unbox"];
/** Cogerlo en brazos. A la cuarta seguida, araña. */
function grabCat(g, ev) {
  const c = g.cat;
  if (c.hop || LOOSE.includes(c.state) || c.revenge) return false;
  if (++c.annoy > 3.4) { c.annoy = 0; c.revenge = g.shelf.some(Boolean); ev.push({ type: "scratch" }); go(c, "glare0", 0.9); return false; }
  c.slot = -1; go(c, "held");
  return true;
}
/** Soltarlo en la repisa, o en la caja. Si cae desde arriba sobre algo, lo tira. */
function dropCat(g, x, level, high, ev) {
  const c = g.cat;
  if (level === "box") { c.level = 0; c.x = 900; return go(c, "boxed", 14); }
  const b = BOARDS[level]; c.level = level; c.x = clamp(x, b.x0 + 26, b.x1 - 26); go(c, "check", 0.9); c.fx = c.x;
  if (high) g.shelf.forEach((o, i) => { if (o && levelOf(i) === level && Math.abs(slotX(i) - c.x) < 40) drop(g, i, "cat", ev); });
}
/** Tocarlo: cabeza, nariz, barriga o cola. */
function poke(g, zone, ev) {
  const c = g.cat;
  if (c.hop || LOOSE.includes(c.state) || ["boxed", "chase", "check", "wiggle", "bite", "sneeze", "wet"].includes(c.state)) return false;
  if (zone === "head") return pet(g);
  const calmNow = ["rest", "sleep", "purr", "groom", "gloat"].includes(c.state);
  if (zone === "nose") { if (!calmNow) return false; go(c, "sneeze", 1); }
  if (zone === "belly") { go(c, "bite", 0.9); c.annoy += 0.5; }
  if (zone === "tail") { c.revenge = false; go(c, "startle", 1.5); tease(g, ev); }
  return true;
}
/** Agua: se aparta de un salto y deja lo que estuviera haciendo. */
function soak(g, x, ev) {
  const c = g.cat;
  if (c.hop || LOOSE.includes(c.state) || ["boxed", "wet"].includes(c.state)) return false;
  c.revenge = false; c.slot = -1; c.side = c.x < x ? -1 : 1; go(c, "wet", 0.55); tease(g, ev);
  return true;
}
function feed(g, x, level) { const b = BOARDS[level]; g.can = { x: clamp(x, b.x0 + 40, b.x1 - 40), level }; }
function catnip(g) {
  const c = g.cat;
  if (c.hop || LOOSE.includes(c.state)) return false;
  c.revenge = false; c.nip = true; go(c, "wiggle", 1.1); return true;
}
const flyPrize = (g) => cost(g, 25);

function flyStep(g, dt, r, ev) {
  if (!g.fly) { if ((g.nextFly -= dt) <= 0 && g.shelf.some(Boolean)) { g.fly = { x: 1000, y: -420, tx: 700, ty: -430, t: 3, sat: 0, rounds: 0 }; ev.push({ type: "fly" }); } return; }
  const f = g.fly; f.t -= dt;
  if (f.sat > 0) { f.sat += dt; if (f.t <= 0 || !g.shelf[f.slot]) { f.sat = 0; f.t = between(r, 2.5, 5); f.slot = -1; } return; }
  const d = Math.hypot(f.tx - f.x, f.ty - f.y);
  if (d < 14) {
    if (f.landing && g.shelf[f.slot]) { f.landing = false; f.sat = 0.01; f.t = between(r, 3.5, 6); f.rounds++; return; }
    const spots = g.shelf.map((o, i) => (o ? i : -1)).filter((i) => i >= 0);
    if (f.rounds >= 3) { f.tx = 1100; f.ty = -620; if (f.y < -600) { g.fly = null; g.nextFly = between(r, 45, 80); } return; }
    if (f.t <= 0 && spots.length) { f.slot = spots[Math.floor(r() * spots.length)]; f.landing = true; f.tx = slotX(f.slot); f.ty = BOARDS[levelOf(f.slot)].y - Math.min(118, tall(g.shelf[f.slot]) + 6); }
    else { f.landing = false; f.tx = between(r, 400, 900); f.ty = between(r, -520, -260); }
    return;
  }
  const v = Math.min(d, 230 * dt); f.x += ((f.tx - f.x) / d) * v; f.y += ((f.ty - f.y) / d) * v;
}
function scareFly(g) { const f = g.fly; if (!f) return; f.sat = 0; f.landing = false; f.slot = -1; f.t = 2.5; f.tx = f.x > 640 ? 420 : 880; f.ty = -500; }

function step(g, dt, r = Math.random) {
  const ev = [], c = g.cat, l = g.laser;
  g.time += dt;
  g.shelf.forEach((o, i) => {
    if (!o) return;
    const cosy = c.state === "purr" && levelOf(i) === c.level && Math.abs(slotX(i) - c.x) < 150;
    for (const q of stackOf(o)) q.age += dt * (cosy ? 3 : 1);
    o.cosy = cosy;
  });

  if (l.on) {
    l.power -= dt; l.held += dt; g.stats.laser += dt;
    if (l.power <= 0) { l.power = 0; l.on = false; ev.push({ type: "flat" }); }
  } else { l.held = 0; l.power = Math.min(LIGHT.max, l.power + (dt * LIGHT.max) / LIGHT.refill); }

  for (const q of g.quakes) if ((q.t -= dt) <= 0) {
    ev.push({ type: q.bonk ? "bonk" : "quake" });
    for (const i of q.slots) if (g.shelf[i]) push(g, i, "quake", ev);
  }
  g.quakes = g.quakes.filter((q) => q.t > 0);
  if (g.alarm > 0 && (g.alarm -= dt) <= 0) { ev.push({ type: "ring" }); c.revenge = false; c.hop = null; go(c, "startle", 2.6); }

  if ((g.nextParcel -= dt) <= 0 && !g.parcel) { g.parcel = { id: houseOf(g).rare, x: between(r, 420, 860) }; g.nextParcel = 170; ev.push({ type: "parcel" }); }
  if (!g.guest && (g.nextGuest -= dt) <= 0) {
    const strays = Object.keys(CATS).filter((id) => CATS[id].stray && !g.crowd.includes(id));
    g.nextGuest = 120;
    if (strays.length && g.shelf.some(Boolean)) { g.guest = { ...newCat(strays[Math.floor(r() * strays.length)]), x: 1040, state: "in", t: 0.9, side: -1, pets: 0 }; ev.push({ type: "guest", id: g.guest.id }); }
  }
  if (g.guest) guestStep(g, dt, ev);
  flyStep(g, dt, r, ev);
  if (g.ball) g.ball.still = g.ball.lying ? g.ball.still + dt : 0;
  c.annoy = Math.max(0, c.annoy - dt / 14);
  if (c.state === "held") return ev;
  const lure = lureOf(g);

  if (g.ball && !g.ball.lying && !c.revenge && !c.hop && ["rest", "gloat", "groom", "lost", "check"].includes(c.state) && Math.abs(g.ball.x - c.x) < 420 && g.ball.y < -150) go(c, "play");
  const busy = ["leap", "check", "startle", "chase", "wiggle", "zoom", "boxed", "unbox", "wet", "eat", "bite", "sneeze", "glare0"].includes(c.state);
  if (g.can && !busy && !c.hop && !c.revenge && !["feast", "tap", "hold"].includes(c.state)) { c.slot = -1; c.target = stance(g.can.x, c.x, g.can.level); go(c, "feast"); }
  if (lure && lure.held > (["sleep", "purr"].includes(c.state) ? 0.9 : 0.22) && inReach(lure) && !c.revenge && !c.hop && !busy && c.state !== "feast") {
    c.lure = lure.kind; c.near = 0; c.leapt = false; c.stubborn = 0; go(c, "chase");
  }

  c.at += dt;
  if (c.hop) { // En el aire, entre repisas
    const h = c.hop; h.t += dt / 0.42; c.x += clamp(DOOR[h.to] - c.x, -210 * dt, 210 * dt); c.side = h.to ? 1 : -1;
    if (h.t >= 1) { c.level = h.to; c.x = DOOR[h.to]; c.hop = null; ev.push({ type: "hop" }); }
    return ev;
  }
  c.t -= dt;
  if (STALK.includes(c.state) && !g.shelf[c.slot]) { c.revenge = false; rest(g, r, 1.5, 3); return ev; }
  g.nextZoom -= dt;
  const quick = (1 + 0.35 * c.stubborn) * (c.revenge ? 1.6 : 1), done = c.t <= 0;

  switch (c.state) {
    case "rest":
      if (!done) break;
      if (g.nextZoom <= 0 && g.shelf.filter((o, i) => o && levelOf(i) === c.level).length >= 2) {
        g.nextZoom = between(r, 65, 95) * (has(g, "locura") ? 0.5 : 1); go(c, "wiggle", 1.9); ev.push({ type: "wiggle" });
      } else if (g.shelf.some(Boolean) && r() < (has(g, "ronroneo") ? 0.45 : 0.15)) go(c, "purr", between(r, 8, 12));
      else stalk(g, r);
      break;
    case "purr": if (done) rest(g, r, 2, 4); break;
    case "walk":
      if (travel(c, c.target, levelOf(c.slot), c.revenge ? 280 : 140, dt)) { c.side = c.target < slotX(c.slot) ? 1 : -1; go(c, "stare", 0.9 / quick); }
      break;
    case "stare": if (done) go(c, "you", 1.05 / quick); break;
    case "you": case "glare": if (done) go(c, "lift", 0.5 / quick); break;
    case "lift": if (done) go(c, "hold", between(r, 0.35, 1.4) / quick); break;
    case "hold": if (done) go(c, "tap", 0.3); break;
    case "tap": {
      if (!done) break;
      const o = g.shelf[c.slot];
      if (ITEMS[o.id].prickly && !o.pricked) { o.pricked = true; ev.push({ type: "ouch" }); go(c, "ouch", 1.3); break; }
      o.pricked = false;
      const fell = push(g, c.slot, "paw", ev);
      if (!fell) { go(c, "you", 0.7 / quick); break; }
      if (has(g, "manazas") && r() < 0.4) for (const i of [c.slot - 1, c.slot + 1]) if (g.shelf[i] && levelOf(i) === c.level && Math.abs(slotX(i) - c.x) < 160) { push(g, i, "paw", ev); break; }
      c.revenge = false; c.teased = 0; go(c, "gloat", fell.milk ? 4.5 : 1.6);
      break;
    }
    case "ouch": if (done) go(c, "you", 0.8 / quick); break;
    case "gloat": if (done) go(c, "groom", 2.2); break;
    case "groom": case "startle": if (done) rest(g, r); break;
    case "wiggle": if (done) { const b = BOARDS[c.level]; c.side = c.x < (b.x0 + b.x1) / 2 ? 1 : -1; c.laps = c.nip ? 4 : 2; c.nip = false; c.passed = []; go(c, "zoom"); g.stats.zooms++; } break;
    case "zoom": { // Los cinco minutos de locura: corre de punta a punta y arrasa
      const b = BOARDS[c.level], was = c.x;
      c.x += c.side * 620 * dt;
      g.shelf.forEach((o, i) => { if (o && levelOf(i) === c.level && (slotX(i) - was) * (slotX(i) - c.x) <= 0 && !c.passed.includes(o.uid)) { c.passed.push(o.uid); push(g, i, "zoom", ev); } });
      if (c.x > b.x1 - 30 || c.x < b.x0 + 30) { c.x = clamp(c.x, b.x0 + 30, b.x1 - 30); c.side *= -1; c.passed = []; if (--c.laps <= 0) go(c, "groom", 2.6); }
      break;
    }
    case "chase": {
      if (!lure || !inReach(lure)) { if (c.lure === "laser" && c.at > 0.7 && !c.leapt) tease(g, ev); go(c, "lost", 1.3); break; }
      const level = lightLevel(g, lure);
      if (level !== c.level) { travel(c, lure.x, level, 480, dt); break; }
      c.low = !onBoard(lure, level);
      const to = besideDot(c, lure, level);
      travel(c, to, level, 430, dt);
      if (Math.abs(lure.x - c.x) > 8) c.side = Math.sign(lure.x - c.x);
      c.near = Math.abs(to - c.x) < 26 ? c.near + dt : Math.max(0, c.near - 2 * dt);
      if (!c.low && c.near > 0.5) { c.fx = lure.x; c.leapt = true; go(c, "leap", 0.3); ev.push({ type: "leap" }); }
      break;
    }
    case "leap": {
      const b = BOARDS[c.level], reach = REACH * (has(g, "zarpazo") ? 1.9 : 1);
      c.x += clamp(clamp(c.fx, b.x0 + 26, b.x1 - 26) - c.x, -260 * dt, 260 * dt);
      if (!done) break;
      const hit = g.shelf.map((o, i) => (o && levelOf(i) === c.level && Math.abs(slotX(i) - c.fx) < reach ? i : -1)).filter((i) => i >= 0);
      for (const i of hit) drop(g, i, "leap", ev);
      if (c.lure === "ball") ev.push({ type: "kick" });
      if (c.lure === "fly" && g.fly) { if (r() < 0.4) { ev.push({ type: "gulp", x: g.fly.x, y: g.fly.y, won: flyPrize(g) }); g.fly = null; g.nextFly = between(r, 45, 80); } else scareFly(g); }
      if (hit.length) c.teased = 0; else { ev.push({ type: "miss" }); if (c.lure === "laser") tease(g, ev); }
      go(c, "check", 1.1);
      break;
    }
    case "play": { // Corre por debajo del ovillo para devolverlo
      const b = BOARDS[c.level], q = g.ball;
      if (!q || q.lying || q.y > b.y + 30 || Math.abs(q.x - c.x) > 520) { rest(g, r, 2, 4); break; }
      travel(c, clamp(q.x, b.x0 + 26, b.x1 - 26), c.level, 300, dt); break;
    }
    case "feast": if (!g.can) rest(g, r, 1, 2); else if (travel(c, c.target, g.can.level, 260, dt)) { c.side = c.target < g.can.x ? 1 : -1; go(c, "eat", 3.4); } break;
    case "eat": if (done) { g.can = null; ev.push({ type: "burp" }); go(c, "purr", 13); } break;
    case "boxed": if (done) { c.x = 1040; c.side = -1; go(c, "unbox", 0.9); } break;
    case "unbox": c.x = 1040 - 140 * clamp(c.at / 0.9, 0, 1); if (done) rest(g, r, 1.5, 3); break;
    case "wet": { const b = BOARDS[c.level]; c.x = clamp(c.x + c.side * 330 * dt, b.x0 + 26, b.x1 - 26); if (done) go(c, "groom", 2.8); break; }
    case "bite": if (done) rest(g, r, 1, 2.5); break;
    case "glare0": if (done) { if (c.revenge) stalk(g, r); else rest(g, r, 2, 4); } break;
    case "sneeze": if (done) { // El estornudo empuja lo que tenga delante
      ev.push({ type: "achoo" });
      const near = g.shelf.map((o, i) => (o && levelOf(i) === c.level && (slotX(i) - c.x) * c.side > 0 && Math.abs(slotX(i) - c.x) < 150 ? i : -1)).filter((i) => i >= 0).sort((a, b) => Math.abs(slotX(a) - c.x) - Math.abs(slotX(b) - c.x));
      for (const i of near.slice(0, 2)) push(g, i, "cat", ev);
      rest(g, r, 1.5, 3);
    } break;
    case "check": case "lost": if (done) { if (c.revenge) stalk(g, r); else rest(g, r, 3, 6); } break;
    case "sleep":
      if (g.shelf.some(Boolean)) { go(c, "rest", 2); break; }
      if ((c.purr = (c.purr ?? 0) + dt) >= 2) { c.purr = 0; g.money += 2 ** g.moves; ev.push({ type: "purr" }); }
      break;
  }
  return ev;
}

/** El gato de fuera: entra por la caja, tira lo más caro y se va. */
function guestStep(g, dt, ev) {
  const v = g.guest; v.at += dt; v.t -= dt;
  const done = v.t <= 0, off = () => go(v, "out", 1);
  switch (v.state) {
    case "in": v.x = 1040 - 140 * clamp(v.at / 0.9, 0, 1); if (done) go(v, "look", 2.6); break;
    case "look": if (done) {
      const low = g.shelf.map((o, i) => (o && i < 6 ? i : -1)).filter((i) => i >= 0).sort((a, b) => worth(g, g.shelf[b]) - worth(g, g.shelf[a]));
      if (!low.length) { off(); break; }
      v.slot = low[0]; v.target = stance(slotX(v.slot), v.x, 0); go(v, "walk");
    } break;
    case "walk": if (travel(v, v.target, 0, 120, dt)) { v.side = v.target < slotX(v.slot) ? 1 : -1; go(v, "you", 1.6); } break;
    case "you": if (done) go(v, "lift", 0.9); break;
    case "lift": if (done) go(v, "tap", 0.3); break;
    case "tap": if (done) { if (g.shelf[v.slot]) drop(g, v.slot, "guest", ev); go(v, "gloat", 1.8); } break;
    case "gloat": case "stay": if (done) { if (v.state === "stay") g.guest = null; else go(v, "leave"); } break;
    case "leave": if (travel(v, 900, 0, 160, dt)) { v.side = 1; off(); } break;
    case "out": v.x = 900 + 140 * clamp(v.at / 0.9, 0, 1); if (done) g.guest = null; break;
  }
}
/* Fin de las reglas */
