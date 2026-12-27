import { AMULET_IDS } from "./balance.ts";
import { MIDDLE, type Ink } from "./brew.ts";
import { BOWLS, charmSpot, clamp, inPot, POT, RACK, SCENE, SPOTS, type Point, type Rect } from "./layout.ts";
import type { Shop } from "./paint.ts";
import { CAST, type Actor, type Guest } from "./people.ts";
import type { Game } from "./sim.ts";
import type { Sound } from "./sound.ts";
import type { Voice } from "./voice.ts";
import { cellOf, type Item, type World } from "./world.ts";

/** Menos que esto es un clic, no un arrastre. */
const TAP = { px: 8, ms: 350 };
/** Al soltar la cuchara sigue girando un rato, según la velocidad que llevaba (radianes por segundo). */
const COAST = { seconds: 2.4, max: 5, least: 0.6 };
const KEY_STIR = { seconds: 2, speed: 4 };
const G = 1500;

export interface Zone extends Rect {
  id: string;
  /** Es una elipse, no un rectángulo. */
  round?: boolean;
  item?: Item;
  who?: Actor;
}
const POKED: Partial<Record<string, readonly string[]>> = {
  retama: ["¡Ay, que me hundes!", "Come algo, que te veo flaco.", "La mano, fuera del delantal."], centella: ["Je, je. Otra vez.", "¡Dale al fuelle!", "¿Y si se la damos al gato?"], bruma: ["No.", "Tienes el dedo frío.", "Me has movido la ceja."],
  king: ["¡Soy el rey!", "Con cuidado, que se me cae la corona."], knight: ["Clonc.", "¿Quién va?"], ghost: ["Uuuh. ¿Cuela?", "Eso ha sido raro."], snail: ["Voy, voy.", "Llevo aquí desde ayer."],
};

export function createHands(options: {
  game: Game; world: World; voice: Voice; shop: Shop; sound: Sound; calm: () => boolean;
  /** Lo que no es de la escena: comprar, la luna, el libro, bajarla. */
  act: (id: "lena" | "despensa" | "amulet" | "moon" | "book" | "duck") => void;
}) {
  const { game, world, voice, shop, sound, calm, act } = options;
  let pressed: { zone: Zone; at: Point; when: number } | null = null;
  let item: Item | null = null;
  let hat: { of: Actor; from: Point } | null = null;
  let pulled = 0;
  /** Los últimos puntos de la cuchara, para saber cómo iba al soltarla. */
  let trail: { angle: number; when: number }[] = [];
  let movedAt = 0;

  /** Todo lo que se puede tocar, de delante a atrás. */
  function zones(): Zone[] {
    const { cat, awake } = world;
    const box = (id: string, x: number, y: number, w: number, h: number, more: Partial<Zone> = {}): Zone => ({ id, x: x - w / 2, y: y - h, w, h, ...more });
    const people = (list: readonly Actor[]) => list.flatMap((who) => {
      const [k, foot, size] = [CAST[who.kind], who.y + clamp(who.lifted, -300, 0), CAST[who.kind].size ?? 1];
      const brim = (k.neck + k.topY + 6) * size;
      return [
        box("hat", who.x + ((k.faceX ?? 0) + (k.topX ?? 0)) * size, foot + brim, k.wide * 1.7, k.tall * size + brim, { who }),
        box("actor", who.x, foot, k.wide * 2, -brim, { who }),
      ];
    });
    const offer = awake ? shop.amulet() : null;
    return [
      ...world.items.filter((it) => !it.held).reverse().map((it) => box("item", it.x, it.y + (it.type === "food" ? 24 : 4), 52, it.type === "food" ? 48 : 78, { item: it })),
      ...(world.bat && !world.bat.hit ? [box("bat", world.bat.x, world.bat.y + 50, 110, 96)] : []),
      ...(offer ? [box("amulet", offer.at.x - 4, offer.at.y + 54, 74, 60)] : []),
      ...(cat.state === "fly" ? [] : [box("cat", cat.x + (cat.state === "nap" ? 0 : 6 * cat.dir), cat.y + 4, 100, 76)]),
      ...(awake && shop.ware("lena") ? [box("lena", SPOTS.lena.x, SPOTS.lena.y + 18, 86, 36)] : []),
      ...(awake && shop.ware("despensa") ? [box("despensa", SPOTS.despensa.x, SPOTS.despensa.y + 18, 86, 36)] : []),
      ...(awake ? [box("duck", SPOTS.duck.x, SPOTS.duck.y + 14, 64, 28)] : []),
      ...world.shrooms.map((s, i) => box(`shroom-${i}`, s.x, s.y, 50 * s.k, 46 * s.k)),
      box("bellows", SPOTS.bellows.x - 4, SPOTS.bellows.y + 2, 106, 76),
      ...BOWLS.map((b) => box(`bowl-${b.ink}`, b.x, b.y + 34, 66, 88)),
      box("rack", RACK[1]!.x, RACK[1]!.y + 4, 104, 64),
      ...(game.bottles ? [box("book", SPOTS.book.x, SPOTS.book.y + 2, 60, 52)] : []),
      box("sign", SPOTS.sign.x, SPOTS.sign.y, 134, 84),
      ...AMULET_IDS.flatMap((id, i) => (game.amulets.has(id) ? [box(`charm-${id}`, charmSpot(i).x, charmSpot(i).y + 42, 34, 44)] : [])),
      { id: "spoon", x: POT.x - POT.rx, y: POT.y - POT.ry, w: POT.rx * 2, h: POT.ry * 2, round: true },
      box("spoon", world.spoon.x + 14, world.spoon.y, 48, 176),
      ...people([...world.guests].reverse().filter((g) => g.formed === 1)),
      ...people(world.coven === null ? [world.witches.bruma] : []),
      ...people(world.coven === null ? [world.witches.retama] : []),
      box("table", SPOTS.table.x, SPOTS.table.y, 284, 66),
      box("pot", POT.x, POT.y + 156, 420, 210),
      ...people(world.coven === null ? [world.witches.centella] : []),
      ...(awake && game.bottles ? [box("moon", SPOTS.moon.x, SPOTS.moon.y + world.moon.dy + 46, 86, 92)] : []),
      box("lamp", SPOTS.lantern.x, SPOTS.lantern.y + 34, 58, 70),
      box("hut", SPOTS.hut.x, SPOTS.hut.y, 176, 258),
      { id: "ground", x: 10, y: 408, w: SCENE.w - 20, h: SCENE.h - 408 },
    ];
  }
  const inside = ({ x, y }: Point, z: Zone): boolean => (z.round ? inPot({ x, y }, 1.02) : x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h);
  const at = (p: Point): Zone | null => zones().find((z) => inside(p, z)) ?? null;

  function hold(it: Item): void {
    item = it;
    if (!world.items.includes(it)) world.items.push(it);
    Object.assign(it, { held: true, tame: false, front: false, rest: 0, vx: 0, vy: 0, aim: null, skip: world.everyone().find((a) => world.over(a, it)) ?? null });
    world.hand = "item";
  }
  const loose = (what: Partial<Item> & Pick<Item, "type">): Item => {
    const it = world.spawn({ x: world.pointer.x, y: world.pointer.y, ...what });
    return it;
  };
  function poked(who: Actor, p: Point): void {
    world.poke(who, 8);
    sound.play("squish");
    who.dent = { x: p.x - who.x, y: p.y - who.y, t: 0 };
    const guest = who as Guest;
    if (guest.state === "wait" && guest.wish) return voice.say(who, world.wishes(guest), 4);
    if (who.drink <= 0 && !who.fx) voice.say(who, POKED[who.kind]![Math.floor(Math.random() * POKED[who.kind]!.length)]!, 2.4);
  }
  function stirTo(p: Point): void {
    const cell = cellOf(p);
    const now = performance.now();
    const was = { ...game.spoon };
    game.stir(cell.x, cell.y);
    trail.push({ angle: Math.atan2(game.spoon.y - MIDDLE, game.spoon.x - MIDDLE), when: now });
    trail = trail.filter((s) => now - s.when < 140);
    if (!calm() && Math.hypot(game.spoon.x - was.x, game.spoon.y - was.y) > 5 && Math.random() < 0.12 && game.brew.filled > 0.1) world.splash(p.x, p.y - 6, world.potHue(), 1);
  }
  function coast(): void {
    const [first, last] = [trail[0], trail.at(-1)];
    trail = [];
    if (!first || !last || last.when - first.when < 30 || performance.now() - last.when > 120 || calm()) return;
    let turn = last.angle - first.angle;
    turn -= 2 * Math.PI * Math.round(turn / (2 * Math.PI));
    const spin = (turn / (last.when - first.when)) * 1000;
    if (Math.abs(spin) > COAST.least) game.coast(COAST.seconds, clamp(spin, -COAST.max, COAST.max));
  }

  /** Lo que hace un clic, y también Intro. */
  function use(id: string): void {
    world.idle = 0;
    game.touch();
    if (id.startsWith("bowl-")) {
      const ink = Number(id.slice(5)) as Ink;
      if (!world.toss(ink)) voice.say("retama", `Espera, que está saliendo. ${Math.ceil((1 - game.jars[ink]) * game.recharge)} s.`, 2.5);
    } else if (id === "rack") world.fill();
    else if (id === "bellows") world.blow();
    else if (id === "spoon") game.whirl(KEY_STIR.seconds, KEY_STIR.speed);
    else if (id === "cat") pet();
    else if (id === "lena" || id === "despensa" || id === "amulet" || id === "moon" || id === "book" || id === "duck") act(id);
  }
  function pet(): void {
    const { cat } = world;
    if (cat.state === "rim") {
      world.shoo();
      Object.assign(cat, { state: "fly", vx: -150, vy: -340, out: true });
      return;
    }
    for (let i = 0; i < 3; i++) world.heart(cat);
    sound.play("squish");
    world.poke(cat, 5);
    voice.say(cat, "Rrrrr.", 1.4);
  }

  function down(p: Point): Zone | null {
    move(p);
    sound.gesture();
    const zone = at(p);
    if (!zone) return null;
    world.idle = 0;
    game.touch();
    pressed = { zone, at: p, when: performance.now() };
    const { id, who } = zone;
    world.hand = "other";
    if (zone.item) hold(zone.item);
    else if (id.startsWith("bowl-")) {
      const ink = Number(id.slice(5)) as Ink;
      if (game.take(ink)) {
        sound.play("squish");
        hold(loose({ type: "food", ink }));
      } else use(id);
    } else if (id === "rack") {
      sound.play("squish");
      hold(loose({ type: "bottle", y: p.y + 20 }));
    } else if (id === "spoon") {
      world.hand = "spoon";
      stirTo(p);
    } else if (id === "bellows") use(id);
    else if (id === "bat") world.swat();
    else if (id === "cat") world.cat.pet = world.cat.state !== "rim";
    else if (id === "moon") [world.hand, pulled] = ["moon", p.y - world.moon.dy];
    else if (id === "hat" && who) {
      hat = { of: who, from: { x: p.x - who.hat.x, y: p.y - who.hat.y } };
      world.unhat(who);
      world.hand = "hat";
      sound.play("pop");
    } else if (id === "actor" && who) poked(who, p);
    else if (id === "lamp") {
      world.lamp = !world.lamp;
      sound.play("pop");
    } else if (id === "hut") {
      world.hut.v += 6;
      sound.play("squish");
      for (let i = 0; i < 4; i++) world.smoke("puff", SPOTS.chimney.x, SPOTS.chimney.y);
      if (!voice.busy) voice.say("retama", "En casa no hay nadie. Estamos todas aquí.", 2.6);
    } else if (id.startsWith("shroom-")) {
      const s = world.shrooms[Number(id.slice(7))]!;
      s.v += 9;
      sound.play("boing");
      for (let i = 0; i < 3; i++) world.smoke("puff", s.x, s.y - 40 * s.k, { k: 0.35 });
    } else if (id === "sign") world.sign.v += 5;
    else if (id.startsWith("charm-")) world.charms.v += 9;
    return zone;
  }
  function move(p: Point): void {
    const { pointer, cat, moon } = world;
    const now = performance.now();
    const dt = clamp((now - movedAt) / 1000, 0.008, 0.2);
    pointer.vx = pointer.vx * 0.55 + ((p.x - pointer.x) / dt) * 0.45;
    pointer.vy = pointer.vy * 0.55 + ((p.y - pointer.y) / dt) * 0.45;
    [pointer.x, pointer.y, movedAt] = [p.x, p.y, now];
    if (world.hand === "spoon") stirTo(p);
    else if (world.hand === "moon") moon.dy = clamp(p.y - pulled, -10, 90);
    else if (hat) Object.assign(hat.of.hat, { x: p.x - hat.from.x, y: p.y - hat.from.y, vx: 0, vy: 0 });
    else if (pressed?.zone.id === "cat" && cat.state !== "held" && Math.hypot(p.x - pressed.at.x, p.y - pressed.at.y) > 14) {
      // Quitarlo del borde también es espantarlo.
      if (!world.shoo()) voice.say(cat, "¿Miau?", 1.2);
      [cat.state, cat.pet, world.hand] = ["held", false, "cat"];
    }
    if (world.hand) world.idle = 0;
  }
  /** Suelta lo que llevaba. `quiet`, sin lanzarlo: te has ido. */
  function up(quiet = false): void {
    const was = pressed;
    const { pointer, cat } = world;
    const tapped = !quiet && was !== null && performance.now() - was.when < TAP.ms && Math.hypot(pointer.x - was.at.x, pointer.y - was.at.y) < TAP.px;
    const [doing, it] = [world.hand, item];
    [pressed, item, world.hand] = [null, null, null];
    if (doing === "spoon") return quiet ? void (trail = []) : coast();
    if (doing === "moon") {
      if (tapped) act("moon");
      return world.yank();
    }
    if (hat) {
      world.look(hat.of, "oh", 0.8);
      if (tapped) poked(hat.of, pointer);
      hat = null;
      world.unhat(null);
      return sound.play("boing");
    }
    if (doing === "cat") return void Object.assign(cat, { state: "fly", vx: quiet ? 0 : clamp(pointer.vx, -900, 900), vy: quiet ? 0 : clamp(pointer.vy, -1000, 500), out: quiet });
    cat.pet = false;
    if (it) return drop(it, tapped, quiet, was?.zone.id ?? "");
    if (!tapped || !was) return;
    if (["cat", "lena", "despensa", "amulet", "book", "duck"].includes(was.zone.id)) use(was.zone.id);
  }
  function drop(it: Item, tapped: boolean, quiet: boolean, from: string): void {
    const { pointer } = world;
    it.held = false;
    if (tapped && from.startsWith("bowl-") && it.ink) {
      // Un clic en el cuenco: la echa Retama.
      world.remove(it);
      game.jars[it.ink]++;
      return void world.toss(it.ink);
    }
    if (tapped && from === "rack") {
      world.remove(it);
      return void world.fill();
    }
    if (tapped && it.bottle) return world.serve(it);
    [it.vx, it.vy] = quiet ? [0, 0] : [clamp(pointer.vx, -1300, 1300), clamp(pointer.vy, -1200, 900)];
    if (it.bottle) {
      // Recién mojada, o soltada sobre la boca: cae delante. Si no, se la bebería Centella, que está detrás.
      if (inPot(it, 1.12) || world.now - it.filled < 0.5) return world.hop(it, 838);
      const who = world.everyone().filter((a) => a !== it.skip && world.over(a, { x: it.x, y: it.y - 10 })).pop();
      if (who && !quiet && world.give(who, it)) return;
      return;
    }
    // Soltada sobre el líquido, cae justo ahí.
    if (inPot(pointer, 1)) return void Object.assign(it, { x: pointer.x, y: pointer.y - 22, vx: 0, vy: 0, tame: true, aim: { x: pointer.x, y: pointer.y } });
    // Un poco de puntería prestada: lo que va hacia el caldero, entra, y nadie lo para con la cabeza.
    const t = (-it.vy + Math.sqrt(Math.max(0, it.vy ** 2 - 2 * G * (it.y - POT.y)))) / G;
    const lands = it.x + it.vx * t;
    if (t > 0 && it.y < POT.y + 20 && Math.abs(lands - POT.x) < 270) Object.assign(it, { vx: (clamp(lands, POT.x - 118, POT.x + 118) - it.x) / Math.max(0.05, t), tame: true });
  }
  return {
    zones, at, use, down, move, up,
    get busy(): boolean {
      return world.hand !== null;
    },
    get dragging(): string | null {
      return pressed?.zone.id ?? null;
    },
  };
}
export type Hands = ReturnType<typeof createHands>;
