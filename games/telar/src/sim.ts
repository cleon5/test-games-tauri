import { BATH, BREAK, LOOMS, PILE, RECENT, ROWS, SAMPLE, SHORT } from "./balance.ts";
import { boardFor } from "./board.ts";
import { packRows, toneScale, unpackRows, type Cloth, type Piece } from "./cloth.ts";
import { settle, type Mold } from "./cut.ts";
import { feed, startDay, type Day, type DayEvent } from "./day.ts";
import { DYES, rareFor, RARES, type DyeId } from "./dyes.ts";
import { ORDERS, type OrderId } from "./orders.ts";
import { placesWith, UPGRADES, warpsWith, type ItemId, type UpgradeId } from "./shop.ts";
import { DRAFTS, type DraftId } from "./weave.ts";

export type GameEvent =
  | DayEvent
  /** Lleva su tela: en el mismo lote de minutos puede haber empezado la siguiente. */
  | { type: "gold"; cloth: Cloth; row: number }
  /** La primera muestra ya se puede cortar. */
  | { type: "sample" }
  /** No cabían más telas dobladas y se vendió una entera. */
  | { type: "auto"; cloth: Cloth; pay: number };

const FREE: readonly ItemId[] = ["perdiz", "espiga", "grana", "jade"];

export class Game {
  cash = 0;
  draft: DraftId = "perdiz";
  dye: DyeId = "grana";
  own = new Set<ItemId>(FREE);
  day: Day;
  /** Terminadas y sin vender, de la más vieja a la más nueva. */
  readonly pile: Cloth[] = [];
  readonly sold: Cloth[] = [];
  /** La que estás cortando: no se vende sola. */
  open: Cloth | null = null;
  sample: "wait" | "ready" | "done" = "wait";
  private opened = true;

  /** Lanza si los datos no se entienden. */
  constructor(data?: unknown) {
    if (data === undefined) {
      this.day = startDay(this.blank(1), toneScale([]), this.next);
      return;
    }
    const save = object(data);
    this.cash = whole(save.cash);
    this.draft = one(DRAFT_IDS, save.draft);
    this.dye = one(DYE_IDS, save.dye);
    this.own = new Set([...FREE, ...list(save.own).map((id) => one([...DRAFT_IDS, ...DYE_IDS, ...UPGRADES.map((u) => u.id)], id))]);
    for (const { id, after } of UPGRADES) check(!after || !this.own.has(id) || this.own.has(after), `falta ${after ?? ""} para ${id}`);
    this.sample = one(["wait", "ready", "done"] as const, save.sample);
    const cloths = list(save.cloths).map(readCloth);
    for (const c of cloths) check(c.rows.length >= SHORT, "una tela terminada demasiado corta");
    cloths.forEach((c, i) => check(i === 0 || c.id > cloths[i - 1]!.id, "telas desordenadas o repetidas"));
    for (const cloth of cloths) (cloth.sold ? this.sold : this.pile).push(cloth);

    const loom = object(save.loom);
    const resting = loom.cloth === null;
    // Llena, la tela ya está en el montón o vendida: el telar solo espera a mañana.
    const cloth = resting ? cloths.at(-1) : readCloth(loom.cloth);
    check(cloth !== undefined, "telar sin tela");
    check(resting || cloth.id > (cloths.at(-1)?.id ?? 0), "la tela del telar ya existe");
    this.day = {
      ...startDay(cloth, toneScale(cloths.filter((c) => c.id < cloth.id)), this.next),
      resting,
      run: whole(loom.run),
      off: whole(loom.off),
      away: whole(loom.away),
      last: loom.last === null ? null : whole(loom.last),
      held: list(loom.held).map((pair) => {
        const [minute, secs] = list(pair);
        return [whole(minute), whole(secs, 60)];
      }),
    };
  }

  private blank(id: number, finished: Cloth[] = []): Cloth {
    const board = boardFor(id, placesWith(this.own), this.own, finished.slice(-RECENT));
    return { id, rows: [], spans: [], threads: [[0, this.draft, this.dye]], ...board, warps: warpsWith(this.own), dyed: null, trim: 0, sold: null };
  }

  private readonly next = (): Cloth => {
    const { cloth } = this.day;
    // Quien la pide la guarda después: para el tablón y los tonos, ya cuenta como terminada.
    const finished = this.finished();
    if (!finished.includes(cloth)) finished.push(cloth);
    this.day.scale = toneScale(finished);
    return this.blank(cloth.id + 1, finished);
  };

  /** Todas las telas terminadas, de la más vieja a la más nueva. */
  finished(): Cloth[] {
    return [...this.sold, ...this.pile].sort((a, b) => a.id - b.id);
  }

  /** Minutos medidos: cuál, desde 1970, y sus segundos de uso. */
  minutes(measured: [minute: number, secs: number][]): GameEvent[] {
    return measured.flatMap(([minute, secs]) => {
      const events = feed(this.day, minute, secs, this.opened).flatMap((event): GameEvent[] => {
        if (event.type === "woven") return [event, ...this.woven(event.from, event.to)];
        return event.closed ? [event, ...this.fold(event.closed)] : [event];
      });
      this.opened = false;
      return events;
    });
  }

  private woven(from: number, to: number): GameEvent[] {
    const { cloth } = this.day;
    const events: GameEvent[] = [];
    for (let row = from; row < to; row++) if (cloth.rows[row]!.kind === "o") events.push({ type: "gold", cloth, row });
    if (this.sample === "wait" && cloth.rows.length >= SAMPLE.rows) {
      this.sample = "ready";
      events.push({ type: "sample" });
    }
    return events;
  }

  private fold(cloth: Cloth): GameEvent[] {
    // Sin cortar, la muestra se queda en su tela.
    this.sample = "done";
    this.pile.push(cloth);
    if (this.pile.length <= PILE) return [];
    const oldest = this.pile.find((c) => c !== this.open)!;
    return [{ type: "auto", cloth: oldest, pay: this.sell(oldest, [], this.day.last!)! }];
  }

  /** Elige un dibujo o unos hilos, y los compra si hace falta. Entran en la fila siguiente. */
  choose(id: DraftId | DyeId): "chosen" | "bought" | "poor" {
    const bought = !this.own.has(id);
    if (bought) {
      const { price } = [...DRAFTS, ...DYES].find((item) => item.id === id)!;
      if (this.cash < price) return "poor";
      this.cash -= price;
      this.own.add(id);
    }
    if (isDraft(id)) this.draft = id;
    else this.dye = id;
    const { cloth, resting } = this.day;
    if (!resting) {
      const last = cloth.threads.at(-1)!;
      const row = cloth.rows.length;
      if (last[1] !== this.draft || last[2] !== this.dye) {
        if (last[0] === row) cloth.threads.pop();
        cloth.threads.push([row, this.draft, this.dye]);
      }
    }
    return bought ? "bought" : "chosen";
  }

  /** Compra una mejora del telar o del tablón. Entra con la tela siguiente. */
  improve(id: UpgradeId): "bought" | "poor" | "locked" | "owned" {
    if (this.own.has(id)) return "owned";
    const { price, after } = UPGRADES.find((u) => u.id === id)!;
    if (after && !this.own.has(after)) return "locked";
    if (this.cash < price) return "poor";
    this.cash -= price;
    this.own.add(id);
    return "bought";
  }

  /** Lo que cuesta el frasco de hoy: una parte de lo que dio la última tela que vendiste. */
  get flaskPrice(): number {
    const last = this.sold.reduce<Cloth | null>((a, b) => (!a || b.sold!.minute > a.sold!.minute || (b.sold!.minute === a.sold!.minute && b.id > a.id) ? b : a), null)?.sold;
    return Math.max(BATH.least, Math.round((last ? last.pieces.reduce((sum, p) => sum + p.pay, last.scraps) : 0) * BATH.part));
  }
  /**
   * Falta un minuto de uso para saber qué viene: queda pausa por tejer, o la ausencia fue tan larga que
   * puede tocar tela nueva. Recién abierto el juego tampoco se sabe cuánto faltaste.
   */
  get waiting(): boolean {
    const { away, last } = this.day;
    return away >= BREAK || (this.opened && last !== null);
  }
  /** Tiñe la hora que viene. Uno por tela. */
  pour(): "poured" | "poor" | "used" | "resting" | "wait" {
    const { cloth, resting } = this.day;
    if (resting) return "resting";
    if (cloth.dyed) return "used";
    if (this.waiting) return "wait";
    const price = this.flaskPrice;
    if (this.cash < price) return "poor";
    this.cash -= price;
    cloth.dyed = { row: cloth.rows.length, rare: rareFor(cloth.id) };
    return "poured";
  }

  /** La primera muestra: lo que paga, o 0 si no la hay. */
  cutSample(): number {
    if (this.sample !== "ready") return 0;
    this.sample = "done";
    this.day.cloth.trim = SAMPLE.rows;
    this.cash += SAMPLE.pay;
    return SAMPLE.pay;
  }

  /** Corta y cobra. `null` si esa tela ya no está en el montón; lanza si un molde no cabe. */
  sell(cloth: Cloth, molds: Mold[], minute: number): number | null {
    const index = this.pile.indexOf(cloth);
    if (index < 0) return null;
    const { pieces, scraps, total } = settle(cloth, molds);
    this.pile.splice(index, 1);
    cloth.sold = { minute, pieces, scraps };
    this.sold.push(cloth);
    this.cash += total;
    if (this.open === cloth) this.open = null;
    return total;
  }

  toSave(): unknown {
    const { cloth, resting, run, off, away, held, last } = this.day;
    return {
      cash: this.cash,
      draft: this.draft,
      dye: this.dye,
      own: [...this.own],
      sample: this.sample,
      loom: { cloth: resting ? null : writeCloth(cloth), run, off, away, held, last },
      cloths: this.finished().map(writeCloth),
    };
  }
}

const DRAFT_IDS = DRAFTS.map((d) => d.id);
const DYE_IDS = DYES.map((d) => d.id);
const ORDER_IDS = ORDERS.map((o) => o.id);
const WARPS = LOOMS.map((l) => l.warps);
const isDraft = (id: DraftId | DyeId): id is DraftId => (DRAFT_IDS as string[]).includes(id);

const writeCloth = (cloth: Cloth): unknown => ({ ...cloth, rows: packRows(cloth.rows) });

function check(ok: boolean, what: string): asserts ok {
  if (!ok) throw new Error(`La partida no se entiende: ${what}`);
}
function object(value: unknown): Record<string, unknown> {
  check(typeof value === "object" && value !== null && !Array.isArray(value), "falta un dato");
  return value as Record<string, unknown>;
}
function list(value: unknown): unknown[] {
  check(Array.isArray(value), "falta una lista");
  return value;
}
function whole(value: unknown, most = Number.MAX_SAFE_INTEGER): number {
  check(Number.isInteger(value) && (value as number) >= 0 && (value as number) <= most, `número imposible (${String(value)})`);
  return value as number;
}
function one<T extends string>(options: readonly T[], value: unknown): T {
  check((options as readonly unknown[]).includes(value), `no existe «${String(value)}»`);
  return value as T;
}
/** Cambios a lo largo de la tela: el primero en la fila 0, y los demás cada vez más adelante. */
function steps<T extends [row: number, ...rest: unknown[]]>(value: unknown, rows: number, read: (item: unknown[]) => T): T[] {
  const all = list(value).map((item) => read(list(item)));
  all.forEach(([row], i) => check(i === 0 ? row === 0 : row > all[i - 1]![0] && row <= rows, "tramos desordenados"));
  return all;
}

function readCloth(value: unknown): Cloth {
  const data = object(value);
  check(typeof data.rows === "string", "una tela sin filas");
  const rows = unpackRows(data.rows);
  check(rows.length <= ROWS, "una tela demasiado larga");
  const orders = list(data.orders).map((id) => one(ORDER_IDS, id));
  const warps = WARPS.find((w) => w === data.warps);
  check(warps !== undefined, "un telar de un ancho que no existe");
  const dyed = data.dyed === null ? null : object(data.dyed);
  const cloth: Cloth = {
    id: whole(data.id),
    rows,
    spans: steps(data.spans, rows.length, ([row, minute]) => [whole(row), whole(minute)]),
    threads: steps(data.threads, rows.length, ([row, draft, dye]) => [whole(row), one(DRAFT_IDS, draft), one(DYE_IDS, dye)]),
    orders,
    details: Object.fromEntries(Object.entries(object(data.details)).map(([order, detail]) => [one(orders, order), one([...DRAFT_IDS, ...DYE_IDS], detail)])),
    warps,
    dyed: dyed && { row: whole(dyed.row, rows.length), rare: one(RARES.map((r) => r.id), dyed.rare) },
    trim: whole(data.trim, rows.length),
    sold: null,
  };
  check(cloth.threads.length > 0 && (cloth.spans.length > 0 || !rows.length), "una tela sin horas o sin hilos");
  if (data.sold !== null) {
    const sold = object(data.sold);
    const pieces = list(sold.pieces).map((item): Piece => {
      const piece = object(item);
      return { order: one<OrderId>(ORDER_IDS, piece.order), at: whole(piece.at), pay: whole(piece.pay) };
    });
    settle(cloth, pieces);
    cloth.sold = { minute: whole(sold.minute), pieces, scraps: whole(sold.scraps) };
  }
  return cloth;
}
