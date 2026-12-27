import { $, setText } from "@testgames/core";
import { SHAPES, SHOP, type ItemId } from "./balance.ts";
import type { Point, Star } from "./figure.ts";
import { shapeOf } from "./figure.ts";
import { clamp } from "./random.ts";
import type { Scene } from "./scene.ts";
import type { Con, Game, WishId } from "./sim.ts";
import { ATTIC, CRADLE } from "./view.ts";

const GRADES = ["débil", "clara", "brillante", "grande"] as const;
const TAGS: Record<ItemId, Point> = { brass: { x: -48, y: 541 }, thread: { x: 116, y: 541 }, cat: { x: 282, y: 474 } };
const WISHES: readonly { id: WishId; name: string; why: string; color: string }[] = [
  { id: "dust", name: "Polvo", why: "Diez, ahora mismo", color: "#ffd34d" },
  { id: "brighter", name: "Más brillo", why: "Tu próxima estrella sube un grado", color: "#ff93c4" },
  { id: "weak", name: "Una débil", why: "Tú eliges dónde sale", color: "#8fc7ff" },
];
interface Label {
  element: HTMLElement;
  at: Point;
  con?: Con;
  /** Dormido, su nombre calla si choca con el de otro. */
  clear?: boolean;
}

export interface UiEvents {
  changed(): void;
  /** Hace falta el teclado, o ya no. */
  keys(): void;
  /** Lo que dice la estrella en formación cuando no avanza. */
  idle(): string | null;
}

/** Todo lo que lleva letras: carteles, nombres, etiquetas, deseos y avisos. */
export function createUi(game: Game, scene: Scene, on: UiEvents) {
  const root = $("ui");
  const input = $<HTMLInputElement>("name");
  let signs: Label[] = [];
  let names: Label[] = [];
  let tags: (Label & { id: ItemId })[] = [];
  let naming: Con | null = null;

  /** El hueco junto a unas estrellas que menos tape: el centro y el borde de arriba. */
  function beside(stars: readonly Star[], w: number, h: number, gap: number, visible: boolean): Point {
    const [xs, ys] = [stars.map((s) => s.x), stars.map((s) => s.y)];
    const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const middle = xs.reduce((a, b) => a + b, 0) / xs.length;
    const lines = [...scene.beasts.values()].flatMap((b) => b.con.links);
    const cost = ({ x, y }: Point): number => {
      const over = (p: Point, margin: number) => Math.abs(p.x - x) < w / 2 + margin && p.y > y - margin && p.y < y + h + margin;
      const crossed = lines.filter(([a, b]) => [0, 0.25, 0.5, 0.75, 1].some((f) => over({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }, 18)));
      const { cam, view } = scene;
      return game.stars.filter((s) => over(s, 14)).length
        + names.filter((n) => over({ x: n.at.x, y: n.at.y + 14 }, 40)).length * 2
        + crossed.length * 1.5
        + (y < 70 || y + h > 432 ? 20 : 0)
        + (visible && (x - w / 2 < cam + 10 || x + w / 2 > cam + view.w - 10) ? 6 : 0);
    };
    const side = (top + bottom - h) / 2;
    const spots = [{ x: middle, y: bottom + gap }, { x: middle, y: top - gap - h }, { x: right + gap + w / 2, y: side }, { x: left - gap - w / 2, y: side }];
    return spots.map((p, i) => ({ p, c: cost(p) + i * 0.1 })).sort((a, b) => a.c - b.c)[0]!.p;
  }

  function button(className: string, act: () => void): HTMLButtonElement {
    const b = document.createElement("button");
    b.type = "button";
    b.className = className;
    b.addEventListener("click", act);
    return b;
  }
  const put = (element: HTMLElement, x: number, y: number) => {
    element.style.translate = `calc(${x.toFixed(1)}px - 50%) ${y.toFixed(1)}px`;
  };

  // --- Carteles para cerrar ---
  function refreshSigns(): void {
    signs = game.ready().map((figure) => {
      const element = button("sign", () => close(figure.stars[0]!));
      element.append(Object.assign(document.createElement("b"), { textContent: `Cerrar ${SHAPES[shapeOf(figure)].name}` }), Object.assign(document.createElement("span"), { textContent: `+${figure.pay} de polvo` }));
      return { element, at: beside(figure.stars, 140, 52, 28, true) };
    });
    $("signs").replaceChildren(...signs.map((s) => s.element));
  }
  function close(star: Star): void {
    const closed = game.close(star);
    if (!closed) return;
    const { con, pay } = closed;
    scene.hatch(con);
    scene.gain(pay, con.stars.map((s) => ({ x: s.x - scene.cam, y: s.y })));
    label(con);
    refreshSigns();
    rename(con);
    on.changed();
  }

  // --- Nombres ---
  function label(con: Con): void {
    const at = beside(con.stars, 170, 30, 44, false);
    const element = button("name", () => rename(con));
    element.title = "Cambiar el nombre";
    names.push({ element, at, con, clear: !names.some((n) => n.clear && Math.abs(n.at.x - at.x) < 125 && Math.abs(n.at.y - at.y) < 24) });
    $("names").append(element);
  }
  function rename(con: Con): void {
    if (naming) finishNaming();
    naming = con;
    scene.rouse(con, 9);
    $("naming").hidden = false;
    input.value = con.name ?? "";
    on.keys();
    input.focus();
    input.select();
  }
  function finishNaming(): void {
    if (!naming) return;
    const con = naming;
    naming = null;
    game.rename(con, input.value);
    scene.poke(con);
    $("naming").hidden = true;
    on.keys();
    on.changed();
  }
  $("naming").addEventListener("submit", (e) => {
    e.preventDefault();
    finishNaming();
  });
  // Al irte a otra ventana se queda con lo escrito.
  addEventListener("blur", finishNaming);

  // --- Etiquetas de lo que se compra ---
  function refreshTags(): void {
    tags = SHOP.filter(({ id }) => !game.have.has(id)).map(({ id, name, price, why }) => {
      const element = button("tag", () => {
        if (!game.buy(id)) return;
        if (id === "cat") scene.pokeCat();
        refreshTags();
        layout();
        on.changed();
      });
      element.append(`${name} ${price}`, Object.assign(document.createElement("em"), { textContent: why }));
      return { element, id, at: TAGS[id] };
    });
    $("tags").replaceChildren(...tags.map((t) => t.element));
  }

  // --- Deseos ---
  $("wish").append(...WISHES.map(({ id, name, why, color }) => {
    const b = button("", () => {
      game.grant(id);
      if (id === "dust") scene.gain(10, [{ x: scene.view.cx, y: 130 }]);
      on.changed();
    });
    b.style.setProperty("--c", color);
    b.append(Object.assign(document.createElement("b"), { textContent: name }), Object.assign(document.createElement("span"), { textContent: why }));
    return b;
  }));

  function hint(): string {
    const { drag, hover } = scene;
    if (naming || game.wish === "asked") return "";
    if (game.wish === "placing") return "Pulsa en el cielo donde la quieras";
    if (drag?.kind === "star" && drag.over) {
      const why = game.refusal(drag.star, drag.over);
      if (why === "far") return "Está demasiado lejos";
      if (why === "cross") return "Las líneas no se pueden cruzar";
    }
    if (hover?.kind === "link") return "Pulsa la línea para quitarla";
    if (game.cons.length) return game.aimed || game.total > 1 ? "" : "Mueve la mira: ahí nacerá tu próxima estrella";
    if (!game.links.length) return "Arrastra de una estrella a otra";
    return signs.length ? "Ciérrala ya o sigue uniendo: si vuelve al principio, paga más" : "Con tres ya puedes cerrarla";
  }
  function status(): string {
    if (game.resting) return "Ocho estrellas hoy. Mañana, más";
    const left = Math.max(1, game.need - game.streak.sum);
    return on.idle() ?? `Estrella ${GRADES[game.coming]} en ${left} min`;
  }

  /** Pone cada cosa en su sitio según lo levantado que esté el cielo. */
  function layout(): void {
    const { lift, cam, view: { cx, w, k }, beasts } = scene;
    root.style.width = `${w}px`;
    root.style.transform = `scale(${k})`;
    const near = lift > 0.8;
    const up = lift > 1.9;
    root.classList.toggle("near", near);
    setText($("hint"), up ? hint() : "");
    const talks = near && !naming;
    $("status").hidden = !talks;
    if (talks) {
      setText($("status"), status());
      put($("status"), cx + CRADLE.x, 436);
    }
    $("tags").hidden = !near;
    if (near) for (const { element, id, at } of tags) {
      put(element, cx + at.x, at.y);
      element.classList.toggle("poor", game.dust < SHOP.find((item) => item.id === id)!.price);
    }
    $("signs").hidden = !up || scene.drag?.kind === "star";
    $("names").hidden = !up;
    $("wish").hidden = !up || game.wish !== "asked";
    if (!up) return;
    for (const { element, at } of signs) put(element, clamp(at.x - cam, 90, w - 90), at.y);
    for (const { element, at, con, clear } of names) {
      const { wake } = beasts.get(con!)!;
      const x = at.x - cam;
      element.hidden = con === naming || x < -200 || x > w + 200 || (wake < 0.4 && !clear);
      if (element.hidden) continue;
      setText(element, con!.name ?? "Ponle nombre");
      put(element, x, at.y);
      element.classList.toggle("up", wake > 0.5);
    }
    if (naming) {
      const { at } = names.find((n) => n.con === naming)!;
      scene.rouse(naming);
      put($("naming"), clamp(at.x - cam, 170, w - 170), clamp(at.y - 6, 76, 408));
    }
  }

  for (const con of game.cons) label(con);
  refreshSigns();
  refreshTags();

  return {
    layout,
    refreshSigns,
    finishNaming,
    get naming() {
      return naming !== null;
    },
    /** La hoja de la buhardilla, sobre su ventana. */
    attic: () => put($("attic"), clamp(scene.view.cx + ATTIC.x, 200, scene.view.w - 200), 212),
  };
}
