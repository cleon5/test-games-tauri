import { $ } from "@testgames/core";
import { jar } from "./art.ts";
import { INKS, MIDDLE, toCell, type Ink } from "./brew.ts";
import { liquidAt, LIQUID, type Point } from "./layout.ts";
import type { Scene } from "./scene.ts";
import type { Game } from "./sim.ts";

const CLICK_PX = 8;
/** Vueltas que sigue dando sola la cuchara al soltarla, y a qué velocidad como mucho. */
const COAST = { seconds: 2.4, max: 5, least: 0.6 };
/** Con el teclado remueve un rato por pulsación. */
const KEY_STIR = { seconds: 2, speed: 4 };

type Hold = { what: Ink | "spoon"; from: Point; sticky: boolean; /** Ya se ha arrastrado: volver al mismo sitio no es un clic corto. */ dragged: boolean };

/**
 * Lo que llevas en la mano: un frasco o la cuchara. Arrastrar lo suelta donde caiga; un clic
 * corto se lo queda pegado hasta el siguiente.
 */
export function createHands(options: {
  game: Game;
  scene: Scene;
  /** Del ratón a la mesa. */
  local: (mouse: Point) => Point;
  /** No se puede: por qué. */
  refuse: (why: "empty" | "full", ink: Ink) => void;
  changed: () => void;
  /** Con movimiento reducido, la cuchara se para al soltarla. */
  calm: () => boolean;
}) {
  const { game, scene, local, refuse, changed, calm } = options;
  const app = $("app");
  let hold: Hold | null = null;
  let mouse: Point = { x: -999, y: -999 };
  let spin = 0;

  const isFar = ({ from }: Hold): boolean => Math.hypot(mouse.x - from.x, mouse.y - from.y) >= CLICK_PX;
  /** Dónde cae en el líquido, en celdas. */
  const cellAt = (spot: Point, reach: number): Point | null => {
    const at = liquidAt(spot, reach);
    return at && { x: toCell(at.u), y: toCell(at.v) };
  };

  function pour(ink: Ink, cell: Point): boolean {
    if (scene.busy()) return false;
    const done = game.pour(ink, cell.x, cell.y);
    if (!done) refuse(game.hasRoom ? "empty" : "full", ink);
    changed();
    return done;
  }

  function take(what: Hold["what"], e: PointerEvent): void {
    game.touch();
    mouse = { x: e.clientX, y: e.clientY };
    hold = { what, from: { ...mouse }, sticky: false, dragged: false };
    if (what === "spoon") {
      spin = 0;
      app.classList.add("stirring");
      stirTo(mouse);
      return;
    }
    $("held").innerHTML = jar(what, Math.floor(game.jars[what]) / game.jarMax, "held-jar");
    $("held").hidden = false;
    $(`jar-${what}`).classList.add("away");
    app.classList.add("holding");
    carry();
  }
  /** Suelta sin hacer nada más. */
  function letGo(): void {
    if (!hold) return;
    const { what } = hold;
    hold = null;
    app.classList.remove("holding", "stirring");
    if (what === "spoon") {
      // Con el impulso que llevaba.
      if (Math.abs(spin) > COAST.least && !calm()) game.coast(COAST.seconds, Math.max(-COAST.max, Math.min(COAST.max, spin)));
      return;
    }
    $(`jar-${what}`).classList.remove("away");
    $("held").hidden = true;
  }
  /** Echa lo del frasco donde está el ratón. Si queda y va pegado, sigue en la mano. */
  function drop(): void {
    if (!hold || hold.what === "spoon") return letGo();
    const { what, sticky } = hold;
    const cell = cellAt(local(mouse), 1.1);
    const done = cell !== null && pour(what, cell);
    if (!done || !sticky || game.jars[what] < 1) return letGo();
    $("held").innerHTML = jar(what, Math.floor(game.jars[what]) / game.jarMax, "held-jar");
  }
  function carry(): void {
    if (!hold || hold.what === "spoon") return;
    const { x, y } = local(mouse);
    const over = liquidAt({ x, y }, 1.1) !== null;
    $("held").style.transform = `translate(${x - 25 + (over ? 34 : 0)}px, ${y - (over ? 46 : 33)}px) rotate(${over ? -118 : 0}deg)`;
  }
  function stirTo(to: Point): void {
    if (scene.busy()) return;
    const { x, y } = local(to);
    game.stir(toCell((x - LIQUID.x) / LIQUID.rx), toCell((y - LIQUID.y) / LIQUID.ry));
  }

  for (const ink of INKS) {
    const button = $(`jar-${ink}`);
    button.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || hold) return;
      e.stopPropagation();
      if (game.jars[ink] < 1) return refuse("empty", ink);
      take(ink, e);
    });
    // Con el teclado cae en el centro.
    button.addEventListener("click", (e) => {
      if (e.detail === 0) pour(ink, { x: MIDDLE, y: MIDDLE });
    });
  }
  $("mouth").addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || hold || scene.busy()) return;
    e.stopPropagation();
    take("spoon", e);
  });
  $("mouth").addEventListener("click", (e) => {
    if (e.detail !== 0 || scene.busy()) return;
    game.touch();
    game.whirl(KEY_STIR.seconds, KEY_STIR.speed);
  });

  window.addEventListener("pointerdown", (e) => {
    if (!hold?.sticky) return;
    e.stopPropagation();
    e.preventDefault();
    mouse = { x: e.clientX, y: e.clientY };
    if (e.button === 0) drop();
    else letGo();
  }, true);
  window.addEventListener("pointerup", (e) => {
    if (!hold || hold.sticky) return;
    mouse = { x: e.clientX, y: e.clientY };
    if (hold.dragged || isFar(hold)) drop();
    else hold.sticky = true;
  });
  window.addEventListener("pointercancel", letGo);
  window.addEventListener("contextmenu", (e) => e.preventDefault());
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") letGo();
  });

  return {
    letGo,
    get busy(): boolean {
      return hold !== null;
    },
    get stirring(): boolean {
      return hold?.what === "spoon";
    },
    /** Pegado a la mano, sin botón pulsado: hay que recoger el clic caiga donde caiga. */
    get sticky(): boolean {
      return hold?.sticky === true;
    },
    /** Lo que llevas, en la mesa. */
    get at(): Point | null {
      return hold && local(mouse);
    },
    move(to: Point): void {
      const before = mouse;
      mouse = to;
      if (!hold) return;
      hold.dragged ||= isFar(hold);
      if (hold.what !== "spoon") return carry();
      if (before.x === to.x && before.y === to.y) return;
      const angle = (p: Point) => {
        const { x, y } = local(p);
        return Math.atan2((y - LIQUID.y) / LIQUID.ry, (x - LIQUID.x) / LIQUID.rx);
      };
      const turn = angle(to) - angle(before);
      // Media de las últimas vueltas, en radianes por segundo.
      spin = spin * 0.85 + Math.atan2(Math.sin(turn), Math.cos(turn)) * 60 * 0.15;
      stirTo(to);
    },
  };
}
