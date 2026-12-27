import { $, setText } from "@testgames/core";
import { MATCH, type Pigment, PIGMENT_COLORS, PIGMENT_NAMES, pourSpeed, radius, TIERS } from "./balance.ts";
import { compass } from "./color.ts";
import { type Bubble, type Delivery, type Game, STEP_SECONDS, wax } from "./sim.ts";
import { type createLavaView, type Scene, UNIT } from "./view.ts";

const MOVE_PX = 4;
/** El gotero solo suelta pigmento tras quedarse este rato en una bola: así puede pasar por encima de otras. */
const DWELL_MS = 220;
/** Con el calor justo entra a tirones: el motivo sigue a la vista entre uno y otro. */
const STUCK_MS = 1200;
/** Lo que echa cada pulsación con el teclado. */
const KEY_POUR = 0.25;
const calm = matchMedia("(prefers-reduced-motion: reduce)");

interface Options {
  game: Game;
  goal: () => { lab: readonly [number, number, number] } | null;
  lava: () => ReturnType<typeof createLavaView>;
  onFound: (names: string[]) => void;
  onDelivered: (bubble: Bubble, result: Delivery) => void;
  onRefused: () => void;
  /** Lo que el jugador acaba de aprender a hacer. */
  onDone: (what: "unir" | "teñir" | "partir") => void;
}

type Spot = Bubble | "order" | "tin";

/** «82 %, más amarillo». Nunca dice 95 sin serlo: redondea hacia abajo. */
export function describe(likeness: number, from: readonly [number, number, number], to: readonly [number, number, number]): string {
  return likeness >= MATCH ? "¡Ese!" : `${Math.floor(likeness * 100)} %, ${compass(from, to)}`;
}

/** Todo lo que se hace con la cera: agarrar, unir, partir, teñir, entregar y tirar. Con ratón o con teclado. */
export function createHands({ game, goal, lava, onFound, onDelivered, onRefused, onDone }: Options) {
  const app = $("app");
  const glass = $("glass");
  /** Cursor en píxeles de la repisa. */
  let pointer = { x: -999, y: -999 };
  let grabbed: { x: number; y: number; moved: boolean } | null = null;
  let dropper: { pigment: Pigment; jar: HTMLElement; keyboard: boolean } | null = null;
  let over: { bubble: Bubble; since: number } | null = null;
  /** Por qué el gotero no echa nada. */
  let stuck = "";
  let stuckAt = -STUCK_MS;
  let chosen: Bubble | null = null;
  let carrying: { spot: Spot | null } | null = null;

  function locate(e: PointerEvent | MouseEvent): void {
    const box = app.getBoundingClientRect();
    const fit = box.width / app.offsetWidth;
    pointer = { x: (e.clientX - box.left) / fit, y: (e.clientY - box.top) / fit };
  }
  const corner = { x: 285, y: 122 };
  const inGlass = () => ({ x: (pointer.x - corner.x) / UNIT, y: (pointer.y - corner.y) / UNIT });
  const overGlass = () => {
    const { x, y } = pointer;
    return x > corner.x && x < corner.x + 144 && y > corner.y - 4 && y < corner.y + 268;
  };
  const touching = (id: string): boolean => {
    const [box, base] = [$(id).getBoundingClientRect(), app.getBoundingClientRect()];
    const fit = base.width / app.offsetWidth;
    const [x, y] = [base.left + pointer.x * fit, base.top + pointer.y * fit];
    return x > box.left && x < box.right && y > box.top && y < box.bottom;
  };
  const underPointer = (): Bubble | null => {
    if (!overGlass()) return null;
    const { x, y } = inGlass();
    // La que llevas en la mano pide más puntería; al ir a agarrar hay algo de margen.
    return lava().pick(x, y, game.held, game.held ? 0 : undefined);
  };

  function drop(bubble: Bubble, spot: Spot | null): void {
    game.held = null;
    if (spot === "order") {
      const result = game.deliver(bubble);
      if (result) onDelivered(bubble, result);
      else onRefused();
    } else if (spot === "tin") {
      game.toss(bubble);
    } else if (spot) {
      onFound(game.join(spot, bubble) ?? []);
      chosen = spot;
      onDone("unir");
    }
  }

  function endHold(): void {
    app.classList.remove("holding");
    $("order").classList.remove("over");
    $("tin").classList.remove("over");
    grabbed = null;
  }

  function putDropperBack(): void {
    dropper?.jar.classList.remove("out");
    dropper = over = null;
    stuck = "";
  }

  glass.addEventListener("pointerdown", (e) => {
    locate(e);
    const bubble = e.button === 0 && !carrying ? underPointer() : null;
    if (!bubble) return;
    if (dropper) putDropperBack();
    game.held = bubble;
    grabbed = { ...pointer, moved: false };
    app.setPointerCapture(e.pointerId);
    app.classList.add("holding");
  });
  // En `app`: al capturar el cursor, los clics ya no llegan al vidrio.
  app.addEventListener("dblclick", (e) => {
    locate(e);
    const bubble = underPointer();
    if (bubble && game.cut(bubble)) onDone("partir");
  });
  app.addEventListener("pointermove", (e) => {
    locate(e);
    if (grabbed && Math.hypot(pointer.x - grabbed.x, pointer.y - grabbed.y) >= MOVE_PX) grabbed.moved = true;
    if (!grabbed) return;
    $("order").classList.toggle("over", !overGlass() && touching("order"));
    $("tin").classList.toggle("over", !overGlass() && touching("tin"));
  });
  app.addEventListener("pointerleave", () => {
    if (!grabbed && !dropper) pointer = { x: -999, y: -999 };
  });
  app.addEventListener("pointerup", (e) => {
    locate(e);
    if (dropper && !dropper.keyboard) putDropperBack();
    const bubble = game.held;
    if (!grabbed || !bubble) return;
    const target = grabbed.moved ? underPointer() : null;
    if (target) drop(bubble, target);
    else if (grabbed.moved && overGlass()) game.release(inGlass().x, inGlass().y);
    else if (grabbed.moved && touching("order")) drop(bubble, "order");
    else if (grabbed.moved && touching("tin")) drop(bubble, "tin");
    // En cualquier otro sitio vuelve a donde estaba.
    game.held = null;
    endHold();
  });
  // Si Windows corta el gesto, la bola vuelve a su sitio y el gotero a su frasco.
  app.addEventListener("pointercancel", () => {
    if (grabbed) game.held = null;
    endHold();
    if (dropper && !dropper.keyboard) putDropperBack();
  });

  function takeDropper(pigment: Pigment, jar: HTMLElement, keyboard: boolean): void {
    putDropperBack();
    dropper = { pigment, jar, keyboard };
    jar.classList.add("out");
    $("ink").setAttribute("fill", PIGMENT_COLORS[pigment]!.css);
    if (keyboard) {
      glass.focus();
      speak(`Gotero con ${PIGMENT_NAMES[pigment].toLowerCase()}. Intro echa un cuarto de parte; Escape lo guarda.`);
    }
  }

  /** `null` si no pudo, y deja escrito el motivo. */
  function pourInto(bubble: Bubble, pigment: Pigment, size: number): string[] | null {
    const found = game.pour(bubble, pigment, size);
    if (!found) {
      stuck = game.fits(bubble, size) ? "Falta calor" : "No cabe más cera";
      stuckAt = performance.now();
    } else if (performance.now() - stuckAt > STUCK_MS) stuck = "";
    if (found) onDone("teñir");
    return found;
  }

  /** Una vez por paso de la simulación. */
  function step(): void {
    if (!dropper || dropper.keyboard) return;
    const bubble = underPointer();
    if (!bubble) {
      over = null;
      stuck = "";
      return;
    }
    if (over?.bubble !== bubble) over = { bubble, since: performance.now() };
    if (performance.now() - over.since < DWELL_MS) return;
    onFound(pourInto(bubble, dropper.pigment, pourSpeed(game.levels.fino > 0) * STEP_SECONDS) ?? []);
    // Mientras la tocas con el gotero se queda casi quieta.
    bubble.vx *= 0.4;
    bubble.vy *= 0.4;
  }

  // ---------- Teclado ----------
  const speak = (text: string) => setText($("spoken"), text);
  const ordered = () => [...game.bubbles].sort((a, b) => a.x - b.x || a.y - b.y);
  function likeness(bubble: Bubble): string {
    const to = goal();
    return to ? describe(game.likenessOf(bubble), bubble.color.lab, to.lab) : "sin encargo";
  }
  function tellSpot(spot: Spot): void {
    if (spot === "order") speak(`Encargo. Tu bola: ${likeness(game.held!)}`);
    else if (spot === "tin") speak("Lata de restos");
    else speak(`Bola ${ordered().indexOf(spot) + 1} de ${game.bubbles.length}: ${likeness(spot)}`);
  }
  function cycle<T>(list: T[], from: T | null, by: number): T | null {
    const at = from === null ? -1 : list.indexOf(from);
    return list[at < 0 ? (by > 0 ? 0 : list.length - 1) : (at + by + list.length) % list.length] ?? null;
  }
  function letGo(): void {
    if (!carrying) return;
    carrying = null;
    game.held = null;
    endHold();
  }

  glass.addEventListener("focus", () => {
    if (!glass.matches(":focus-visible")) return;
    chosen = chosen && game.bubbles.includes(chosen) ? chosen : (ordered()[0] ?? null);
  });
  glass.addEventListener("blur", () => {
    letGo();
    chosen = null;
    if (dropper?.keyboard) putDropperBack();
  });
  glass.addEventListener("keydown", (e) => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    const cancels = e.key === "Escape" && (carrying || dropper);
    if (!by && !["Enter", " "].includes(e.key) && !cancels) return;
    e.preventDefault();
    e.stopPropagation(); // Con algo en la mano, Escape lo suelta; si no, recoge la repisa.
    if (grabbed) return;
    if (chosen && !game.bubbles.includes(chosen)) chosen = null;
    if (cancels) {
      letGo();
      putDropperBack();
      speak("Suelto");
    } else if (by && carrying) {
      const spots: Spot[] = [...ordered().filter((b) => b !== game.held), "order", "tin"];
      carrying.spot = cycle(spots, carrying.spot, by);
      $("order").classList.toggle("over", carrying.spot === "order");
      $("tin").classList.toggle("over", carrying.spot === "tin");
      if (carrying.spot) tellSpot(carrying.spot);
    } else if (by) {
      chosen = cycle(ordered(), chosen, by);
      if (chosen) tellSpot(chosen);
    } else if (carrying) {
      const { spot } = carrying;
      const bubble = game.held;
      letGo();
      if (bubble) drop(bubble, spot);
    } else if (!chosen) {
      return;
    } else if (e.key === " ") {
      const cut = game.cut(chosen);
      speak(cut ? "Partida en dos" : "Es demasiado pequeña para partirla");
      if (cut) onDone("partir");
    } else if (dropper) {
      const found = pourInto(chosen, dropper.pigment, KEY_POUR);
      speak(found ? likeness(chosen) : stuck);
      onFound(found ?? []);
    } else {
      game.held = chosen;
      carrying = { spot: null };
      speak("Agarrada. Flechas para elegir dónde dejarla e Intro para soltarla.");
    }
  });

  // ---------- Lo que se ve ----------
  const held = (): Scene["held"] => {
    const bubble = game.held;
    if (!bubble) return null;
    if (grabbed) return { bubble, at: !grabbed.moved || overGlass() ? (grabbed.moved ? inGlass() : { x: bubble.x, y: bubble.y }) : null };
    if (!carrying?.spot) return { bubble, at: { x: bubble.x, y: bubble.y } };
    const { spot } = carrying;
    if (typeof spot === "string") return { bubble, at: null };
    return { bubble, at: { x: spot.x, y: Math.max(radius(wax(bubble)), spot.y - radius(wax(spot)) - 4) } };
  };
  const marked = (): Bubble | null => {
    if (carrying?.spot && typeof carrying.spot !== "string") return carrying.spot;
    if (chosen && document.activeElement === glass && glass.matches(":focus-visible")) return chosen;
    return underPointer();
  };
  /** Dónde se dibuja lo que está fuera de la lámpara. */
  function outside(): { x: number; y: number } {
    if (!carrying) return pointer;
    return carrying.spot === "tin" ? { x: 240, y: 400 } : { x: 125, y: 330 };
  }

  function drawBlob(now: number, bubble: Bubble | null): void {
    $("blob").classList.toggle("on", bubble !== null);
    const seen = bubble && lava().seen(bubble);
    if (!seen) return;
    const at = outside();
    const r = seen.r * UNIT;
    $("blob").style.translate = `${at.x - 70}px ${at.y - 70}px`;
    const [path, shine] = $("blob").firstElementChild!.children as unknown as [SVGPathElement, SVGEllipseElement];
    path.setAttribute("d", wobbly(r, calm.matches ? 0 : now));
    path.setAttribute("fill", `rgb(${seen.rgb.map(Math.round).join(" ")})`);
    for (const [key, value] of Object.entries({ cx: -r * 0.34, cy: -r * 0.4, rx: r * 0.22, ry: r * 0.12 })) shine.setAttribute(key, String(value));
  }

  function drawDropper(now: number): void {
    $("dropper").classList.toggle("on", dropper !== null);
    $("dropper").classList.toggle("fine", game.levels.fino > 0);
    if (!dropper) return;
    const fine = game.levels.fino > 0;
    $("tube").setAttribute("d", fine ? "M20 88l-1.500-16-2.500-4V38h8v30l-2.500 4z" : "M20 88l-4-14V38h8v36z");
    $("ink").setAttribute("d", fine ? "M20 86l-.700-14-1.800-5V52h5v15l-1.800 5z" : "M20 86l-3-12V52h6v22z");
    const seen = dropper.keyboard && chosen && lava().seen(chosen);
    const at = seen ? { x: corner.x + seen.x * UNIT, y: corner.y + seen.y * UNIT } : dropper.keyboard ? { x: 357, y: 118 } : pointer;
    const pouring = over && !stuck && now - over.since >= DWELL_MS && !calm.matches;
    $("dropper").style.translate = `${at.x - 20 + (pouring ? Math.sin(now / 40) : 0)}px ${at.y - 86}px`;
  }

  function drawFlag(): void {
    const target = marked();
    const bubble = game.held ?? target;
    const to = goal();
    const seen = bubble && lava().seen(bubble);
    $("flag").classList.toggle("on", !!seen && (!!to || !!stuck));
    if (!bubble || !seen || (!to && !stuck)) return;
    const like = game.likenessOf(bubble);
    setText($("flag"), stuck || describe(like, bubble.color.lab, to!.lab));
    $("flag").classList.toggle("near", !stuck && like >= TIERS[1].from);
    const out = held()?.bubble === bubble && !held()!.at;
    const at = out ? outside() : { x: corner.x + seen.x * UNIT, y: corner.y + seen.y * UNIT };
    const r = seen.r * UNIT;
    // Con el gotero encima, la etiqueta se aparta de él.
    $("flag").style.translate = `${at.x + r * 0.8 + (dropper ? 14 : 0)}px ${Math.max(60, at.y - r - 24)}px`;
  }

  return {
    step,
    takeDropper,
    /** Suelta todo, por ejemplo al recoger la repisa. */
    reset(): void {
      letGo();
      if (grabbed) game.held = null;
      endHold();
      putDropperBack();
      pointer = { x: -999, y: -999 };
    },
    /** Con algo en la mano el dibujo va más fino. */
    busy: (): boolean => held() !== null || dropper !== null,
    scene: (): Pick<Scene, "held" | "marked"> => ({ held: held(), marked: marked() }),
    draw(now: number): void {
      const hand = held();
      drawBlob(now, hand && !hand.at ? hand.bubble : null);
      drawDropper(now);
      drawFlag();
      glass.classList.toggle("grab", underPointer() !== null);
    },
  };
}

/** Un borde de cera blanda, que se mueve un poco. */
function wobbly(r: number, now: number): string {
  const points = Array.from({ length: 8 }, (_, i) => {
    const angle = (i / 8) * Math.PI * 2;
    const reach = r * (1 + 0.07 * Math.sin(now / 170 + i * 1.9));
    return [reach * Math.cos(angle), reach * Math.sin(angle) * 1.05] as const;
  });
  const middle = (i: number) => {
    const [a, b] = [points[i % 8]!, points[(i + 1) % 8]!];
    return `${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2}`;
  };
  return `M${middle(7)}${points.map((p, i) => `Q${p[0]} ${p[1]} ${middle(i)}`).join("")}Z`;
}
