import { describe, expect, it } from "vitest";
import { busyBoxes, orderBox, outline, signs, targetAt, type Stage } from "./hits.ts";
import { UPGRADE_IDS } from "./balance.ts";
import { parseFrames } from "./frames.ts";
import { FLOOR, H, homeOf, PLACES, TOP, topAt, View } from "./layout.ts";
import { Line } from "./line.ts";
import { gripsOf, thingsOf } from "./things.ts";
import { BUBBLE_H, World } from "./world.ts";

const measure = (text: string, size: number) => text.length * size * 0.55;
/** Un cordel con la frase `text` y las palabras `words` en sus huecos. */
function hanging(text: string, ...words: string[]): Line {
  const line = new Line(() => parseFrames(text)[0]!, () => true);
  line.step(1);
  for (const word of words) line.hang(word);
  return line;
}
function stage(monkeys = 9, more: Partial<Stage> = {}): Stage {
  const view = new View();
  view.awake = true;
  return {
    view, measure,
    world: new World(monkeys, () => 0.5),
    ink: "1,2 K", rate: "+3,4 por segundo", bananas: 3,
    offers: UPGRADE_IDS.map((id) => ({ id, name: "Café", effect: "Más", level: "×2", price: "150", ready: id === "cafe" })),
    press: { text: "43 K de 60 K", ready: false },
    phrase: null, order: null, cashed: null, hand: null,
    line: hanging("No sabe {inf}, pero lo hace {ger}"),
    ...more,
  };
}
/** Los puntos donde hay algo que tocar y el clic no llegaría a la franja. */
function probe(s: Stage): string[] {
  const { skyline, step, rects } = outline(s);
  const lands = (x: number, y: number) =>
    y >= skyline[Math.floor(x / step)]! || rects.some(([l, t, w, h]) => x >= l && x < l + w && y >= t && y < t + h);
  const wrong: string[] = [];
  for (let x = 1; x < s.view.width; x += 5) {
    for (let y = 60; y < H; y += 2) {
      if (lands(x * 2, (y + s.view.drop) * 2)) continue;
      const target = targetAt(s, x, y);
      if (target) wrong.push(`${x},${y} ${target.type}`);
    }
  }
  return wrong;
}

describe("a qué se le da", () => {
  it("todo lo que se puede tocar está dentro del contorno que recibe el ratón", () => {
    const s = stage(9, { phrase: { text: "«la sal de su mesa»", pays: "+20" } });
    s.world.spawnThief(s.view);
    s.world.thief!.x = 500;
    s.world.grab(2);
    s.world.dragTo(700, 90);
    s.world.release(0, 0);
    for (let i = 0; i < 4; i++) s.world.spawnBubble("biblioteca", false, s.view);
    s.world.step(0.05, s.view);
    expect(probe(s)).toEqual([]);
    s.view.cam = 40;
    expect(probe(s)).toEqual([]);
  });
  it("en reposo no hay nada por encima del tronco, salvo quien pase por él", () => {
    const s = stage();
    s.world.spawnBubble("casa", false, s.view);
    s.view.awake = false;
    expect(outline(s).rects).toEqual([]);
    expect(targetAt(s, homeOf(0), topAt(homeOf(0)) - 3)).toBeNull();
    s.world.spawnThief(s.view);
    s.world.thief!.x = 500;
    expect(outline(s).rects).toHaveLength(1);
    expect(targetAt(s, 500, TOP - 15)).toEqual({ type: "thief" });
  });
  it("en reposo la lora espera callada: su globo no tapa ni recibe clics", () => {
    const s = stage(9, { order: { say: "Quiero 3 insultos de abuela", got: 0, left: 50 } });
    s.world.callParrot(s.view);
    for (let i = 0; i < 100; i++) s.world.step(0.05, s.view);
    const { parrot } = s.world;
    expect([parrot!.state, orderBox(s)?.h]).toEqual(["sits", 27]);
    s.view.awake = false;
    expect(orderBox(s)).toBeNull();
    // Solo queda ella, posada.
    expect(outline(s).rects.map(([, , w]) => w)).toEqual([49]);
  });
  it("tras cobrar, el segundo clic de un doble clic sigue siendo de la franja", () => {
    const s = stage(9, { cashed: { x: 600, y: 90 } });
    const { rects } = outline(s);
    const lands = (x: number, y: number) => rects.some(([l, t, w, h]) => x * 2 >= l && x * 2 < l + w && y * 2 >= t && y * 2 < t + h);
    expect([lands(600, 90), lands(609, 97), lands(591, 83), lands(600, 110)]).toEqual([true, true, true, false]);
  });
  it("cada cosa responde en su sitio", () => {
    const s = stage(9);
    expect(targetAt(s, PLACES.cafe.x + 19, FLOOR - 20)).toEqual({ type: "action", action: "cafe" });
    expect(targetAt(s, PLACES.tinta.x + 18, FLOOR - 30)).toEqual({ type: "action", action: "tinta" });
    expect(targetAt(s, PLACES.tinta.x + 18, FLOOR - 9)).toEqual({ type: "action", action: "ink" });
    expect(targetAt(s, PLACES.press.x + 28, FLOOR - 20)).toEqual({ type: "action", action: "press" });
    expect(targetAt(s, 390, FLOOR - 20)).toEqual({ type: "action", action: "books" });
    expect(targetAt(s, homeOf(3), FLOOR - 30)).toEqual({ type: "monkey", index: 3 });
    expect(targetAt(s, homeOf(3) + 26, TOP + 12)).toEqual({ type: "trunk" });
    expect(targetAt(stage(2), homeOf(2), FLOOR - 9)).toEqual({ type: "action", action: "mono" });
  });
  it("la palabra más nueva gana a la de debajo, y una palabra gana al mono", () => {
    const s = stage();
    s.world.spawnBubble("casa", false, s.view);
    const bubble = s.world.bubbles[0]!;
    expect(targetAt(s, bubble.x, bubble.y)).toEqual({ type: "bubble", bubble });
  });
  it("agachada, un clic en lo que asoma la levanta y no toca nada más", () => {
    const s = stage();
    s.view.duck(true);
    for (let i = 0; i < 20; i++) s.view.step(0.05, 9);
    expect(targetAt(s, homeOf(3), topAt(homeOf(3)) + 3)).toEqual({ type: "raise" });
    expect(outline(s).rects).toEqual([]);
    expect(Math.min(...outline(s).skyline)).toBeGreaterThan((H - 25) * 2);
  });
});

describe("lo que cuelga", () => {
  const center = (s: Stage, gap: number) => thingsOf(s).pieces.find((p) => p.gap === gap)!;
  it("cada cosa de la rama hace lo suyo", () => {
    const s = stage();
    const { bunch, rope, book, bell } = thingsOf(s);
    const at = (x: number, y: number) => targetAt(s, x, y);
    expect(at(bunch.x, bunch.y + 16)).toEqual({ type: "action", action: "bananas" });
    expect(at(rope.x, rope.y + 25)).toEqual({ type: "action", action: "duck" });
    expect(at(book.x, book.y + 22)).toEqual({ type: "action", action: "album" });
    expect(at(bell.x, bell.y + 16)).toEqual({ type: "action", action: "pull" });
  });
  it("la palabra colgada se descuelga; un hueco vacío y el texto no hacen nada, y el aire es de la ventana de abajo", () => {
    const s = stage(9, { line: hanging("No sabe {inf}, pero lo hace {ger}", "besar") });
    const { pieces, tip } = thingsOf(s);
    expect(targetAt(s, center(s, 0).x, center(s, 0).y)).toEqual({ type: "gap", gap: 0 });
    expect(targetAt(s, center(s, 1).x, center(s, 1).y)).toEqual({ type: "trunk" });
    expect(targetAt(s, pieces[0]!.x, pieces[0]!.y)).toEqual({ type: "trunk" });
    expect(targetAt(s, tip + 2, TOP - 40)).toBeNull();
    expect(targetAt(s, (pieces[0]!.x + pieces.at(-1)!.x) / 2, TOP - 30)).toBeNull();
    expect(probe(s)).toEqual([]);
  });
  it("leída, toda la frase sirve para guardarla, una vez", () => {
    const s = stage(9, { line: hanging("Sabe {inf}", "besar") });
    s.line.read();
    while (s.line.phase === "read") s.line.step(0.1);
    const { pieces, keep } = thingsOf(s);
    for (const [x, y] of [[pieces[0]!.x, pieces[0]!.y], [center(s, 0).x, center(s, 0).y], [keep.x + 5, keep.y + 5]] as const) {
      expect(targetAt(s, x, y)).toEqual({ type: "action", action: "keep" });
    }
    s.line.keep();
    expect(targetAt(s, center(s, 0).x, center(s, 0).y)).toBeNull();
  });
  it("dormida, agachada o despidiéndose no cuelga nada", () => {
    for (const change of [(s: Stage) => (s.view.awake = false), (s: Stage) => (s.view.drop = 5), (s: Stage) => (s.world.closing = 2)]) {
      const s = stage();
      const { x, y } = center(s, 0);
      expect(targetAt(s, x, y)).not.toBeNull();
      change(s);
      expect(targetAt(s, x, y)).toBeNull();
    }
  });
  it("la frase más larga cabe entre la rama y la campanilla, en cualquier pantalla", () => {
    for (const width of [640, 683, 768, 960, 1280]) {
      const s = stage(9, { line: hanging("Mi abuela no sabe {inf}, pero lo hace {ger}", "aprovechar", "desembarcando") });
      s.view.width = width;
      const { pieces, tip, bell, size } = thingsOf(s);
      const [first, last] = [pieces[0]!, pieces.at(-1)!];
      expect([first.x - first.w / 2 > tip, last.x + last.w / 2 < bell.x - 10, size > 0.6]).toEqual([true, true, true]);
      for (const p of pieces) expect(p.y - p.h / 2).toBeGreaterThan(H - 140);
    }
  });
  it("ninguna palabra flota sobre la frase, la rama ni la campanilla", () => {
    for (const cam of [0, 200, 600]) {
      const s = stage(60);
      s.view.cam = cam;
      for (let i = 0; i < 80; i++) s.world.spawnBubble("biblioteca", false, s.view, busyBoxes(s));
      for (let i = 0; i < 60; i++) s.world.step(0.05, s.view);
      expect(s.world.bubbles.length).toBeGreaterThan(5);
      const covered = s.world.bubbles.filter((b) => gripsOf(s).some(({ box }) =>
        b.x - cam + b.width / 2 > box.x && b.x - cam - b.width / 2 < box.x + box.w && b.y + BUBBLE_H / 2 > box.y && b.y - BUBBLE_H / 2 < box.y + box.h));
      expect(covered).toEqual([]);
    }
  });
  it("lo que dice la lora no tapa la campanilla ni se sale", () => {
    for (const width of [640, 683, 960, 1280]) {
      for (const say of ["¡Chsss!", "¡Eso es! Con la tinta, contrata más", "Quiero 3 que empiecen por M"]) {
        const s = stage();
        s.view.width = width;
        s.world.callParrot(s.view);
        for (let i = 0; i < 100; i++) s.world.step(0.05, s.view);
        s.world.parrot!.say = say;
        const box = orderBox(s)!;
        expect([box.x > thingsOf(s).post, box.x + box.w <= width]).toEqual([true, true]);
        expect(box.x < s.world.parrot!.x && s.world.parrot!.x < box.x + box.w).toBe(true);
      }
    }
  });
  it("con un solo mono y la lora posada sigue habiendo sitio para una palabra", () => {
    for (const width of [683, 960]) {
      const s = stage(1);
      s.view.width = width;
      s.world.callParrot(s.view);
      expect(s.world.spawnBubble("mastuerzo", true, s.view, busyBoxes(s))).toBe(true);
      s.world.bubbles = [];
      for (let i = 0; i < 100; i++) s.world.step(0.05, s.view);
      s.world.parrot!.say = "Caza una palabra con pinza";
      expect(s.world.spawnBubble("mastuerzo", true, s.view, busyBoxes(s))).toBe(true);
    }
  });
  it("si el tintero queda lejos, la cuenta de la tinta va aparte y nada la tapa", () => {
    for (const cam of [0, 100, 131, 200, 321, 900]) {
      const s = stage(150, { ink: "999,9 K", press: { text: "Publicar +120", ready: true }, phrase: { text: "«hidalgo de mucho sueño y poca»", pays: "+9 B" } });
      s.view.cam = cam;
      const { figure, home, toPress } = thingsOf(s);
      expect(figure !== null).toBe(cam > 130);
      if (!figure) continue;
      const near = [...signs(s).filter((sign) => sign.look !== "round"), home, toPress].filter((b) => b !== null);
      expect(near.filter((b) => b.x < figure.x + figure.w && b.x + b.w > figure.x - 5 && b.y < figure.y + 7 && b.y + b.h > figure.y - 7)).toEqual([]);
    }
  });
});

describe("carteles", () => {
  const overlaps = (list: ReturnType<typeof signs>) =>
    list.flatMap((a, i) => list.slice(i + 1).filter((b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h).map((b) => `${a.text}|${b.text}`));

  it("no se tapan ni se salen, con números grandes y una pantalla pequeña", () => {
    for (const width of [683, 960, 1280]) {
      for (const cam of [0, 60, 300, 900]) {
        const s = stage(150, {
          ink: "999,9 K", press: { text: "Publicar: +120", ready: true },
          phrase: { text: `«${"hidalgo de mucho sueño y poca".slice(0, 34)}»`, pays: "+999,9 B" },
        });
        s.view.width = width;
        s.view.cam = cam;
        const list = signs(s);
        expect(overlaps(list)).toEqual([]);
        for (const sign of list) expect([sign.x >= 0, sign.x + sign.w <= width, sign.y >= 100]).toEqual([true, true, true]);
      }
    }
  });
  it("con las compras delante se ven todos los precios", () => {
    const list = signs(stage(150, { press: { text: "Publicar +6", ready: true } }));
    for (const id of UPGRADE_IDS) expect(list.map((s) => s.action)).toContain(id);
  });
  it("lejos de las compras ofrece volver, y publicar si ya se puede", () => {
    const actions = (cam: number, ready: boolean) => {
      const s = stage(150, { press: { text: "", ready } });
      s.view.cam = cam;
      const things = gripsOf(s).flatMap(({ target }) => (target.type === "action" ? [target.action] : []));
      return [...things, ...signs(s).map((x) => x.action).filter(Boolean)];
    };
    expect(actions(0, true)).toEqual(expect.arrayContaining(["album", "duck", "right", "press"]));
    expect(actions(0, true)).not.toContain("home");
    expect(actions(900, true)).toEqual(expect.arrayContaining(["home", "left", "right", "toPress"]));
    expect(actions(900, false)).not.toContain("toPress");
  });
});
