import { $, setText } from "@testgames/core";
import { shears } from "./art.ts";
import { minuteAt, prefix, type Cloth, type Prefix } from "./cloth.ts";
import { best, nearest, settle, type Mold } from "./cut.ts";
import { clothHeight, DENSE, LOOM, SCENE } from "./layout.ts";
import { carries, meets, orderOf, patchOf, times, type OrderId } from "./orders.ts";
import { paintCloth } from "./paint.ts";
import { sew, SHAPES, stretchOf, tallPath, widthOf } from "./pieces.ts";
import { make, orderCard, stamp, type Scene } from "./scene.ts";
import type { Game } from "./sim.ts";
import { detailText, lasting, reales } from "./words.ts";

interface Placed {
  order: OrderId;
  /** `null` mientras va en la mano, fuera de la tela. */
  at: number | null;
  element: HTMLElement;
}
interface Actions {
  /** Ya se cobró: hay que guardar antes de que se mueva una tijera. */
  sold(): void;
  /** Se abrió o se cerró la mesa. */
  changed(): void;
}

export const dayText = (minute: number): string => new Date(minute * 60_000).toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long" });
/** La mitad de la etiqueta más larga de un molde. */
const TAG = 270;
const upper = (text: string): string => text[0]!.toUpperCase() + text.slice(1);

/** La mesa de corte: la tela de ayer extendida donde estaba el telar, con los moldes encima. */
export function createCutting(game: Game, scene: Scene, act: Actions) {
  const table = $("table");
  const canvas = document.createElement("canvas");
  canvas.id = "spread";
  const ctx = canvas.getContext("2d")!;
  const feel = make(`<div id="touch" data-hit></div>`);
  const spots = make(`<div id="molds"></div>`);
  table.append(canvas, feel, spots);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, calm.matches ? 0 : ms));

  let cloth: Cloth | null = null;
  let sums: Prefix = [];
  let placed: Placed[] = [];
  let drag: { it: Placed; dx: number; dy: number; from: [x: number, y: number]; moved: boolean } | null = null;
  let stage: "closed" | "molds" | "cutting" | "done" = "closed";
  /** Los moldes de cada tela que se dejó para luego. */
  const kept = new Map<number, Mold[]>();

  const molds = (not?: Placed): Mold[] => placed.flatMap(({ order, at }, i) => (at === null || placed[i] === not ? [] : [{ order, at }]));

  function open(next: Cloth): void {
    if (stage === "cutting" || (stage === "molds" && next === cloth)) return;
    if (stage === "molds") kept.set(cloth!.id, molds());
    cloth = game.open = next;
    sums = prefix(next);
    stage = "molds";
    clear();
    scene.lay(next);
    canvas.width = next.rows.length * LOOM.cell * DENSE;
    canvas.height = clothHeight(next.warps) * DENSE;
    canvas.style.width = feel.style.width = `${next.rows.length * LOOM.cell}px`;
    paintCloth(ctx, next, LOOM.cell * DENSE, { rows: [0, next.rows.length] });
    $("orders").replaceChildren(...next.orders.map((id, i) => {
      const card = orderCard(orderOf(id), i, next.details[id]);
      card.addEventListener("pointerdown", (e) => grab(e, id));
      card.addEventListener("click", (e) => e.detail === 0 && place(id, best(next, id)?.at ?? 0));
      return card;
    }));
    for (const mold of kept.get(next.id) ?? []) put(add(mold.order), mold.at);
    setText($("length"), lasting(next.rows.length));
    scene.say(`${upper(dayText(minuteAt(next, 0)))}. Arrastra cada pedido a la tela y muévelo hasta su mejor tramo.`, Infinity);
    draw();
    act.changed();
  }

  function clear(): void {
    placed = [];
    drag = null;
    spots.replaceChildren();
    $("hang").replaceChildren();
  }

  /** Vuelve al telar. Los moldes de una tela sin cortar se guardan hasta cerrar el juego. */
  function close(): void {
    if (stage === "closed" || stage === "cutting") return;
    if (stage === "molds") kept.set(cloth!.id, molds());
    stage = "closed";
    cloth = game.open = null;
    clear();
    $("acts").replaceChildren();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    scene.lay(null);
    act.changed();
  }

  // --- Moldes ---
  function add(order: OrderId): Placed {
    const width = widthOf(order);
    const outline = tallPath(SHAPES[order].outline, stretchOf(cloth!));
    const height = clothHeight(cloth!.warps);
    const element = make(`<div class="mold" tabindex="0" role="group" data-hit><svg width="${width}" height="${height}" aria-hidden="true"><path d="M0 0H${width}V${height}H0Z${outline}" fill="#f4fbf7" fill-opacity=".74" fill-rule="evenodd"/><path d="${outline}" fill="none" stroke="#fff" stroke-width="3.5"/><path d="${outline}" fill="none" stroke="#1f2d4d" stroke-width="1.5" stroke-dasharray="6 4"/><path d="M.75 .75H${width - 0.75}V${height - 0.75}H.75Z" fill="none" stroke="#1f2d4d" stroke-width="1.5"/></svg><div class="tag"><em></em><b></b></div></div>`);
    element.style.width = `${width}px`;
    const it: Placed = { order, at: null, element };
    element.addEventListener("pointerdown", (e) => grab(e, order, it));
    element.addEventListener("keydown", (e) => {
      const step = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
      if (step) {
        e.preventDefault();
        slide(it, step * (e.shiftKey ? 10 : 1));
      } else if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        drop(it);
        cardOf(order)?.focus();
      }
    });
    placed.push(it);
    spots.append(element);
    return it;
  }
  const cardOf = (order: OrderId) => $("orders").querySelector<HTMLElement>(`[data-order="${order}"]`);

  function put(it: Placed, at: number): void {
    it.at = at;
    const { element } = it;
    const order = orderOf(it.order);
    const patch = patchOf(cloth!, sums, at, order.width);
    const good = meets(order, patch);
    const detail = cloth!.details[it.order];
    const worn = detail ? ` ${detailText(detail).split(":")[0]}, ${carries(order, patch) ? "sí" : "no"}.` : "";
    const pay = settle(cloth!, [{ order: it.order, at }]).pieces[0]!.pay;
    const why = `${order.says(patch)}.${good ? worn : ""} ${good ? `Pagan ×${times(order, patch).toFixed(1).replace(".", ",")}:` : "No cumple, a la tienda:"}`;
    element.classList.toggle("ok", good);
    element.classList.remove("off");
    // Junto a los bordes, la etiqueta se apoya en el molde en vez de centrarse: si no, se saldría.
    const middle = LOOM.x + at * LOOM.cell + widthOf(it.order) / 2;
    element.classList.toggle("west", middle < TAG);
    element.classList.toggle("east", middle > SCENE.w - TAG);
    Object.assign(element.style, { left: `${LOOM.x + at * LOOM.cell}px`, top: `${LOOM.y}px` });
    setText(element.querySelector("em")!, `${why} `);
    setText(element.querySelector("b")!, String(pay));
    element.setAttribute("aria-label", `${order.name}. ${why} ${reales(pay)}. Flechas para moverla, Suprimir para quitarla.`);
  }
  /** Con las flechas: un paso, o al otro lado del molde que estorba. */
  function slide(it: Placed, step: number): void {
    if (stage !== "molds" || it.at === null) return;
    const others = molds(it);
    const at = nearest(cloth!, others, it.order, it.at + step);
    const jumped = at !== null && Math.sign(at - it.at) === Math.sign(step) ? at : beyond(it, others, Math.sign(step));
    if (jumped === null) return;
    put(it, jumped);
    draw();
  }
  function beyond(it: Placed, others: Mold[], way: number): number | null {
    for (let at = it.at! + way; at >= 0 && at <= cloth!.rows.length; at += way) if (nearest(cloth!, others, it.order, at) === at) return at;
    return null;
  }
  function drop(it: Placed): void {
    placed = placed.filter((p) => p !== it);
    it.element.remove();
    draw();
  }
  function place(order: OrderId, want: number): void {
    if (stage !== "molds" || placed.some((p) => p.order === order)) return;
    const at = nearest(cloth!, molds(), order, want);
    if (at === null) return scene.say(cloth!.rows.length - cloth!.trim < orderOf(order).width ? "Esta tela es más corta que ese pedido." : "No queda un hueco de ese ancho. Mueve otro molde.");
    const it = add(order);
    put(it, at);
    draw();
    it.element.focus({ preventScroll: true });
  }

  function grab(e: PointerEvent, order: OrderId, it?: Placed): void {
    if (stage !== "molds" || e.button || (!it && placed.some((p) => p.order === order))) return;
    e.preventDefault();
    const [x, y] = scene.point(e);
    const fresh = !it;
    it ??= add(order);
    drag = { it, dx: fresh ? widthOf(order) / 2 : x - (LOOM.x + it.at! * LOOM.cell), dy: fresh ? clothHeight(cloth!.warps) / 2 : y - LOOM.y, from: [x, y], moved: !fresh };
    it.element.classList.add("held");
    // Sin mover el ratón, un pedido recién pulsado aún no ha salido de su tarjeta.
    it.element.hidden = fresh;
    scene.loupe.hide();
  }
  function move(e: PointerEvent): void {
    if (!drag) return;
    const { it, dx, dy, from } = drag;
    const [x, y] = scene.point(e);
    if (!drag.moved && Math.hypot(x - from[0], y - from[1]) < 6) return;
    drag.moved = true;
    it.element.hidden = false;
    const over = y > LOOM.y - 34;
    const at = over ? nearest(cloth!, molds(it), it.order, (x - dx - LOOM.x) / LOOM.cell) : null;
    if (at !== null) put(it, at);
    else {
      it.at = null;
      it.element.classList.add("off");
      it.element.classList.remove("ok");
      Object.assign(it.element.style, { left: `${x - dx}px`, top: `${y - dy}px` });
      setText(it.element.querySelector("em")!, "");
      setText(it.element.querySelector("b")!, over ? "No cabe: mueve otro molde" : "Llévalo a la tela");
    }
    draw();
  }
  function release(): void {
    if (!drag) return;
    const { it, moved } = drag;
    drag = null;
    it.element.classList.remove("held");
    if (it.at !== null) it.element.focus({ preventScroll: true });
    else {
      drop(it);
      // Un clic sin arrastrar también vale: cae en el primer hueco.
      if (!moved) place(it.order, 0);
    }
  }
  addEventListener("pointermove", move);
  for (const type of ["pointerup", "pointercancel", "blur"]) addEventListener(type, release);

  // --- Lo de arriba ---
  function draw(): void {
    if (stage !== "molds") return;
    for (const id of cloth!.orders) {
      const card = cardOf(id)!;
      const order = orderOf(id);
      const there = placed.some((p) => p.order === id && p.at !== null);
      const spot = best(cloth!, id);
      card.classList.toggle("away", placed.some((p) => p.order === id));
      if (there) stamp(card, "Puesto en la tela", true);
      else if (!spot) stamp(card, "No cabe en esta tela", false);
      else if (meets(order, spot)) stamp(card, carries(order, spot) === false ? "Sale, sin el detalle" : "Sale de esta tela", true);
      else stamp(card, order.says(spot), false);
    }
    const { total, scraps, pieces } = settle(cloth!, molds());
    if (!$("cut")) {
      $("acts").replaceChildren(
        make(`<button type="button" id="cut" class="act paper" data-hit>${shears(56)}<b></b><span></span></button>`),
        make(`<button type="button" id="later" class="act small paper" data-hit>Dejarla para luego</button>`),
        make(`<button type="button" id="other" class="act small paper" data-hit></button>`),
      );
      $("cut").addEventListener("click", () => void cut());
      $("later").addEventListener("click", close);
      $("other").addEventListener("click", () => open(following()));
    }
    // El montón puede crecer con la mesa puesta.
    const rest = game.pile.length - 1;
    $("other").hidden = rest < 1;
    setText($("other"), `Ver otra: ${rest === 1 ? "queda 1" : `quedan ${rest}`}`);
    setText($("cut").querySelector("b")!, `${pieces.length ? "Cortar" : "Vender"}: ${total}`);
    setText($("cut").querySelector("span")!, pieces.length ? `${total - scraps} en prendas y ${scraps} en retales` : "Entera y por metros, sin prendas");
  }
  const following = (): Cloth => game.pile[(game.pile.indexOf(cloth!) + 1) % game.pile.length]!;

  /** Las prendas suben a la vara, cada una con lo que pagaron. */
  function hang(source: Cloth, { order, at }: Mold, pay: number, x: number, k: number): void {
    const element = make(`<div class="made"><div class="label paper">${pay}</div></div>`);
    element.prepend(sew(canvas, source, order, at));
    const label = element.querySelector<HTMLElement>(".label")!;
    label.style.transform = `translateX(-50%) scale(${1 / k})`;
    const y = 22;
    Object.assign(element.style, { left: `${x}px`, top: `${y}px`, transform: `scale(${k})` });
    $("hang").append(element);
    if (calm.matches) return;
    const [dx, dy] = [LOOM.x + at * LOOM.cell - x, LOOM.y - y];
    element.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: `translate(${dx}px, ${dy - 22}px)`, offset: 0.25 }, { transform: `scale(${k})` }], { duration: 750, easing: "cubic-bezier(.4, 0, .2, 1)" });
  }

  async function cut(): Promise<void> {
    if (stage !== "molds" || drag) return;
    const source = cloth!;
    const total = game.sell(source, molds(), Math.floor(Date.now() / 60_000));
    if (total === null) return close();
    stage = "cutting";
    kept.delete(source.id);
    act.sold();
    const { pieces, scraps } = source.sold!;
    $("acts").replaceChildren();
    $("orders").replaceChildren();
    const height = clothHeight(source.warps);
    const k = Math.min(104 / height, 830 / Math.max(1, pieces.reduce((sum, p) => sum + widthOf(p.order) + 14, 0)));
    const tool = make(`<div id="tool">${shears(74)}</div>`);
    if (pieces.length) $("hang").append(tool);
    let x = 80;
    for (const piece of pieces) {
      const width = widthOf(piece.order);
      const left = LOOM.x + piece.at * LOOM.cell;
      for (const edge of [left, left + width]) {
        tool.animate([{ transform: `translate(${edge - 30}px, 0) rotate(180deg)` }, { transform: `translate(${edge - 30}px, ${height / 2}px) rotate(180deg)` }], { duration: calm.matches ? 1 : 240, fill: "forwards" });
        await wait(250);
      }
      placed.find((p) => p.order === piece.order)?.element.remove();
      hang(source, piece, piece.pay, x, k);
      ctx.clearRect(piece.at * LOOM.cell * DENSE, 0, width * DENSE, canvas.height);
      x += (width + 14) * k;
      await wait(170);
    }
    tool.remove();
    if (!calm.matches) await canvas.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(70px)", opacity: 0 }], { duration: 550, easing: "ease-in" }).finished;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    stage = "done";
    const names = pieces.length === 1 ? "la prenda" : `las ${pieces.length} prendas`;
    scene.say(pieces.length ? `Cobras ${reales(total)}: ${total - scraps} por ${names} y ${scraps} en retales.` : `Vendes la tela entera por ${reales(total)}.`, Infinity);
    const more = game.pile.length;
    const next = make(`<button type="button" class="act plain paper" data-hit><b>${more ? "Cortar la siguiente" : "Volver al telar"}</b><span>${more ? more === 1 ? "Queda 1 doblada." : `Quedan ${more} dobladas.` : "Tu tela de hoy sigue tejiéndose."}</span></button>`);
    next.addEventListener("click", () => (more && game.pile[0] ? open(game.pile[0]) : close()));
    $("acts").replaceChildren(next, ...(more ? [make(`<button type="button" id="later" class="act small paper" data-hit>Volver al telar</button>`)] : []));
    $("later")?.addEventListener("click", close);
    if (document.hasFocus()) next.focus({ preventScroll: true });
    act.changed();
  }

  feel.addEventListener("pointermove", (e) => {
    if (cloth && stage === "molds" && !drag && scene.awake) scene.loupe.show(cloth, ...scene.point(e));
  });
  feel.addEventListener("pointerleave", scene.loupe.hide);
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || stage === "closed" || document.querySelector("dialog[open]")) return;
    if (drag) release();
    else close();
  });

  return {
    open,
    close,
    /** Pone al día los botones, si ha llegado otra tela. */
    refresh: draw,
    /** Abre la más vieja, o deja la que ya está en la mesa. */
    openOldest(): void {
      if (stage === "done") close();
      if (stage === "closed" && game.pile[0]) open(game.pile[0]);
    },
    get active() {
      return stage !== "closed";
    },
    /** Con un molde en la mano o las tijeras en marcha. */
    get busy() {
      return drag !== null || stage === "cutting";
    },
    get finished() {
      return stage === "done";
    },
  };
}
