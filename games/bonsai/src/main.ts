import { $, autosave, awaySeconds, formatNumber, isHidden, openSave, setText, shell, startLoop, startPainter } from "@testgames/core";
import { createBench, minutesText, times, yearsText } from "./bench.ts";
import { afterTouch, BLOOM, isFullMoon, MOON_BONUS, NEST, PATIENCE, SPECIES, WATER_HOURS } from "./balance.ts";
import { nameOf } from "./names.ts";
import { Garden, type Tree } from "./sim.ts";
import { createStrip, type Spot } from "./strip.ts";

const SAVE_VERSION = 1;
const FPS = { rest: 10, bench: 20, lively: 30 };
const HITS_EVERY_MS = 100;
/** Lo que hay que mover la mano para que sea arrastrar y no un clic. */
const SLACK = 5;
/** El ratón pasa por ahí todo el día: solo cuenta si se queda. */
const PEEK_MS = 280;
/** Abierto y olvidado se cierra solo, que con él abierto la paciencia no sube. */
const FORGOTTEN_MS = 90_000;
const AWAY_NOTICE_S = 60;

const calm = matchMedia("(prefers-reduced-motion: reduce)");

const note = {
  show(text: string): void {
    setText($("note-text"), text);
    $("note").hidden = false;
  },
  hide: () => ($("note").hidden = true),
};
$("note-close").addEventListener("click", note.hide);

async function start(): Promise<void> {
  let saveFailed = false;
  const saveAlert = (text: string) => {
    saveFailed = true;
    note.show(text);
  };
  const { game: garden, save: write } = await openSave({
    version: SAVE_VERSION,
    create: (data) => new Garden(Math.random, data),
    dump: (g) => g.toSave(Date.now()),
    notice: saveAlert,
  });
  const save = async () => {
    await write();
    if (saveFailed) note.hide();
    saveFailed = false;
  };
  const saveSoon = () => void save().catch((error) => {
    console.error(error);
    saveAlert("No se pudo guardar. Se intentará de nuevo en 30 segundos.");
  });

  const strip = createStrip($<HTMLCanvasElement>("strip"), garden, () => calm.matches);
  const bench = createBench(garden, { onChange: saveSoon, onLeave: leave, calm: () => calm.matches });
  let ducked = false;
  let used = performance.now();

  // --- Tocar y dejar en paz ---
  function touch(tree?: Tree): void {
    used = performance.now();
    if (bench.isOpen()) return;
    const before = garden.patience;
    const got = garden.touch();
    ducked = false;
    if (!saveFailed) note.hide();
    hidePeek();
    bench.open(tree);
    bench.say(`+${formatNumber(got)} de savia · paciencia ${times(before)} → ${times(garden.patience)}`);
    shell.setFocusable(true).catch(console.error);
    saveSoon();
  }
  function leave(): void {
    if (!bench.isOpen()) return;
    garden.leave();
    bench.close();
    shell.setFocusable(false).catch(console.error);
    saveSoon();
  }
  for (const type of ["pointermove", "pointerdown", "keydown", "wheel"] as const) addEventListener(type, () => (used = performance.now()), { passive: true });

  // --- Mirar, que es gratis ---
  const mouse = { x: -1, y: -1 };
  let peeked: { spot: string; since: number } | null = null;
  const hidePeek = () => ($("peek").hidden = true);
  /** Un papel centrado en `x`, sin salirse de la pantalla. */
  const center = (slip: HTMLElement, x: number) => (slip.style.left = `${Math.max(8, Math.min(innerWidth - slip.offsetWidth - 8, x - slip.offsetWidth / 2))}px`);

  function peekText({ kind, tree }: Spot): [title: string, text: string, hint: string] {
    const now = Date.now();
    const cost = `Toca la maceta para cobrar ${formatNumber(garden.bowl)} de savia. La paciencia bajará a ${times(afterTouch(garden.patience))}`;
    if (kind === "lantern") {
      const text = garden.patience >= PATIENCE.max ? "Al máximo. Es buen momento para cobrar" : "Sube sola mientras no toques el jardín";
      return [`Paciencia ${times(garden.patience)}`, text, ducked ? "Tócame para volver a sacar el jardín" : "Tócame para esconder el jardín: es gratis"];
    }
    if (kind === "basin") return [`${formatNumber(garden.bowl)} de savia`, `+${formatNumber(garden.rate(now) * 60)} por minuto con la paciencia a ${times(garden.patience)}${isFullMoon(now) ? ` y la luna llena, que da ×${MOON_BONUS}` : ""}`, cost.replace("la maceta", "el cuenco")];
    const news = [
      tree!.blooming && `En flor ${minutesText(tree!.bloomT)} más: da ×${BLOOM.bonus}`,
      garden.bird.tree === tree!.seed && `Tiene un nido: todo da ${times(NEST.bonus)}`,
      garden.canShow(tree!, now) && "Hoy puede ir a concurso",
    ].filter(Boolean);
    const count = garden.branches(tree!).length;
    return [nameOf(tree!.seed), [`${SPECIES[tree!.species].name}, ${yearsText(garden.years(tree!))}, ${count} ${count === 1 ? "rama" : "ramas"}`, ...news].join(". "), cost];
  }

  function peek(now: number): void {
    const spot = bench.isOpen() || drag?.moved ? null : strip.at(mouse.x, mouse.y, false);
    if (!spot) {
      peeked = null;
      return void hidePeek();
    }
    const key = spot.kind + (spot.tree?.seed ?? "");
    if (peeked?.spot !== key) peeked = { spot: key, since: now };
    const slip = $("peek");
    if (now - peeked.since < PEEK_MS && slip.hidden) return;
    const [title, text, hint] = peekText(spot);
    setText($("peek-title"), title);
    setText($("peek-text"), text);
    setText($("peek-hint"), hint);
    slip.hidden = false;
    center(slip, spot.x);
    slip.style.bottom = `${innerHeight - spot.look[1] + 10}px`;
  }
  const point = (x: number, y: number) => {
    mouse.x = x;
    mouse.y = y;
  };
  shell.onCursor(point);

  // --- La mano: un clic toca, arrastrar mueve el jardín entero ---
  let drag: { spot: Spot; x: number; place: number; moved: boolean } | null = null;
  const canvas = $("strip");
  addEventListener("pointermove", (e) => {
    point(e.clientX, e.clientY);
    if (!drag) return;
    if (!(e.buttons & 1)) return void (drag = null);
    if (Math.abs(e.clientX - drag.x) > SLACK) drag.moved = true;
    if (drag.moved) garden.place = Math.max(0, Math.min(1, drag.place + (e.clientX - drag.x) / innerWidth));
  });
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button || bench.isOpen()) return;
    const spot = strip.at(e.clientX, e.clientY, true);
    if (!spot) return;
    // Parte de donde se ve, no de donde se quiso dejar más allá del borde.
    const spots = strip.spots();
    const middle = (spots[0]!.x + spots.at(-1)!.x) / 2 / innerWidth;
    drag = { spot, x: e.clientX, place: ducked ? garden.place : middle, moved: false };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointerup", () => {
    const was = drag;
    drag = null;
    if (!was) return;
    if (was.moved) return saveSoon();
    if (was.spot.kind === "lantern") {
      ducked = !ducked;
      peeked = null;
      hidePeek();
    } else touch(was.spot.tree ?? undefined);
  });
  canvas.addEventListener("pointercancel", () => (drag = null));
  addEventListener("contextmenu", (e) => e.preventDefault());
  shell.onAlbum(() => touch());

  // --- Ausencias ---
  function catchUp(seconds: number): void {
    if (seconds <= 0) return;
    const before = garden.bowl;
    garden.advance(seconds, Date.now() - seconds * 1000);
    if (seconds < AWAY_NOTICE_S || bench.isOpen()) return;
    const capped = seconds >= garden.awayHours * 3600 - 1 && garden.awayHours < WATER_HOURS.at(-1)!;
    note.show(`Mientras no estabas, el cuenco juntó ${formatNumber(garden.bowl - before)} de savia.${capped ? ` El jardín aguanta solo ${garden.awayHours} horas; el riego automático lo alarga.` : ""}`);
  }
  if (garden.savedAt === null) {
    if (!saveFailed) note.show("Este bonsái crece solo. Cuanto menos lo toques, más rápido crece y más savia da. Cuando quieras gastarla, toca la maceta.");
  } else catchUp(awaySeconds(garden.savedAt, Date.now(), garden.awayHours));

  // --- Dónde se puede hacer clic ---
  let [sent, sentAt] = ["", 0];
  function sendHits(now: number): void {
    if (now - sentAt < HITS_EVERY_MS) return;
    const rects = bench.isOpen() ? [] : strip.spots().map((s) => s.grab.map(Math.round) as [number, number, number, number]);
    for (const e of document.querySelectorAll<HTMLElement>(".solid:not([hidden])")) {
      const { x, y, width, height } = e.getBoundingClientRect();
      rects.push([Math.floor(x), Math.floor(y), Math.ceil(width) + 1, Math.ceil(height) + 1]);
    }
    const text = JSON.stringify(rects);
    if (text === sent) return;
    [sent, sentAt] = [text, now];
    // Sin horizonte: aquí solo cuentan los rectángulos.
    shell.setHits({ skyline: [1e9], step: 1e9, rects }).catch(console.error);
  }

  // --- El juego ---
  startLoop((dt) => {
    garden.advance(dt, Date.now());
    // Aquí y no al dibujar: escondida por un vídeo a pantalla completa, no se dibuja.
    if (bench.isOpen() && performance.now() - used > FORGOTTEN_MS) leave();
  }, bench.draw, (ms) => catchUp(Math.min(ms / 1000, garden.awayHours * 3600)));

  const resize = () => {
    strip.resize();
    if (bench.isOpen()) bench.resize();
  };
  addEventListener("resize", resize);
  resize();
  let last = performance.now();
  let contest = false;
  let contestAt = -1e9;
  startPainter((now) => {
    const dt = Math.min(0.12, Math.max(0, (now - last) / 1000));
    last = now;
    if (isHidden()) return;
    if (now - contestAt > 2000) {
      contestAt = now;
      contest = garden.trees.some((tree) => garden.canShow(tree, Date.now()));
    }
    strip.draw(now, dt, { open: bench.isOpen(), ducked, contest });
    bench.paint(now, dt);
    peek(now);
    if (!$("note").hidden) center($("note"), garden.place * innerWidth);
    const over = !bench.isOpen() && strip.at(mouse.x, mouse.y, true);
    canvas.style.cursor = drag?.moved ? "grabbing" : over ? "pointer" : "default";
    sendHits(now);
  }, () => (strip.lively() || bench.lively() || drag ? FPS.lively : bench.isOpen() ? FPS.bench : FPS.rest));
  autosave(save, saveAlert);
}

start().catch((error) => {
  console.error(error);
  note.show("No se pudo iniciar el juego. Ciérralo desde la bandeja y vuelve a abrirlo.");
  shell.onQuitRequested(() => void shell.quit());
});
