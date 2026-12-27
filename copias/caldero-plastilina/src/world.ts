import { formatNumber, isHidden } from "@testgames/core";
import { BOLT_REACH, CAT as MISCHIEF } from "./balance.ts";
import { fromCell, INKS, MIDDLE, RADIUS, type Ink } from "./brew.ts";
import { bottlePiece } from "./people.ts";
import { GUEST_IDS, type ReactionId } from "./drinkers.ts";
import { BOWLS, clamp, FLOOR, inPot, POT, RACK, SCENE, SHROOMS, SPOTS, type Point } from "./layout.ts";
import { actor, CAST, SAYS, type Actor, type CatActor, type Fx, type Guest, type Mood } from "./people.ts";
import { isStill, sayRecipe, WITCH_IDS, type WitchId } from "./recipes.ts";
import { type Bottle, type Bottled, type Game, type Happening } from "./sim.ts";
import type { Noise } from "./sound.ts";
import type { Voice } from "./voice.ts";

const G = 1500;
const SUBSTEP = 1 / 60;
const EFFECT_S = 14;
const TIPSY_S = 8;
const COVEN_S = 5.2;
/** Lo que aguanta una botella llena en el suelo antes de que se la beba una bruja. */
const FORGOTTEN_S = 45;
const BAT_EVERY = [90, 150] as const;
const MOON_REST_S = 180;
/** Los seis colores de cerca: lo que le pasa al gato si cae en ellos o se come uno. */
const BY_HUE: Readonly<Record<number, ReactionId>> = { 1: "humo", 2: "luz", 3: "nieve", 4: "barba", 5: "sapo", 6: "flota", 7: "oro", 8: "plano" };

export interface Item extends Point {
  type: "food" | "bottle";
  /** La comida, por su color. */
  ink: Ink | 0;
  bottle: Bottle | null;
  vx: number;
  vy: number;
  r: number;
  sq: number;
  vs: number;
  held: boolean;
  /** Segundos que lleva quieto en el suelo. */
  rest: number;
  /** Va por delante del caldero: ya no puede caer dentro. */
  front: boolean;
  /** No le da a nadie por el camino. */
  tame: boolean;
  /** Quien estaba delante al cogerlo: no cuenta como diana. */
  skip: Actor | null;
  /** Dónde cae si se suelta sobre la boca. */
  aim: Point | null;
  filled: number;
}
export interface Bit extends Point {
  /** Una pieza, una gota, un copo o un letrero. */
  look: { piece: string } | { drop: string } | { flake: true } | { text: string };
  vx: number;
  vy: number;
  g: number;
  r: number;
  vr: number;
  k: number;
  grow: number;
  t: number;
  life: number;
}
interface Flight {
  piece: string;
  k: number;
  from: Point;
  to: () => Point;
  up: number;
  t: number;
  long: number;
  land: () => void;
}
interface Money extends Point {
  star: boolean;
  worth: number;
  vx: number;
  vy: number;
  t: number;
  floor: number;
  /** Va hacia el cartel. */
  going: boolean;
}
export interface Bubble extends Point {
  k: number;
  big: number;
  t: number;
  phase: number;
  hue: number;
}
export interface Bat extends Point {
  ink: Ink;
  food: Ink | 0;
  t: number;
  vy: number;
  hit: boolean;
}
interface Bouncy {
  sq: number;
  v: number;
}
const rnd = (a: number, b: number): number => a + Math.random() * (b - a);
const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;
export const spotOf = ({ x, y }: Point): Point => ({ x: POT.x + fromCell(x) * POT.rx, y: POT.y + fromCell(y) * POT.ry });
export const cellOf = ({ x, y }: Point): Point => ({ x: ((x - POT.x) / POT.rx) * RADIUS + MIDDLE, y: ((y - POT.y) / POT.ry) * RADIUS + MIDDLE });

export type World = ReturnType<typeof createWorld>;
/** Todo lo que se mueve. La partida no sabe nada de esto: aquí se ve lo que ella cuenta, y se le dice lo que haces. */
export function createWorld(game: Game, voice: Voice, witches: Record<WitchId, Actor>, options: { calm: () => boolean; noise: (noise: Noise) => void; changed: () => void }) {
  const { calm, noise, changed } = options;
  const cat: CatActor = { ...actor("cat", SPOTS.nap.x, SPOTS.nap.y), state: "nap", dir: 1, vx: 0, vy: 0, swing: 0, pet: false, out: false };
  const world = {
    now: 0,
    awake: false,
    pointer: { x: -999, y: -999, vx: 0, vy: 0 },
    /** Lo que llevas en la mano: una cosa, el gato, la cuchara... */
    hand: null as "item" | "cat" | "spoon" | "moon" | "hat" | "other" | null,
    items: [] as Item[],
    bits: [] as Bit[],
    flights: [] as Flight[],
    money: [] as Money[],
    bubbles: [] as Bubble[],
    guests: [] as Guest[],
    witches,
    cat,
    bat: null as Bat | null,
    bolt: null as (Point & { t: number }) | null,
    /** Segundos de aquelarre; `null`, ninguno. */
    coven: null as number | null,
    spoon: spotOf(game.spoon),
    bellows: 0,
    wobble: { sq: 0, v: 0 } as Bouncy,
    hut: { sq: 0, v: 0 } as Bouncy,
    sign: { sq: 0, v: 0 } as Bouncy,
    book: { sq: 0, v: 0 } as Bouncy,
    charms: { sq: 0, v: 0 } as Bouncy,
    shrooms: SHROOMS.map((s) => ({ ...s, sq: 0, v: 0 })),
    moon: { dy: 0, v: 0, rest: 0 },
    lamp: true,
    /** Cuánto lleva sin tocar nada quien juega. */
    idle: 0,
  };
  const chatter = { text: "", at: 0, who: "bruma" as WitchId };
  let [bubbleIn, smokeIn, guestIn, batIn, goal] = [0, 0, 0.8, 60, null as Item | null];
  let lastKind: string | null = null;
  const everyone = (): Actor[] => [...Object.values(witches), ...world.guests, cat];
  const waiting = (): Guest[] => world.guests.filter((g) => !g.served && (g.state === "wait" || g.state === "in"));

  // --- Lo que salta ---
  function bit(look: Bit["look"], x: number, y: number, more: Partial<Bit> = {}): void {
    if (world.bits.length < 140) world.bits.push({ look, x, y, vx: 0, vy: 0, g: G, r: 0, vr: 0, k: 1, grow: 0, t: 0, life: 0.9, ...more });
  }
  const DROPS = ["#5b4a68", "#dd4630", "#efb42c", "#3f74c9", "#ec7f2b", "#55a24c", "#8450a4", "#ffeb9a", "#8d7a4f"];
  function splash(x: number, y: number, hue: number, n = 9): void {
    for (let i = 0; i < n; i++) bit({ drop: DROPS[hue]! }, x + rnd(-14, 14), y, { vx: rnd(-170, 170), vy: rnd(-460, -170), k: rnd(0.5, 1.1), life: 0.8 });
  }
  const smoke = (piece: "puff" | "soot", x: number, y: number, more: Partial<Bit> = {}) => bit({ piece }, x, y, { g: -120, vx: rnd(-20, 20), vy: -40, k: rnd(0.4, 0.8), life: 1.1, grow: 0.7, ...more });
  const poke = (a: Actor, v = 7): void => void (a.vs += v);
  /** Lo que ya está en la partida, a la vista: las monedas vuelan hasta el cartel. */
  function pay(x: number, y: number, total: number, coins: number, star = false): void {
    if (isHidden() || calm()) return;
    for (let i = 0; i < coins; i++) world.money.push({ x: x + rnd(-10, 10), y, star, worth: total / coins, vx: rnd(-190, 90), vy: star ? rnd(-160, 60) : rnd(-520, -260), t: 0, floor: FLOOR + rnd(-14, 8), going: false });
  }
  const label = (text: string, x: number, y: number): void => bit({ text }, x, y, { g: 0, vy: -34, life: 1.8 });
  function look(a: Actor, mood: Mood, seconds: number): void {
    [a.mood, a.moodUntil] = [mood, world.now + seconds];
  }
  function fly(piece: string, k: number, from: Point, to: () => Point, up: number, land: () => void): void {
    if (isHidden() || calm()) return land();
    world.flights.push({ piece, k, from, to, up, t: 0, long: 0.55 + Math.hypot(to().x - from.x, to().y - from.y) / 2200, land });
  }

  // --- El caldero ---
  /** El color que manda ahí dentro. 8, si no manda ninguno; 0, si casi no hay nada. */
  function potHue(): number {
    if (game.brew.filled < 0.1) return 0;
    const shares = game.brew.shares();
    const top = shares.indexOf(Math.max(...shares));
    return shares[top]! >= 0.55 ? top + 1 : 8;
  }
  /** Una comida entra en el líquido, o rebota si no cabe. */
  function sink(ink: Ink, at: Point): void {
    noise("plop");
    world.wobble.v += 2.4;
    if (game.drop(ink, cellOf(at).x, cellOf(at).y)) return splash(at.x, at.y - 4, ink, 10);
    voice.say("retama", "¡No cabe más! Moja una botella.", 3);
    splash(at.x, at.y, ink, 5);
    const it = spawn({ type: "food", ink, x: at.x, y: at.y - 60 });
    hop(it, 470);
  }
  function spawn(what: Pick<Item, "type" | "x" | "y"> & Partial<Item>): Item {
    const it: Item = { ink: 0, bottle: null, vx: 0, vy: 0, r: 0, sq: 0.2, vs: 0, held: false, rest: 0, front: false, tame: false, skip: null, aim: null, filled: -9, ...what };
    world.items.push(it);
    return it;
  }
  const remove = (it: Item): void => void (world.items = world.items.filter((i) => i !== it));
  /** Sale del caldero de un salto y cae delante, sin darle a nadie. */
  function hop(it: Item, x: number): void {
    Object.assign(it, { y: POT.y - 60, vy: -560, vx: (x - it.x) / 1.05, tame: true, front: true, rest: 0, held: false });
  }
  /** Se moja una botella vacía. Devuelve si se ha llenado. */
  function dip(it: Item): boolean {
    const hue = potHue();
    const bottle = game.dip();
    if (!bottle) {
      if (!voice.busy) voice.say("retama", game.brew.filled < 0.02 ? "¿Embotellar qué? Está vacío." : "Con eso no llena ni un dedal. Echa más.", 3);
      return false;
    }
    noise("glug");
    it.bottle = bottle;
    it.sq = 0.4;
    it.filled = world.now;
    splash(it.x, POT.y, hue, 8);
    for (let i = 0; i < bottle.stars; i++) bit({ piece: "star" }, it.x + (i - (bottle.stars - 1) / 2) * 34, POT.y - 50, { vy: -190, g: 210, k: 0.8, vr: 1.5, life: 1.3 });
    changed();
    return true;
  }

  // --- Dar de beber ---
  function enchant(a: Actor, id: ReactionId, seconds: number, cats = false): void {
    a.fx = { id, t: 0, dur: seconds, whiskers: cats } satisfies Fx;
    look(a, "smile", 0);
    poke(a, 9);
    noise("boing");
    if (id === "sapo" || id === "calabaza" || id === "ausente") for (let i = 0; i < 6; i++) smoke("puff", a.x + rnd(-40, 40), a.y - 60);
  }
  /** Ya se la ha bebido, y la partida lo tiene apuntado: esto es verlo. */
  function celebrate(a: Actor, done: Bottled, happy: boolean): void {
    const id = done.recipe?.effect ?? "plano";
    const guest = world.guests.find((g) => g === a);
    enchant(a, id, guest ? (happy ? Infinity : TIPSY_S) : EFFECT_S, done.whiskers);
    const top = a.y - CAST[a.kind].tall;
    label(`+${formatNumber(Math.max(1, done.pays))}${done.lucky ? " ¡Trébol!" : ""}`, a.x + CAST[a.kind].wide * 0.8, top + 74);
    pay(a.x, a.y - 90, done.pays, clamp(3 + done.stars * 2, 3, 9));
    if (done.novel) bit({ piece: "star" }, a.x, top, { vy: -260, g: 420, vr: 3, k: 1.2, life: 1.4 });
    if (guest) {
      guest.served = happy;
      if (happy) {
        [guest.state, guest.stay] = ["show", 3.6];
        for (let i = 0; i < 4; i++) bit({ piece: "heart" }, a.x + rnd(-40, 40), a.y - 120, { vy: rnd(-200, -90), g: 60, k: 0.8, life: 1.3 });
      }
    }
    voice.say(a, guest && !happy ? pick(["No era esta, pero oye.", "Yo pedí otra. ¡Me la quedo!"]) : pick(a.kind === "cat" ? ["¿Miau?", "¡MIAAAU!"] : SAYS[id]), 2.8);
    if (done.fresh && done.recipe && game.found.size > 1) Object.assign(chatter, { text: `«${done.recipe.name}», ${["", "una estrella", "dos estrellas", "tres estrellas"][done.stars]}. Nueva en el libro.`, at: world.now + 2.9, who: a.kind === "bruma" ? "retama" : "bruma" });
    if (done.fresh) world.book.v += 6;
    changed();
  }
  /** Se la llevas a la boca. Devuelve si la acepta. */
  function give(a: Actor, it: Item): boolean {
    const guest = world.guests.find((g) => g === a);
    if (!it.bottle || a.drink > 0 || (guest && guest.state !== "wait") || a.formed < 1) return false;
    [a.drink, a.bottle] = [0.75, it.bottle];
    look(a, "oh", 0.8);
    noise("glug");
    remove(it);
    return true;
  }
  function swallow(a: Actor): void {
    const { bottle } = a;
    a.bottle = null;
    if (!bottle) return;
    const guest = world.guests.find((g) => g === a);
    const done = game.drink(bottle, a.kind, guest?.wish ?? null);
    celebrate(a, done, done.tip);
  }
  /** Va sola hasta quien la quiere; si nadie la quiere, a quien le toque. */
  function serve(it: Item): void {
    const { bottle } = it;
    if (!bottle) return;
    const guest = waiting().find((g) => g.state === "wait" && g.drink <= 0 && g.wish === bottle.recipe);
    const to = guest ?? witches[bottle.recipe?.who ?? "retama"];
    if (to.drink > 0) return;
    remove(it);
    fly(bottlePiece(bottle), 0.78, it, () => ({ x: to.x, y: to.y - 90 }), 90, () => {
      [to.drink, to.bottle] = [0.75, bottle];
      if (isHidden() || calm()) [to.drink] = [0.01];
    });
  }
  /** Las brujas han llenado una solas: ya está bebida y apuntada. */
  function served(done: Bottled): void {
    if (isHidden()) return;
    const guest = waiting().find((g) => g.state === "wait" && done.recipe !== null && g.wish === done.recipe);
    const to = guest ?? witches[done.recipe?.who ?? pick(WITCH_IDS)];
    if (guest) guest.served = true;
    fly(bottlePiece(done), 0.78, { x: POT.x, y: POT.y }, () => ({ x: to.x, y: to.y - 90 }), 150, () => celebrate(to, done, guest !== undefined));
  }

  // --- La cola ---
  function arrive(): void {
    const kind = pick(GUEST_IDS.filter((k) => k !== lastKind && !world.guests.some((g) => g.kind === k)));
    if (!kind) return;
    lastKind = kind;
    const guest: Guest = { ...actor(kind, SPOTS.door.x, SPOTS.door.y), state: "in", stay: 0, served: false, wish: null, formed: calm() ? 1 : 0 };
    world.guests.push(guest);
  }
  /** Cada uno pide lo que toca, por orden. */
  function ask(): void {
    const queue = waiting();
    const wishes = game.queue(Math.max(1, queue.length));
    queue.forEach((g, i) => (g.wish = wishes[i]!));
  }
  function stepGuests(dt: number): void {
    const queue = world.guests.filter((g) => g.state !== "out");
    let x = 0;
    queue.forEach((g, i) => {
      const { half } = CAST[g.kind];
      x = i ? x + CAST[queue[i - 1]!.kind].half + half : 1062 + half;
      if (g.state === "show") {
        if ((g.stay -= dt) <= 0) g.state = "out";
        return;
      }
      if (g.formed < 1) return;
      const far = x - g.x;
      g.walk = Math.abs(far) > 4;
      if (g.walk) g.x += Math.sign(far) * Math.min(Math.abs(far), 150 * dt);
      else if (g.state === "in") {
        g.state = "wait";
        poke(g, 4);
      }
    });
    for (const g of world.guests) {
      if (g.state !== "out") {
        if (g.formed < 1 && (g.formed += dt * 1.5) >= 0.55 && g.formed - dt * 1.5 < 0.55) poke(g, 10);
        g.formed = Math.min(1, g.formed);
        continue;
      }
      g.walk = g.x < SPOTS.door.x;
      if (g.walk) g.x += 130 * dt;
      else if ((g.formed -= dt * 1.8) <= 0) world.guests = world.guests.filter((other) => other !== g);
    }
    const most = !game.bottles ? 1 : game.bottles < 3 ? 2 : 3;
    if (world.coven === null && queue.length < most && (guestIn -= dt) <= 0) {
      arrive();
      guestIn = game.bottles < 3 ? 1.2 : rnd(3, 7);
    }
  }

  // --- El gato y el murciélago ---
  function stepCat(dt: number): void {
    const { pointer } = world;
    cat.walk = false;
    if (cat.state === "held") {
      cat.x += (pointer.x - cat.x) * Math.min(1, dt * 22);
      cat.y += (pointer.y + 44 - cat.y) * Math.min(1, dt * 22);
      cat.swing = clamp(pointer.vx / 1600, -0.5, 0.5);
      return;
    }
    if (cat.state === "fly") {
      const was = cat.y;
      cat.vy += G * dt;
      cat.x = clamp(cat.x + cat.vx * dt, 40, SCENE.w - 40);
      cat.y += cat.vy * dt;
      if (!cat.out && cat.vy > 0 && was < POT.y && cat.y > POT.y - 10 && inPot({ x: cat.x, y: POT.y }, 0.95)) {
        const hue = potHue();
        splash(cat.x, POT.y - 6, hue, 20);
        noise("plop");
        world.wobble.v += 3;
        Object.assign(cat, { vx: -330, vy: -760, out: true });
        enchant(cat, hue ? BY_HUE[hue]! : "nieve", TIPSY_S);
        voice.say(cat, "¡MIAAAU!", 2);
      } else if (cat.y > SPOTS.nap.y) {
        Object.assign(cat, { y: SPOTS.nap.y, state: "walk", swing: 0 });
        poke(cat, 9);
        noise("squish");
      }
      return;
    }
    if (cat.state === "rim") {
      cat.x += (SPOTS.rim.x - cat.x) * Math.min(1, dt * 9);
      cat.y += (SPOTS.rim.y - cat.y) * Math.min(1, dt * 9);
      cat.dir = 1;
      return;
    }
    const go = (x: number, speed: number): boolean => {
      const far = x - cat.x;
      if (Math.abs(far) < 5) return true;
      [cat.dir, cat.walk] = [far < 0 ? -1 : 1, true];
      cat.x += Math.sign(far) * Math.min(Math.abs(far), speed * dt);
      return false;
    };
    if (cat.state === "chase") {
      if (!goal || !world.items.includes(goal) || goal.held) cat.state = "walk";
      else if (go(goal.x, 260)) {
        remove(goal);
        noise("glug");
        enchant(cat, BY_HUE[goal.ink]!, 7);
        cat.state = "walk";
      }
    } else if (cat.state === "walk" && go(SPOTS.nap.x, 110)) [cat.state, cat.dir] = ["nap", 1];
  }
  /** Lo coges, lo sueltas o lo espantas: si estaba en el borde, paga. */
  function shoo(): boolean {
    const pays = game.shoo();
    if (!pays) return false;
    pay(cat.x, cat.y - 40, pays, 4);
    label(`+${formatNumber(pays)}`, cat.x, cat.y - 80);
    voice.say("centella", "¡Zape! Y ha soltado esto del susto.", 4);
    return true;
  }
  function stepBat(dt: number): void {
    const { bat } = world;
    if (!bat) {
      if (world.awake && game.bottles > 1 && world.idle < 20 && !world.hand && (batIn -= dt) <= 0) {
        const ink = pick(INKS.filter((i) => game.jars[i] >= 1));
        batIn = rnd(...BAT_EVERY);
        if (ink) world.bat = { x: -60, y: 120, ink, food: 0, t: 0, vy: 0, hit: false };
      }
      return;
    }
    bat.t += dt;
    if (bat.hit) {
      bat.vy += G * dt;
      bat.y += bat.vy * dt;
    } else {
      const bowl = BOWLS[bat.ink - 1]!;
      const [tx, ty] = bat.food ? [SCENE.w + 90, 90] : [bowl.x, bowl.y - 44];
      const far = Math.hypot(tx - bat.x, ty - bat.y);
      bat.x += ((tx - bat.x) / far) * 200 * dt;
      bat.y += ((ty - bat.y) / far) * 200 * dt + Math.sin(bat.t * 7) * 1.4;
      if (!bat.food && far < 16) {
        bat.food = bat.ink;
        game.jars[bat.ink] = Math.max(0, game.jars[bat.ink] - 1);
        if (!voice.busy) voice.say("retama", "¡Que me roba! ¡Dale!", 2.6);
      }
    }
    if (bat.y > SCENE.h + 60 || bat.x > SCENE.w + 70) world.bat = null;
  }
  function swat(): void {
    const { bat } = world;
    if (!bat || bat.hit) return;
    noise("squish");
    const pays = game.toy("bat");
    pay(bat.x, bat.y, pays, 5);
    label(`+${formatNumber(pays)}`, bat.x, bat.y - 30);
    if (bat.food) spawn({ type: "food", ink: bat.food, x: bat.x, y: bat.y, vx: 40, vy: -100, tame: true });
    for (let i = 0; i < 5; i++) smoke("puff", bat.x, bat.y);
    Object.assign(bat, { hit: true, vy: -200 });
  }

  // --- Lo suelto ---
  const over = (a: Actor, { x, y }: Point): boolean => {
    const [{ wide, tall }, foot] = [CAST[a.kind], a.y + a.lifted];
    return Math.abs(x - a.x) < wide && y < foot + 6 && y > foot - tall;
  };
  function stepItem(it: Item, dt: number): void {
    const { pointer } = world;
    it.vs += (-260 * it.sq - 13 * it.vs) * dt;
    it.sq += it.vs * dt;
    if (it.held) {
      const was = it.x;
      it.x += (pointer.x - it.x) * Math.min(1, dt * 26);
      it.y += (pointer.y + (it.type === "bottle" ? 26 : 0) - it.y) * Math.min(1, dt * 26);
      it.r += (clamp((it.x - was) / dt / 1500, -0.6, 0.6) - it.r) * Math.min(1, dt * 10);
      // Una botella vacía se llena con solo meterla.
      if (it.type === "bottle" && !it.bottle && it.y > POT.y - 24 && inPot(it, 0.94) && (game.canBottle || !voice.busy)) dip(it);
      return;
    }
    if (it.rest) {
      it.rest += dt;
      if (it.type === "food" && it.rest > 1 && cat.state === "nap" && !cat.fx) [cat.state, goal] = ["chase", it];
      if (it.bottle && it.rest > FORGOTTEN_S) serve(it);
      else if (!it.bottle && it.rest > (it.type === "food" ? 20 : 6)) remove(it);
      return;
    }
    const was = it.y;
    it.vy += G * dt;
    it.x += it.vx * dt;
    it.y += it.vy * dt;
    it.r += it.vx * dt * 0.012;
    const surface = it.aim?.y ?? POT.y;
    if (!it.front && it.vy > 0 && was <= surface + 6 && it.y > surface - 8 && inPot({ x: it.x, y: surface }, 0.98)) return land(it, surface);
    if (it.y > POT.y + 50) it.front = true;
    if (!it.tame && Math.hypot(it.vx, it.vy) > 200) {
      const who = everyone().find((a) => a !== it.skip && a.formed === 1 && over(a, it));
      if (who && it.bottle && give(who, it)) return;
      if (who && who !== cat && it.type === "food" && Math.abs(it.vx) > 260) {
        poke(who, 10);
        noise("squish");
        splash(it.x, it.y, it.ink, 8);
        look(who, "oh", 1);
        who.hat.vy -= 420;
        Object.assign(it, { vx: it.vx * -0.35, vy: -260, skip: who });
        voice.say(who, pick(["¡Oye!", "¡Con la comida no se juega!", "¡Me has dado!"]), 1.8);
      }
    }
    if (it.x < 20 || it.x > SCENE.w - 20) [it.vx, it.x] = [it.vx * -0.5, clamp(it.x, 20, SCENE.w - 20)];
    const floor = FLOOR - (it.type === "food" ? 16 : 0);
    if (it.y <= floor) return;
    it.y = floor;
    if (Math.abs(it.vy) > 160) {
      it.vs += 5;
      [it.vx, it.vy] = [it.vx * 0.6, it.vy * -0.42];
      noise("squish");
    } else {
      [it.vx, it.vy] = [it.vx * 0.86, 0];
      if (Math.abs(it.vx) < 12) [it.rest, it.r] = [0.01, it.type === "bottle" ? 0 : it.r];
    }
  }
  /** Algo cae en el líquido. */
  function land(it: Item, y: number): void {
    if (it.ink) {
      remove(it);
      return sink(it.ink, { x: it.x, y });
    }
    // Una llena no se vacía: flota y sale. Una vacía se llena, si hay con qué.
    if (!it.bottle) dip(it);
    hop(it, 838 + rnd(-24, 24));
  }

  // --- El tiempo ---
  const bounce = (o: Bouncy, dt: number, stiff = 260, drag = 9): void => {
    o.v += (-stiff * o.sq - drag * o.v) * dt;
    o.sq += o.v * dt;
  };
  function stepActor(a: Actor, dt: number): void {
    a.vs += (-300 * a.sq - 11 * a.vs) * dt;
    a.sq += a.vs * dt;
    if ((a.blink -= dt) < -0.13) a.blink = rnd(1.6, 5);
    if (a.mood !== "smile" && world.now > a.moodUntil) a.mood = "smile";
    const { hat } = a;
    if (world.hand !== "hat" || held !== a) {
      hat.vx += (-80 * hat.x - 6 * hat.vx) * dt;
      hat.vy += (-80 * hat.y - 6 * hat.vy) * dt;
      hat.x += hat.vx * dt;
      hat.y += hat.vy * dt;
      if (hat.y > 0) {
        if (hat.vy > 160) poke(a, 3);
        [hat.y, hat.vy] = [0, hat.vy * -0.3];
      }
    }
    if (a.dent && (a.dent.t += dt) > 1.6) a.dent = null;
    if (a.drink > 0 && (a.drink -= dt) <= 0) swallow(a);
    a.lifted = 0;
    const { fx } = a;
    if (!fx) return;
    fx.t += dt;
    const k = CAST[a.kind];
    const [fx0, mouth, top] = [k.faceX ?? 0, a.y + k.neck + (k.mouth ?? 24), a.y - k.tall];
    const often = (perSecond: number) => !calm() && world.awake && Math.random() < dt * perSecond;
    if (fx.id === "humo") {
      if (often(5)) smoke("soot", a.x + fx0 + pick([-30, 30]), a.y + k.neck, { k: 0.5 });
      if (often(0.7)) poke(a, 5);
    } else if (fx.id === "fuego") {
      if (fx.t % 1.8 < 0.5 && often(34)) bit({ piece: "spark" }, a.x + fx0 - 12, mouth, { vx: rnd(-330, -180), vy: rnd(-50, 40), g: -80, k: rnd(0.4, 0.7), life: 0.55, r: -1.4 });
    } else if (fx.id === "nieve" && often(5)) bit({ flake: true }, a.x + rnd(-40, 40), top + 20, { vy: 40, g: 40, vx: rnd(-14, 14), k: rnd(0.5, 1), life: 1.4 });
    else if (fx.id === "risa" && often(6)) bit({ drop: "#9fd0ee" }, a.x + fx0 + pick([-22, 22]), a.y + k.neck, { vx: rnd(-120, 120), vy: -160, k: 0.6, life: 0.7 });
    else if (fx.id === "oro" && often(3)) bit({ piece: "star" }, a.x + rnd(-50, 50), rnd(top, a.y - 20), { g: 0, vr: 3, k: 0.45, life: 0.6 });
    else if (fx.id === "pez" && often(3)) bit({ drop: "#9fd0ee" }, a.x + fx0, top + 6, { vx: rnd(-140, 140), vy: rnd(-260, -120), k: 0.6 });
    else if (fx.id === "flota") a.lifted = -Math.min(1, fx.t / 1.2) * 54 + Math.sin(world.now * 2.1) * 6;
    else if (fx.id === "cohete") {
      const t = fx.t;
      a.lifted = calm() || t < 0.5 ? 0 : t < 1.8 ? -((t - 0.5) ** 2) * 420 : t < 2.6 ? -900 : t < 3 ? -(((3 - t) / 0.4) ** 2) * 700 : 0;
      if (t > 0.5 && t < 1.6 && often(40)) smoke("soot", a.x + rnd(-14, 14), a.y + a.lifted + 10, { g: 60 });
      if (t >= 3 && t - dt < 3) {
        poke(a, 14);
        for (let i = 0; i < 7; i++) smoke("soot", a.x + rnd(-50, 50), a.y - 10);
      }
    }
    if (fx.t <= fx.dur) return;
    a.fx = null;
    poke(a, 6);
    if (fx.id === "sapo" || fx.id === "plano" || fx.id === "calabaza" || fx.id === "ausente") for (let i = 0; i < 5; i++) smoke("puff", a.x + rnd(-30, 30), a.y - 50);
  }
  let held: Actor | null = null;
  function tick(dt: number): void {
    const { pointer, moon } = world;
    world.now += dt;
    world.idle += dt;
    world.bellows = Math.max(0, world.bellows - dt * 3.2);
    bounce(world.wobble, dt, 190);
    for (const o of [world.hut, world.sign, world.book, world.charms, ...world.shrooms]) bounce(o, dt);
    if (world.hand === "moon") moon.dy = clamp(moon.dy, -10, 90);
    else {
      moon.v += (-150 * moon.dy - 5 * moon.v) * dt;
      moon.dy += moon.v * dt;
    }
    moon.rest = Math.max(0, moon.rest - dt);
    if (world.bolt && (world.bolt.t += dt) > 0.42) world.bolt = null;
    if (world.coven !== null && (world.coven += dt) > COVEN_S) world.coven = null;
    if (world.awake && !calm()) {
      if (game.brew.filled > 0.1 && (bubbleIn -= dt) <= 0) {
        bubbleIn = rnd(0.9, 1.8) / (0.4 + game.heat * 2.2);
        if (world.bubbles.length < 12) world.bubbles.push({ x: POT.x + rnd(-130, 130), y: POT.y - 4, k: 0.1, big: rnd(0.45, 1), t: 0, phase: rnd(0, 6), hue: potHue() });
      }
      if ((smokeIn -= dt) <= 0) {
        smokeIn = 1.3;
        smoke("puff", 254, 186, { k: 0.45, vx: 12, life: 2, g: -20 });
      }
    }
    for (const b of world.bubbles) {
      b.t += dt;
      b.k = Math.min(b.big, b.k + dt * 0.9);
      if (b.k >= b.big * 0.8) {
        b.y -= (34 + 40 * b.big) * dt;
        b.x += Math.sin(b.t * 2.2 + b.phase) * 22 * dt;
      }
      if (world.hand || b.y > POT.y - 36 || Math.hypot(pointer.x - b.x, pointer.y - b.y) > 34 * b.k + 5) continue;
      b.t = Infinity;
      noise("pop");
      splash(b.x, b.y, b.hue, 5);
      label(`+${formatNumber(game.toy("bubble"))}`, b.x, b.y);
    }
    world.bubbles = world.bubbles.filter((b) => b.t < 9 && b.y > 8);
    for (const it of [...world.items]) stepItem(it, dt);
    for (const f of [...world.flights]) if ((f.t += dt / f.long) >= 1) {
      world.flights = world.flights.filter((other) => other !== f);
      f.land();
    }
    for (const m of world.money) {
      m.t += dt;
      if (m.going) {
        m.x += (SPOTS.sign.x - m.x) * Math.min(1, dt * 9);
        m.y += (SPOTS.sign.y - 56 - m.y) * Math.min(1, dt * 9);
        continue;
      }
      m.vy += (m.star ? 500 : G) * dt;
      m.x = clamp(m.x + m.vx * dt, 14, SCENE.w - 14);
      m.y += m.vy * dt;
      if (m.y > m.floor) [m.y, m.vx, m.vy] = [m.floor, m.vx * 0.6, m.vy * -0.45];
      m.going = m.t > 2.4 || (m.t > 0.5 && Math.hypot(pointer.x - m.x, pointer.y - m.y) < 44);
    }
    const home = world.money.filter((m) => m.going && Math.hypot(m.x - SPOTS.sign.x, m.y - SPOTS.sign.y + 56) < 26);
    if (home.length) {
      world.money = world.money.filter((m) => !home.includes(m));
      world.sign.v += 3;
      noise("ding");
    }
    for (const b of world.bits) {
      b.t += dt;
      b.vy += b.g * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.r += b.vr * dt;
    }
    world.bits = world.bits.filter((b) => b.t < b.life && !("drop" in b.look && b.y > FLOOR + 6));
    for (const a of everyone()) stepActor(a, dt);
    stepGuests(dt);
    stepCat(dt);
    stepBat(dt);
    if (chatter.text && world.now > chatter.at) {
      voice.say(chatter.who, chatter.text, 4);
      chatter.text = "";
    }
    pointer.vx *= 0.9;
    pointer.vy *= 0.9;
  }

  /** ¿Hay algo moviéndose deprisa? */
  const lively = (): boolean =>
    world.hand !== null || world.flights.length > 0 || world.money.length > 0 || world.bat !== null || world.coven !== null || cat.state === "fly" || cat.state === "chase" ||
    world.items.some((it) => !it.rest) || game.stirring || game.pouring || world.bits.some((b) => !("piece" in b.look && b.look.piece === "puff"));

  return Object.assign(world, {
    waiting, everyone, over, spawn, remove, dip, give, serve, sink, hop, poke, look, splash, smoke, shoo, swat, pay, label, potHue,
    heart: (a: Actor): void => bit({ piece: "heart" }, a.x + rnd(-20, 20), a.y - 60, { vy: rnd(-170, -90), g: 30, k: 0.7, life: 1.2 }),
    /** A quién le has quitado el sombrero. */
    unhat(a: Actor | null): void {
      held = a;
    },
    /** Lo que va por el aire: el cartel aún no lo cuenta. */
    floating: (): number => world.money.reduce((sum, m) => sum + m.worth, 0),
    lively,
    step(seconds: number): void {
      ask();
      // De lejos basta con menos pasos: nada va deprisa.
      const by = lively() ? SUBSTEP : 1 / 30;
      for (let left = Math.min(seconds, 0.25); left > 1e-6; left -= by) tick(Math.min(left, by));
      const at = spotOf(game.spoon);
      const ease = world.hand === "spoon" ? 1 : 1 - Math.exp(-seconds * 14);
      world.spoon.x += (at.x - world.spoon.x) * ease;
      world.spoon.y += (at.y - world.spoon.y) * ease;
    },
    /** De un clic: Retama echa una por ti, cada color por su lado si van a vetas. */
    toss(ink: Ink): boolean {
      if (!game.hasRoom) {
        voice.say("retama", "¡No cabe más! Moja una botella.", 3);
        return true;
      }
      if (!game.take(ink)) return false;
      const bowl = BOWLS[ink - 1]!;
      const [angle, far] = isStill(game.recipe) ? [((ink + Math.random()) / 3) * 2 * Math.PI, 0.56] : [Math.random() * 2 * Math.PI, rnd(0, 0.3)];
      const to = { x: POT.x + far * POT.rx * Math.cos(angle), y: POT.y + far * POT.ry * Math.sin(angle) };
      poke(witches.retama, 5);
      fly(`food${ink}`, 1, { x: bowl.x, y: bowl.y - 20 }, () => to, 130, () => sink(ink, to));
      return true;
    },
    /** De un clic en la repisa: llena una y la lleva a quien la haya pedido, o la deja delante. */
    fill(): boolean {
      if (!game.canBottle) {
        voice.say("retama", game.brew.filled < 0.02 ? "¿Embotellar qué? Está vacío." : "Con eso no llena ni un dedal. Echa más.", 3);
        return false;
      }
      const from = RACK[1]!;
      fly("bottle0", 0.62, { x: from.x, y: from.y - 20 }, () => ({ x: POT.x + 90, y: POT.y }), 110, () => {
        const it = spawn({ type: "bottle", x: POT.x + 90, y: POT.y });
        if (!dip(it)) return hop(it, 838);
        hop(it, 838);
        const asked = waiting().some((g) => g.state === "wait" && g.wish === it.bottle?.recipe);
        if (asked || calm()) serve(it);
      });
      return true;
    },
    blow(): void {
      world.bellows = 1;
      noise("puff");
      const over = game.blow();
      if (!calm()) for (let i = 0; i < 5; i++) bit({ piece: "spark" }, 790 + rnd(-40, 20), 420, { vx: rnd(-190, -20), vy: rnd(-360, -150), g: 300, k: rnd(0.25, 0.45), life: 0.6 });
      if (!over) return;
      const hue = potHue();
      world.wobble.v += 9;
      for (let i = 0; i < 26; i++) splash(POT.x + rnd(-160, 160), POT.y - 20, hue, 1);
      for (let i = 0; i < 10; i++) smoke("soot", POT.x + rnd(-150, 150), POT.y - 40, { k: rnd(0.8, 1.5) });
      Object.assign(witches.centella.hat, { vx: 160, vy: -900 });
      look(witches.centella, "oh", 2);
      poke(witches.centella, 12);
      voice.say("centella", "¡Que se saaale!", 2.6);
    },
    /** Se tira de la luna y caen estrellas, de vez en cuando. */
    yank(): void {
      const { moon } = world;
      moon.v = -moon.dy * 9;
      if (moon.dy < 34 || moon.rest > 0) return;
      moon.rest = MOON_REST_S;
      noise("ding");
      const pays = game.toy("moon");
      pay(SPOTS.moon.x, SPOTS.moon.y + 40, pays, 6, true);
      label(`+${formatNumber(pays)}`, SPOTS.moon.x, SPOTS.moon.y + 70);
    },
    /** Lo que cuenta la partida, a la vista. */
    react(happened: readonly Happening[]): void {
      for (const h of happened) {
        if (h.type === "bottled") served(h.bottled);
        else if (h.type === "pour") {
          const bowl = BOWLS[h.ink - 1]!;
          poke(witches.retama, 4);
          if (world.awake) fly(`food${h.ink}`, 1, { x: bowl.x, y: bowl.y - 20 }, () => ({ x: POT.x + rnd(-60, 60), y: POT.y }), 120, () => splash(POT.x, POT.y - 4, h.ink, 6));
        } else if (h.type === "bolt") {
          // En reposo no se ve: un destello distrae a quien trabaja.
          if (world.awake) world.bolt = { ...spotOf(h), t: 0 };
          if (world.awake) world.wobble.v += BOLT_REACH / 3;
        } else if (h.does === "comes") {
          if (cat.state !== "held") [cat.state, cat.fx, cat.pet] = ["rim", null, false];
          voice.say("centella", "¡El gato! Espántalo o meterá la pata.", MISCHIEF.warns);
        } else {
          Object.assign(cat, { state: "fly", vx: -160, vy: -320, out: true });
          voice.say("centella", "Ha metido la pata. A ver quién bebe ahora.", 5);
        }
      }
    },
    /** Se van las tres en sus escobas. La partida ya ha cambiado: lo que hubiera por el suelo se queda atrás. */
    fiesta(): void {
      [world.items, world.flights, world.money] = [[], [], []];
      for (const a of [...Object.values(witches), cat]) [a.fx, a.drink, a.bottle] = [null, 0, null];
      if (cat.state === "rim") cat.state = "walk";
      world.guests = [];
      guestIn = COVEN_S;
      if (!isHidden() && !calm()) world.coven = 0;
    },
    /** Lo que quiere el primero de la cola, dicho por él. */
    wishes: (g: Guest): string => (g.wish ? `${sayRecipe(g.wish)}` : "Gracias."),
  });
}
