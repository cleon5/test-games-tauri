import { $, setText } from "@testgames/core";
import { cycle, describeDust, describeStar, isStar, targets, type Tool } from "./aim.ts";
import { BASE_WIDTH, HIGH, MATCHES, NARROWEST } from "./balance.ts";
import type { Spot } from "./dust.ts";
import { GRIP, inBox, STAGE, starSize, STRIKER, THING_SPOTS, toBox, toStage, UNIT } from "./layout.ts";
import type { Game, Star } from "./sim.ts";
import type { createSpace } from "./space.ts";
import { carried, char, type createTable, type ItemId, place, type ShopId, UPGRADE_OF } from "./table.ts";

const MOVE_PX = 4;
/** Un toque más corto que esto sobre una clavada la suelta; más largo, es que quieres mover el polvo. */
const TAP_MS = 400;
/** Lo que hay que frotar para encender una cerilla. */
const RUB_PX = 26;
/** Hasta dónde corre el polvo tras el dedo, en unidades por segundo. */
const FASTEST = 70;
/** Lo que mueve cada flecha, en unidades. */
const KEY_MOVE = 4;
const TOOL_OF = { iman: "gravedad", lupa: "nuclear" } as const;
const clamp = (n: number, least: number, most: number) => Math.min(most, Math.max(least, n));
const calm = matchMedia("(prefers-reduced-motion: reduce)");

type Placed = keyof typeof TOOL_OF;
const PLACED: Placed[] = ["iman", "lupa"];

type Hand = { pointer: number; from: Spot; moved: boolean; since: number } & (
  | { kind: "dedo"; star: Star | null }
  | { kind: Placed; off: Spot; at: Spot }
  | { kind: Tool; el: HTMLElement; off: Spot; at: Spot; rub: number; lit: boolean }
  | { kind: "cajon"; width: number }
);

interface Options {
  game: Game;
  space: ReturnType<typeof createSpace>;
  table: ReturnType<typeof createTable>;
  /** Algo empezó a moverse: hay que calcular el polvo más a menudo. */
  wake: () => void;
  buy: (id: ShopId, star?: Star) => boolean;
  /** Cambió lo que hay sobre la mesa. */
  changed: () => void;
}

/** Todo lo que se hace con las manos: apretar el polvo, mover los objetos, encender y el cajón. Con ratón o con teclado. */
export function createHands({ game, space, table, wake, buy, changed }: Options) {
  const stage = $("stage");
  const floor = $("space");
  const pull = $("pull");
  let hand: Hand | null = null;
  let pointer: Spot = { x: -999, y: -999 };
  let overFloor = false;
  /** A dónde va el dedo, en unidades de la caja. */
  let aim: Spot | null = null;
  /** Con el teclado: el dedo sobre el fondo, y lo que llevas a elegir sitio. */
  let cursor: Spot | null = null;
  let choosing: { tool: Tool; index: number; el: HTMLElement } | null = null;
  /** La cerilla encendida, en la mano o donde la dejaste. */
  let flame: { el: HTMLElement; at: Spot } | null = null;
  let shown = -1;
  let chalkAt: Spot | null = null;

  const locate = (e: PointerEvent): Spot => {
    const box = stage.getBoundingClientRect();
    const scale = box.width / STAGE.width || 1;
    return { x: (e.clientX - box.left) / scale, y: (e.clientY - box.top) / scale };
  };
  const inside = (at: Spot) => inBox(at.x, at.y, game.width);
  const starAt = (at: Spot, margin?: number) => (inside(at) ? space.pick(at.x, at.y, margin) : null);
  const speak = (text: string) => setText($("spoken"), text);

  // ---------- Imán y lupa ----------
  const spotOf = (id: Placed) => (id === "iman" ? game.magnet : game.lens);
  function put(id: Placed, spot: Spot | null): void {
    game.place(TOOL_OF[id], spot);
    changed();
  }
  const middle = () => ({ x: game.width / 2, y: HIGH / 2 });

  // ---------- Cajón ----------
  const share = () => (game.target - NARROWEST) / (Math.max(BASE_WIDTH, game.widest) - NARROWEST);
  function slideTo(width: number): void {
    game.slideTo(width);
    wake();
  }

  // ---------- Usar lo que llevas ----------
  /** Suelta una canica o una chincheta sobre una estrella. Se paga ahora, no al agarrarla. */
  function use(tool: "canica" | "chincheta", star: Star): boolean {
    if (tool === "canica") return game.hasRoom(star) && buy("canica", star);
    if (!game.canHold(star) || (game.freeStabilizers <= 0 && !buy("chincheta"))) return false;
    const held = game.toggle(star);
    changed();
    return held;
  }
  function release(star: Star): void {
    if (star.fixed) game.toggle(star);
    changed();
  }
  const lacks = (tool: Tool) =>
    tool === "cerilla" ? !game.matches : !(tool === "chincheta" && game.freeStabilizers > 0) && !game.canBuy(UPGRADE_OF[tool]);

  // ---------- Ratón ----------
  function grab(e: PointerEvent, next: Hand): void {
    e.preventDefault();
    drop();
    letGo();
    hand = next;
    stage.setPointerCapture(e.pointerId);
    stage.classList.add("holding");
    table.note(null);
  }

  stage.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || hand) return;
    pointer = locate(e);
    const base = { pointer: e.pointerId, from: pointer, moved: false, since: performance.now() };
    if (e.target === floor) {
      // `grab` suelta lo que hubiera: el dedo se pone después.
      grab(e, { ...base, kind: "dedo", star: starAt(pointer, 4) });
      press(toBox(pointer.x, pointer.y, game.width));
      return;
    }
    if (pull.contains(e.target as Node)) return grab(e, { ...base, kind: "cajon", width: game.target });
    const id = (e.target as Element).closest<HTMLElement>(".thing")?.dataset.id as ItemId | undefined;
    if (id === "iman" || id === "lupa") {
      if (!game.levels[UPGRADE_OF[id]]) return;
      const at = where(id);
      grab(e, { ...base, kind: id, at, off: { x: pointer.x - at.x, y: pointer.y - at.y } });
    } else if (id === "canica" || id === "chincheta" || id === "cerilla") {
      if (lacks(id)) {
        if (id !== "cerilla") table.nudge(id);
        return;
      }
      const [x, y] = GRIP[id];
      // La cerilla se agarra por el palo; lo demás, por su punto.
      const off = id === "cerilla" ? { x, y: 60 } : { x, y };
      const el = carried(id, game.levels.planeta);
      grab(e, { ...base, kind: id, el, off, at: { x: pointer.x - off.x, y: pointer.y - off.y }, rub: 0, lit: false });
      changed();
    }
  });

  stage.addEventListener("pointermove", (e) => {
    const before = pointer;
    pointer = locate(e);
    overFloor = e.target === floor;
    if (!hand || hand.pointer !== e.pointerId) return;
    if (Math.hypot(pointer.x - hand.from.x, pointer.y - hand.from.y) >= MOVE_PX) hand.moved = true;
    if (hand.kind === "dedo") {
      press(toBox(pointer.x, pointer.y, game.width));
    } else if (hand.kind === "cajon") {
      slideTo(hand.width + (hand.from.x - pointer.x) / UNIT);
    } else {
      hand.at = { x: pointer.x - hand.off.x, y: pointer.y - hand.off.y };
      if (hand.kind === "iman" || hand.kind === "lupa") {
        const [x, y] = [hand.at.x + GRIP[hand.kind][0], hand.at.y + GRIP[hand.kind][1]];
        if (hand.moved) game.place(TOOL_OF[hand.kind], inside({ x, y }) ? toBox(x, y, game.width) : null);
      } else if (hand.kind === "cerilla" && !hand.lit) rub(hand, before);
    }
  });

  function rub(held: Extract<Hand, { kind: Tool }>, before: Spot): void {
    const [x, y] = [held.at.x + 7, held.at.y + 9];
    const { x: sx, y: sy, w, h } = STRIKER;
    held.rub = x > sx && x < sx + w && y > sy && y < sy + h ? held.rub + Math.abs(pointer.x - before.x) : 0;
    if (held.rub < RUB_PX || !game.strikeMatch()) return;
    held.lit = true;
    held.el.classList.add("lit");
    flame = { el: held.el, at: held.at };
    changed();
  }

  function finish(e: PointerEvent): void {
    if (!hand || hand.pointer !== e.pointerId) return;
    const held = hand;
    hand = null;
    stage.classList.remove("holding");
    if (held.kind === "dedo") {
      stopFinger();
      if (held.star?.fixed && !held.moved && performance.now() - held.since < TAP_MS) release(held.star);
    } else if (held.kind === "iman" || held.kind === "lupa") {
      // Un clic en la mesa lo lleva a la caja; soltarlo fuera lo devuelve.
      if (!held.moved && !spotOf(held.kind)) put(held.kind, middle());
    } else if (held.kind === "canica" || held.kind === "chincheta") {
      const star = held.moved ? starAt(pointer, 14) : null;
      if (star) use(held.kind, star);
      held.el.remove();
    } else if (held.kind === "cerilla" && !held.lit) held.el.remove();
    changed();
  }
  stage.addEventListener("pointerup", finish);
  stage.addEventListener("pointercancel", () => letGo());
  stage.addEventListener("lostpointercapture", () => letGo());
  stage.addEventListener("pointerleave", () => {
    if (!hand) pointer = { x: -999, y: -999 };
    overFloor = false;
  });

  function press({ x, y }: Spot): void {
    aim = { x: clamp(x, 0, game.width), y: clamp(y, 0, HIGH) };
    wake();
  }
  function stopFinger(): void {
    aim = null;
    game.finger = null;
  }
  /** Si Windows corta el gesto o guardas la caja, cada cosa vuelve a su sitio y nada se cobra. */
  function letGo(): void {
    stopFinger();
    if (!hand) return;
    if ("el" in hand && !(hand.kind === "cerilla" && hand.lit)) hand.el.remove();
    hand = null;
    stage.classList.remove("holding");
    changed();
  }

  // ---------- Teclado ----------
  const spots = () => (choosing ? targets(game, choosing.tool) : []);
  const chosen = (): Spot | null => {
    if (!choosing) return null;
    const list = spots();
    choosing.index = Math.min(choosing.index, list.length - 1);
    return list[choosing.index] ?? null;
  };
  function tell(spot: Spot): void {
    const place = `${choosing!.index + 1} de ${spots().length}`;
    speak(isStar(spot) ? `Estrella ${place}, ${spot.mass} de masa` : `Nube ${place}`);
  }
  function take(tool: Tool): void {
    if (lacks(tool)) {
      if (tool !== "cerilla") table.nudge(tool);
      speak(tool === "cerilla" ? "No quedan cerillas" : "No te alcanza");
      return;
    }
    if (!targets(game, tool).length) {
      speak("Ahora no hay dónde usarla");
      return;
    }
    choosing = { tool, index: 0, el: carried(tool, game.levels.planeta) };
    changed();
    tell(chosen()!);
  }
  function drop(): void {
    choosing?.el.remove();
    if (choosing) changed();
    choosing = null;
  }
  function useChosen(): void {
    const spot = chosen();
    const tool = choosing?.tool;
    drop();
    if (!spot || !tool) return;
    if (tool === "cerilla") {
      const done = game.strikeMatch() && game.touchFlame(spot.x, spot.y);
      speak(done === "estrella" ? "Estalla" : done ? "Nace una estrella" : "No prendió");
    } else speak(isStar(spot) && use(tool, spot) ? "Hecho" : "No se pudo");
    changed();
  }

  stage.addEventListener("click", (e) => {
    const id = (e.target as Element).closest<HTMLElement>(".thing")?.dataset.id as ItemId | undefined;
    if (!id) return;
    if (id === "tiza" || id === "color") buy(id);
    else if ((id === "iman" || id === "lupa") && !game.levels[UPGRADE_OF[id]]) buy(id);
    else if (e.detail !== 0) return; // Lo demás, con el ratón, se arrastra.
    else if (id === "iman" || id === "lupa") {
      put(id, spotOf(id) ? null : middle());
      speak(spotOf(id) ? "Sobre la caja. Muévelo con las flechas" : "En la mesa");
    } else if (id === "canica" || id === "chincheta" || id === "cerilla") {
      if (choosing?.tool === id) useChosen();
      else {
        drop();
        take(id);
      }
    }
  });

  const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  stage.addEventListener("keydown", (e) => {
    const arrow = ARROWS[e.key];
    if (e.key === "Escape" && (choosing || hand)) {
      // Con algo en la mano, Esc lo suelta; si no, guarda la caja.
      e.stopPropagation();
      drop();
      letGo();
      speak("Suelto");
      return;
    }
    const id = (e.target as HTMLElement).dataset.id as ItemId | undefined;
    if (e.target === floor) {
      if (!cursor || (!arrow && e.key !== " ")) return;
      if (arrow) cursor = { x: clamp(cursor.x + arrow[0] * KEY_MOVE, 0, game.width), y: clamp(cursor.y + arrow[1] * KEY_MOVE, 0, HIGH) };
      if (e.key === " " || aim) press(cursor);
    } else if (!arrow) return;
    else if (choosing) {
      choosing.index = cycle(spots().length, choosing.index, arrow[0] + arrow[1] > 0 ? 1 : -1);
      const spot = chosen();
      if (spot) tell(spot);
    } else if (pull.contains(e.target as Node)) slideTo(game.target - (arrow[0] || arrow[1]) * KEY_MOVE);
    else if ((id === "iman" || id === "lupa") && spotOf(id)) {
      const at = spotOf(id)!;
      put(id, { x: at.x + arrow[0] * KEY_MOVE, y: at.y + arrow[1] * KEY_MOVE });
    } else return;
    e.preventDefault();
  });
  floor.addEventListener("keyup", (e) => {
    if (e.key === " ") stopFinger();
  });
  floor.addEventListener("focus", () => {
    if (!floor.matches(":focus-visible")) return;
    cursor = middle();
    speak("Las flechas mueven el dedo y la barra espaciadora aprieta el polvo");
  });
  floor.addEventListener("blur", () => {
    if (cursor) stopFinger();
    cursor = null;
  });
  stage.addEventListener("focusout", drop);

  // ---------- Lo que se ve ----------
  /** Esquina donde se dibuja el imán o la lupa. */
  function where(id: Placed): Spot {
    if (hand?.kind === id && hand.moved) return hand.at;
    const spot = spotOf(id);
    if (!spot) return { x: THING_SPOTS[id][0], y: THING_SPOTS[id][1] };
    const at = toStage(spot.x, spot.y, game.width);
    return { x: at.x - GRIP[id][0], y: at.y - GRIP[id][1] };
  }

  function drawChalk(): void {
    const el = table.things.tiza;
    const [x, y] = THING_SPOTS.tiza;
    const spot = calm.matches ? null : game.chalk;
    el.classList.toggle("lift", spot !== null);
    if (!spot && !chalkAt) return;
    if (!spot) {
      chalkAt = null;
      el.classList.add("home");
      place(el, x, y);
      return;
    }
    el.classList.remove("home");
    const to = toStage(spot.x, spot.y, game.width);
    const from = chalkAt ?? { x, y };
    chalkAt = { x: from.x + (to.x - 6 - from.x) * 0.35, y: from.y + (to.y - 22 - from.y) * 0.35 };
    place(el, chalkAt.x, chalkAt.y);
  }

  /** La cerilla encendida prende la nube que toque, o la mecha de una estrella grande. */
  function drawFlame(now: number, width: number): void {
    if (!flame) return;
    if (hand?.kind === "cerilla" && hand.lit) flame.at = hand.at;
    const tip = { x: flame.at.x + GRIP.cerilla[0], y: flame.at.y + GRIP.cerilla[1] };
    if (game.burning && inside(tip)) {
      const at = toBox(tip.x, tip.y, width);
      if (game.touchFlame(at.x, at.y)) changed();
    }
    if (game.burning) {
      const k = calm.matches ? 1 : 0.75 + 0.25 * Math.sin(now / 45) ** 2;
      flame.el.querySelector(".flame")?.setAttribute("transform", `translate(${7 - 7 * k} 0) scale(${k})`);
      return;
    }
    const { el } = flame;
    flame = null;
    if (hand?.kind === "cerilla" && hand.lit) {
      hand = null;
      stage.classList.remove("holding");
    }
    el.classList.remove("lit");
    el.classList.add("spent");
    char(el);
    window.setTimeout(() => {
      el.remove();
      changed();
    }, 1300);
  }

  function drawFlag(): void {
    const flag = $("flag");
    const ring = $("ring");
    const tool = choosing?.tool ?? (hand && "el" in hand ? hand.kind : null);
    const target = choosing ? chosen() : tool ? starAt(pointer, 14) : hand?.kind === "dedo" ? starAt(pointer, 4) : !hand && overFloor ? starAt(pointer) : null;
    const star = target && isStar(target) ? target : null;
    let text = "";
    let hot = false;
    let at = pointer;
    if (star) {
      ({ text, hot } = describeStar(star, { holding: tool, room: game.hasRoom(star), hole: game.hole !== null }));
      const spot = toStage(star.x, star.y, game.width);
      const size = starSize(star.mass) * 1.5;
      at = { x: spot.x + size, y: spot.y - size };
    } else if (target) {
      text = "Prender esta nube";
      at = toStage(target.x, target.y, game.width);
    } else if (game.finger) {
      ({ text, hot } = describeDust(game.around(game.finger.x, game.finger.y), game.crowded(game.finger)));
      at = toStage(game.finger.x, game.finger.y, game.width);
    }
    flag.classList.toggle("on", text !== "");
    if (text) {
      setText(flag, text);
      flag.classList.toggle("hot", hot);
      place(flag, clamp(at.x + 14, 0, 640), clamp(at.y - 34, -20, 330));
    }
    const marked = target && (tool || choosing);
    ring.classList.toggle("on", !!marked);
    if (!marked) return;
    const r = star ? starSize(star.mass) * 1.75 + 6 : MATCHES.reach * UNIT;
    const { x, y } = toStage(target.x, target.y, game.width);
    Object.assign(ring.style, { width: `${2 * r}px`, height: `${2 * r}px` });
    place(ring, x - r, y - r);
    if (choosing) place(choosing.el, x - GRIP[choosing.tool][0], y - GRIP[choosing.tool][1] - (choosing.tool === "cerilla" ? 0 : r * 0.6));
  }

  // Notas: al pasar por encima o llegar con el teclado.
  const noteFor = (el: Element): ItemId | null => {
    if (el.closest("#pull")) return "cajon";
    if (el.closest("#close")) return "funda";
    return (el.closest<HTMLElement>("[data-id]")?.dataset.id as ItemId | undefined) ?? null;
  };
  const app = $("app");
  app.addEventListener("pointerover", (e) => {
    const id = hand ? null : noteFor(e.target as Element);
    // Sobre la caja estorbaría: ya sabes lo que hacen.
    const hidden = ((id === "iman" || id === "lupa") && spotOf(id) !== null && !(e.target as Element).closest(".ticket")) || id === null;
    if (hidden ? table.noted() !== null : table.noted() !== id) table.note(hidden ? null : id);
  });
  app.addEventListener("pointerleave", () => table.note(null));
  app.addEventListener("focusin", (e) => {
    if ((e.target as Element).matches(":focus-visible")) table.note(noteFor(e.target as Element));
  });
  app.addEventListener("focusout", () => table.note(null));

  return {
    pressing: () => aim !== null,
    busy: () => hand !== null || choosing !== null || flame !== null || game.chalk !== null || game.lively,
    /** Cerillas que faltan de la mesa sin estar encendidas. */
    unlit: () => Number((hand?.kind === "cerilla" && !hand.lit) || choosing?.tool === "cerilla"),
    /** El imán que se dibuja con la caja: en la mano, va por encima de todo. */
    magnet: (): Spot | null => (hand?.kind === "iman" ? null : game.magnet),
    /** El dedo que se dibuja: apretando, o el del teclado. */
    finger: (): Spot | null => game.finger ?? cursor,
    /** Lleva el dedo de la partida hacia donde aprietas, sin saltos. */
    stir(seconds: number): void {
      if (!aim) return;
      const from = game.finger ?? aim;
      const share = 1 - 0.5 ** (seconds * 60);
      const [dx, dy] = [(aim.x - from.x) * share, (aim.y - from.y) * share];
      game.finger = {
        x: clamp(from.x + dx, 0, game.width), y: from.y + dy,
        vx: clamp(dx / seconds, -FASTEST, FASTEST), vy: clamp(dy / seconds, -FASTEST, FASTEST),
      };
    },
    draw(now: number): void {
      const width = space.width(now);
      if (Math.abs(width - shown) > 0.01) {
        shown = width;
        table.slide(width, share());
      }
      for (const id of PLACED) {
        const { x, y } = where(id);
        // Vuelve rodando a la mesa; sobre la caja va pegado al cajón.
        table.things[id].classList.toggle("home", !spotOf(id) && hand?.kind !== id);
        place(table.things[id], x, y);
      }
      table.things.iman.classList.toggle("inside", game.magnet !== null && hand?.kind !== "iman");
      drawChalk();
      if (hand && "el" in hand) place(hand.el, hand.at.x, hand.at.y);
      drawFlame(now, width);
      drawFlag();
    },
    letGo(): void {
      drop();
      letGo();
    },
  };
}
