import { $, setText } from "@testgames/core";
import { BREAK, HOLD, ROWS, SAMPLE, type Warps } from "./balance.ts";
import { beams, carriage, flask, folded, rod, ruler, shears, spool } from "./art.ts";
import { count, minuteAt, prefix, type Cloth } from "./cloth.ts";
import { best } from "./cut.ts";
import { css, DYES, dyeOf, mixRgb, rareFor, rareOf, rowColor, threadColor, warpColor, type DyeId } from "./dyes.ts";
import { clothHeight, DENSE, LOOM, place, SCENE } from "./layout.ts";
import { createLoupe, hourText, type Loupe } from "./loupe.ts";
import { carries, meets, orderOf, type Order, type OrderId } from "./orders.ts";
import { paintCloth } from "./paint.ts";
import { icon, SHAPES } from "./pieces.ts";
import type { Game, GameEvent } from "./sim.ts";
import { DRAFTS, figure, MOTIF, type DraftId } from "./weave.ts";
import { detailText, flaskText, goldText, lasting, missingText, reales } from "./words.ts";

export interface Actions {
  openShop(): void;
  pour(): void;
  cutSample(): void;
  openPile(): void;
  openDiary(): void;
}

export const make = (html: string): HTMLElement => {
  const holder = document.createElement("template");
  holder.innerHTML = html.trim();
  return holder.content.firstElementChild as HTMLElement;
};
/** Pedidos que caben en la vara. */
const PLACES = 5;
const slot = (index: number): number => 78 + index * 168;

const detailName = (id: DraftId | DyeId): string => [...DRAFTS, ...DYES].find((item) => item.id === id)!.name;
/** Los dos colores de una paleta: el nombre solo no basta para reconocerla. */
function swatch(id: DraftId | DyeId): string {
  const dye = DYES.find((d) => d.id === id);
  return dye ? `<svg width="20" height="12" aria-hidden="true"><path d="M.5 .5H10V11.5H.5Z" fill="${dye.c[2]}"/><path d="M10 .5H19.5V11.5H10Z" fill="${dye.f[2]}"/><path d="M.5 .5H19.5V11.5H.5Z" fill="none" stroke="#1f2d4d"/></svg>` : "";
}
/** La tarjeta de un pedido, colgada de la vara. */
export function orderCard(order: Order, index: number, detail?: DraftId | DyeId): HTMLElement {
  const card = make(`<button type="button" class="order paper" data-hit data-order="${order.id}"><div class="peg"></div>${icon(order.id, order.width > 80 ? 22 : 28)}<b>${order.name}</b><span>${order.asks}</span><span><small>${order.width} min, para ${order.who}</small></span>${detail ? `<span class="detail">${swatch(detail)}${detailText(detail)}</span>` : ""}<i class="no"></i></button>`);
  card.style.left = `${slot(index)}px`;
  if (detail) card.title = `Paga la mitad más si al menos el 80 % lleva ${detailName(detail)}.`;
  return card;
}
export function stamp(card: HTMLElement, text: string, good: boolean): void {
  const line = card.querySelector("i")!;
  setText(line, text);
  line.classList.toggle("no", !good);
}

/** El color que más pesa en una tela, para reconocerla doblada. */
export function mainColor(cloth: Cloth): string {
  const all = count(prefix(cloth), 0, cloth.rows.length);
  const kind = all.a > all.f && all.a > all.c ? "a" : all.f > all.c ? "f" : "c";
  return css(threadColor(cloth.threads.at(-1)![2], kind, 9, cloth.id, 0));
}

export function createScene(game: Game, act: Actions) {
  const [app, scene, canvas] = [$("app"), $("scene"), $<HTMLCanvasElement>("cloth")];
  const ctx = canvas.getContext("2d")!;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const loupe: Loupe = createLoupe($("loupe"));
  canvas.width = ROWS * LOOM.cell * DENSE;
  $("rod").innerHTML = rod;
  $("snip").innerHTML = shears(60);
  $("sample").innerHTML = `<svg width="36" height="144"><path d="${SHAPES.muestra.outline}" fill="none" stroke="#fff" stroke-width="3.5"/><path d="${SHAPES.muestra.outline}" fill="none" stroke="#1f2d4d" stroke-width="1.5" stroke-dasharray="6 4"/></svg><span class="label paper">Cortar la muestra${shears(23)}</span>`;

  let awake = false;
  /** Con la mesa de corte puesta, la regla y los pedidos son los de otra tela. */
  let table: Cloth | null = null;
  /** Filas ya pintadas de la tela del telar. Una pausa entera se teje a la vista, no de golpe. */
  let shown: Cloth | null = null;
  let painted = 0;
  /** Hilos de la tela que se ve: dan el alto de la escena. */
  let warps: Warps | 0 = 0;
  let frame = 0;
  let sayUntil = 0;

  const onLoom = (): Cloth | null => (game.day.resting ? null : game.day.cloth);

  /** Ajusta los rodillos, el peine y el alto de la escena a la tela que se ve. */
  function fit(): void {
    const now = (table ?? game.day.cloth).warps;
    if (now === warps) return;
    warps = now;
    const height = clothHeight(now);
    $("beams").innerHTML = beams(height);
    $("carriage").innerHTML = carriage(height);
    scene.style.setProperty("--h", `${height}px`);
    settle();
    carry();
  }

  function paintUpTo(row: number): void {
    if (!shown || row <= painted) return;
    // La fila anterior se repinta: sus hilos se hunden según la que viene detrás.
    const from = Math.max(0, painted - 1);
    const size = LOOM.cell * DENSE;
    paintCloth(ctx, shown, size, { rows: [from, row], x: from * size });
    for (let j = Math.max(painted, shown.trim); j < row; j++) if (shown.rows[j]!.kind === "o") glint(j);
    painted = row;
    carry();
  }
  function catchUp(): void {
    cancelAnimationFrame(frame);
    const goal = shown?.rows.length ?? 0;
    if (goal - painted <= 1 || calm.matches || document.hidden || window.cornerHidden) return paintUpTo(goal);
    const pace = Math.max(1, Math.ceil((goal - painted) / 45));
    const step = () => {
      paintUpTo(Math.min(goal, painted + pace));
      if (painted < goal) frame = requestAnimationFrame(step);
    };
    step();
  }
  /** Lleva el peine, la lanzadera y la urdimbre al final de lo tejido. */
  function carry(): void {
    const x = LOOM.x + painted * LOOM.cell;
    $("carriage").style.transform = `translateX(${x}px)`;
    Object.assign($("warp").style, { left: `${x}px`, width: `${Math.max(0, 1582 - x)}px` });
    $("feel").style.width = `${painted * LOOM.cell}px`;
    const left = 16 + (1 - painted / ROWS) * 30;
    const full = $("full");
    full.setAttribute("width", String(left));
    full.setAttribute("x", String(1574 + (46 - left) / 2));
    if (!painted || !shown) return;
    $("bobbin").setAttribute("fill", css(rowColor(shown, painted - 1)));
    scene.querySelectorAll<HTMLElement>(".shaft").forEach((shaft, k) => (shaft.style.transform = `translateX(${(painted + k) % 2 ? -3 : 2}px)`));
    const reed = $("reed");
    if (!awake || calm.matches) return;
    reed.classList.remove("beat");
    reed.getBoundingClientRect();
    reed.classList.add("beat");
  }

  /** Pone en el telar la tela que toca y la pinta desde cero. */
  function load(): void {
    cancelAnimationFrame(frame);
    shown = onLoom();
    painted = 0;
    fit();
    // Cambiar el alto del lienzo también lo borra.
    canvas.height = clothHeight(game.day.cloth.warps) * DENSE;
    canvas.style.height = `${clothHeight(game.day.cloth.warps)}px`;
    $("glints").replaceChildren();
    paintUpTo(shown?.rows.length ?? 0);
    carry();
  }
  function glint(row: number): void {
    const spark = make(`<div class="glint"></div>`);
    spark.style.left = `${LOOM.x + row * LOOM.cell}px`;
    $("glints").append(spark);
  }

  function drawRuler(): void {
    const cloth = table ?? onLoom();
    const hours = cloth ? Array.from({ length: Math.ceil(cloth.rows.length / MOTIF) }, (_, m) => ({ row: m * MOTIF, text: hourText(minuteAt(cloth, m * MOTIF)) })) : [];
    const html = ruler(hours);
    if ($("rail").dataset.now !== html) {
      $("rail").innerHTML = html;
      $("rail").dataset.now = html;
    }
  }

  // --- Pedidos de hoy ---
  let hung = "";
  let stamped = "";
  function drawOrders(): void {
    if (table) return;
    const cloth = onLoom();
    const key = cloth ? `${cloth.id}` : "resting";
    const box = $("orders");
    if (key !== hung) {
      hung = key;
      stamped = "";
      box.replaceChildren(...(cloth?.orders ?? []).map((id, i) => {
        const card = orderCard(orderOf(id), i, cloth!.details[id]);
        const point = () => showBest(id);
        card.addEventListener("pointerenter", point);
        card.addEventListener("focus", point);
        for (const type of ["pointerleave", "blur"]) card.addEventListener(type, () => ($("best").hidden = true));
        return card;
      }));
      // Las pinzas libres anuncian que caben más pedidos.
      for (let i = cloth?.orders.length ?? 0; i < PLACES; i++) {
        const peg = make(`<div class="peg"></div>`);
        peg.style.left = `${slot(i) + 81}px`;
        box.append(peg);
      }
      $("best").hidden = true;
    }
    // Los tramos solo cambian con la tela.
    const state = cloth ? [cloth.id, cloth.rows.length, cloth.trim, ...cloth.threads.at(-1)!].join() : "";
    if (!cloth || state === stamped) return;
    stamped = state;
    for (const id of cloth.orders) {
      const order = orderOf(id);
      const spot = best(cloth, id);
      const card = box.querySelector<HTMLElement>(`[data-order="${id}"]`)!;
      if (!spot) stamp(card, missingText(order.width - (cloth.rows.length - cloth.trim)), false);
      else if (meets(order, spot)) stamp(card, carries(order, spot) === false ? "Ya sale, sin el detalle" : "Ya sale de esta tela", true);
      else stamp(card, order.says(spot), false);
    }
  }
  function showBest(id: OrderId): void {
    const cloth = onLoom();
    const spot = cloth && !table && best(cloth, id);
    $("best").hidden = !spot;
    if (spot) Object.assign($("best").style, { left: `${LOOM.x + spot.at * LOOM.cell - 2}px`, width: `${orderOf(id).width * LOOM.cell + 4}px` });
  }

  // --- Dibujo, hilos y frasco ---
  let offered = "";
  function drawChoices(): void {
    const { draft, dye, day: { cloth, resting } } = game;
    const text = flaskText(game);
    const rare = rareFor(cloth.id + Number(resting));
    const key = [draft, dye, rare, ...Object.values(text)].join();
    if (key === offered) return;
    offered = key;
    const box = $("choices");
    const focused = document.activeElement instanceof HTMLElement && box.contains(document.activeElement) ? document.activeElement.id : "";
    const [now, thread] = [DRAFTS.find((d) => d.id === draft)!, dyeOf(dye)];
    box.replaceChildren(
      make(`<button type="button" id="draft" class="draft paper" data-hit aria-label="Dibujo: ${now.name}. Abrir el taller" title="${now.name}"><div class="peg"></div><canvas width="120" height="96"></canvas><span>${now.name}</span></button>`),
      make(`<button type="button" id="spool" class="spool" data-hit aria-label="Hilos: ${thread.name}. Abrir el taller" title="${thread.name}">${spool(thread)}</button>`),
      make(`<button type="button" id="shop" class="label paper" data-hit>Taller</button>`),
      make(`<button type="button" id="flask" class="paper${text.ready ? "" : " no"}" data-hit aria-disabled="${!text.ready}" title="${rareOf(rare).name}: tiñe la hora siguiente, que vale el doble. Uno por tela."><div class="peg"></div>${flask(rare, text.cost !== "Gastado" && text.cost !== "Echado")}<b>${text.name}</b><span>${text.cost}</span><small>${text.note}</small></button>`),
    );
    const g = box.querySelector("canvas")!.getContext("2d")!;
    g.fillStyle = "#1f2d4d";
    for (let row = 0; row < MOTIF; row++) for (let warp = 0; warp < 48; warp++) if (figure(draft, warp, row, 1, 48)) g.fillRect(row * 2, warp * 2, 2, 2);
    for (const id of ["draft", "spool", "shop"]) $(id).addEventListener("click", act.openShop);
    $("flask").addEventListener("click", act.pour);
    if (focused) $(focused)?.focus();
    const warp = warpColor(dye);
    scene.style.setProperty("--warp", css(mixRgb(warp, [255, 255, 255], 0.2)));
    scene.style.setProperty("--warpd", css(mixRgb(warp, [20, 20, 30], 0.55)));
  }

  // --- El montón ---
  let stacked: string | null = null;
  function drawPile(): void {
    const { pile } = game;
    const key = pile.map((c) => c.id).join();
    if (key === stacked) return;
    stacked = key;
    $("pile").innerHTML = `<span class="stack">${folded(pile.length ? pile.map(mainColor) : ["#f1f7f2"], 62)}</span>${pile.length ? `<span class="tool">${shears(46)}</span>` : ""}<span class="label paper">${pile.length ? `${pile.length} por cortar` : "Sin telas"}</span>`;
    $("pile").setAttribute("aria-label", pile.length ? `Cortar la tela que espera. Hay ${pile.length}` : "Aún no hay telas que cortar");
    $("snip").hidden = !pile.length;
  }

  // --- La nota ---
  function status(): string {
    const { day } = game;
    if (day.resting) return "Tela terminada. El telar descansa hasta mañana.";
    const last = day.cloth.rows.at(-1);
    if (!last) return "Elige dibujo e hilos en el taller. La primera fila sale al acabar este minuto.";
    if (day.away >= HOLD) return "Ausencia larga. La tela sigue en cuanto vuelvas.";
    if (day.away >= BREAK) return `Llevas ${day.away} min de pausa. Se tejerán al volver.`;
    if (day.away) return "Un respiro.";
    return last.kind === "a" || day.run >= 40 ? `Racha de ${lasting(day.run)}: hilo ámbar.` : `${lasting(Math.max(1, day.run))} de uso: hilo cálido.`;
  }
  function drawNote(): void {
    setText($("cash"), reales(game.cash));
    if (table) return;
    const rows = game.day.cloth.rows.length;
    setText($("length"), game.day.resting ? "8 h" : rows ? lasting(rows) : "Tela nueva");
    if (performance.now() >= sayUntil) setText($("say"), status());
  }

  function refresh(): void {
    drawOrders();
    drawChoices();
    drawPile();
    drawNote();
    drawRuler();
    $("sample").hidden = game.sample !== "ready" || onLoom()?.id !== 1;
  }
  function settle(): void {
    const { k, x, y } = place(awake, innerWidth, innerHeight, warps || 48);
    scene.style.transform = `translate(${x}px, ${y}px) scale(${k})`;
  }

  const point = (e: PointerEvent): [x: number, y: number] => {
    const { left, top, width } = scene.getBoundingClientRect();
    const k = width / SCENE.w;
    return [(e.clientX - left) / k, (e.clientY - top) / k];
  };
  $("feel").addEventListener("pointermove", (e) => {
    if (shown && awake) loupe.show(shown, ...point(e));
  });
  $("feel").addEventListener("pointerleave", loupe.hide);
  $("sample").addEventListener("click", act.cutSample);
  $("pile").addEventListener("click", act.openPile);
  $("snip").addEventListener("click", act.openPile);
  $("diary").addEventListener("click", act.openDiary);
  addEventListener("resize", settle);

  scene.classList.add("still");
  settle();
  load();
  refresh();
  requestAnimationFrame(() => scene.classList.remove("still"));

  return {
    loupe,
    point,
    /** Hilos de la tela que se ve. */
    get warps(): Warps {
      return warps || 48;
    },
    refresh,
    get awake() {
      return awake;
    },
    /** Si ha cambiado de tela, la pone; si hay filas nuevas, las teje. */
    weave(): void {
      if (shown !== onLoom()) load();
      else catchUp();
      refresh();
    },
    on(event: GameEvent): void {
      // En la mesa de corte la nota habla de la otra tela.
      if (table && event.type !== "auto") return;
      if (event.type === "gold") {
        this.say(goldText(event.cloth, event.row), 60);
      } else if (event.type === "sample") this.say("Primera muestra tejida. Pulsa las tijeras para cortarla.", 600);
      else if (event.type === "auto") this.say(`No cabían más telas dobladas: la más vieja se vendió entera por ${reales(event.pay)}.`, 600);
      else if (event.type === "full") this.say("Tela terminada. Ya puedes cortarla.", 60);
      else if (event.type === "night") event.closed ? this.say("Urdimbre nueva. La tela de ayer espera a que la cortes.", 120) : (sayUntil = 0);
    },
    say(text: string, seconds = 8): void {
      sayUntil = performance.now() + seconds * 1000;
      setText($("say"), text);
    },
    rouse(on: boolean): void {
      if (on === awake) return;
      awake = on;
      app.classList.toggle("awake", on);
      if (on) refresh();
      else {
        loupe.hide();
        $("best").hidden = true;
      }
      settle();
    },
    /** La lanzadera cruza, si hay algo que tejer. */
    cross(): void {
      if (!game.day.resting && game.day.away < BREAK) $("shuttle").classList.toggle("far");
    },
    /** Se llevó la muestra: su sitio queda vacío. */
    snipped(): void {
      const width = SAMPLE.rows * LOOM.cell;
      ctx.clearRect(0, 0, width * DENSE, canvas.height);
      load();
      refresh();
    },
    /** Pone o quita la mesa de corte. */
    lay(cloth: Cloth | null): void {
      table = cloth;
      hung = "";
      app.classList.toggle("cutting", !!cloth);
      fit();
      $("loom").style.visibility = $("carriage").style.visibility = cloth ? "hidden" : "";
      $("table").hidden = !cloth;
      $("choices").hidden = !!cloth;
      $("acts").hidden = !cloth;
      sayUntil = 0;
      loupe.hide();
      refresh();
    },
  };
}
export type Scene = ReturnType<typeof createScene>;
