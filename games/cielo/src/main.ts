import { $, autosave, isHidden, openSave, shell } from "@testgames/core";
import { createAttic } from "./attic.ts";
import { createHand } from "./hand.ts";
import { ASK_EVERY_MS, focusSource, inApp, manual, setFocusable, setHits, storage } from "./host.ts";
import { Scene } from "./scene.ts";
import { Game } from "./sim.ts";
import { createUi } from "./ui.ts";
import { H, toScene, zone } from "./view.ts";

const SAVE_VERSION = 1;
/** El sitio de una hoja recién cerrada sigue tapado un momento, por si el clic era doble. */
const COOLING_MS = 600;
/** Más tiempo que esto entre cuadros es que el equipo durmió o la ventana estaba escondida. */
const LONGEST_S = 1;

const alertText = (text: string): void => {
  $("alert-text").textContent = text;
  $("alert").hidden = false;
};

async function start(): Promise<void> {
  const opened = await openSave({ version: SAVE_VERSION, create: (data) => new Game(data), dump: (game) => game.toSave(), notice: alertText, storage });
  const { game } = opened;
  let dirty = false;
  let failed = false;
  const save = async (): Promise<void> => {
    if (!dirty) return;
    dirty = false;
    try {
      await opened.save();
    } catch (error) {
      dirty = failed = true;
      throw error;
    }
    if (failed) $("alert").hidden = true;
    failed = false;
  };
  const saveNow = (): void => {
    dirty = true;
    save().catch((error) => {
      console.error(error);
      alertText("No se pudo guardar. Se intentará de nuevo en 30 segundos.");
    });
  };
  if (game.syncMonth()) dirty = true;

  const scene = new Scene(game, $<HTMLCanvasElement>("sky"));
  const hit = $("hit");
  const keys = () => setFocusable(ui.naming || attic.active);
  const attic = createAttic(game, {
    ...opened,
    changed: saveNow,
    toggled() {
      if (attic.active) ui.attic();
      else cooling = { rect: atticRect, until: performance.now() + COOLING_MS };
      keys();
      kick();
    },
  });
  const ui = createUi(game, scene, {
    changed: () => changed(),
    keys: () => keys(),
    idle() {
      if (!inApp && !manual.on) return "Pulsa la estrella para empezar";
      if (game.skipped) return `${game.skipped} no cuenta`;
      return game.streak.last !== null && game.streak.off > 0 ? "En pausa" : null;
    },
  });
  scene.held = () => ui.naming || (attic.active && (!inApp || document.hasFocus()));
  function changed(): void {
    ui.refreshSigns();
    saveNow();
    kick();
  }
  const hand = createHand(game, scene, hit, {
    changed,
    attic: () => (attic.active ? attic.close() : attic.open()),
    cradle() {
      if (inApp) return;
      manual.on = !manual.on;
      wake();
    },
    dismiss() {
      const open = attic.active || ui.naming;
      attic.close();
      ui.finishNaming();
      return open;
    },
  });
  shell.onAlbum(() => {
    scene.raise();
    kick();
  });

  // --- El foco ---
  const wake = () => (scene.going = inApp ? game.streak.off === 0 && game.streak.last !== null : manual.on);
  const minutes = focusSource(game.streak.last);
  async function ask(): Promise<void> {
    try {
      const measured = await minutes();
      if (measured.length) {
        dirty = true;
        const events = game.minutes(measured);
        for (const event of events) {
          if (event.type === "born") scene.born(event.star);
          else if (event.type === "month") scene.home();
          else if (event.slot !== null) scene.dropped(event.slot);
        }
        if (events.length) saveNow();
        kick();
      }
      wake();
    } catch (error) {
      console.error(error);
    } finally {
      setTimeout(ask, ASK_EVERY_MS);
    }
  }

  // --- Dónde recibe clics la ventana ---
  let sent = "";
  let atticRect: [number, number, number, number] = [0, 0, 0, 0];
  let cooling = { rect: atticRect, until: 0 };
  function refreshHits(): void {
    const { view, lift, liftTo } = scene;
    // Al subir, el cielo recibe clics cuando ya casi está.
    const [x, y, w, h] = zone(liftTo === 2 && lift < 1.5 ? 1 : liftTo, view);
    const { k } = view;
    const rect: typeof atticRect = [Math.floor(x * k), Math.floor(innerHeight - (H - y) * k), Math.ceil(w * k), Math.ceil(h * k)];
    const rects = [rect];
    for (const element of [$("attic"), $("alert")]) {
      if (element.hidden) continue;
      const r = element.getBoundingClientRect();
      rects.push([Math.floor(r.x), Math.floor(r.y), Math.ceil(r.width) + 1, Math.ceil(r.height) + 1]);
      if (element.id === "attic") atticRect = rects.at(-1)!;
    }
    if (performance.now() < cooling.until) rects.push(cooling.rect);
    const text = JSON.stringify(rects);
    if (text === sent) return;
    sent = text;
    Object.assign(hit.style, { left: `${rect[0]}px`, top: `${rect[1]}px`, width: `${rect[2]}px`, height: `${rect[3]}px` });
    setHits(rects);
  }

  // --- Los cuadros ---
  let before = performance.now();
  let due = before;
  let timer = 0;
  let asked = 0;
  function frame(): void {
    asked = 0;
    if (isHidden()) return;
    const now = performance.now();
    const wasUp = scene.liftTo;
    scene.tick(Math.min(LONGEST_S, (now - before) / 1000));
    before = now;
    if (wasUp > 0 && scene.liftTo === 0) {
      attic.close();
      dirty = true;
    }
    ui.layout();
    scene.draw();
    refreshHits();
    due = Math.max(due + 1000 / scene.fps, now);
    timer = window.setTimeout(request, Math.max(0, due - performance.now() - 4));
  }
  function request(): void {
    if (!asked) asked = requestAnimationFrame(frame);
  }
  /** Algo ha cambiado: no esperes al cuadro siguiente, que dormida tarda un segundo. */
  function kick(): void {
    clearTimeout(timer);
    due = performance.now();
    request();
  }

  // --- La ventana ---
  shell.onCursor((x, y) => {
    const p = toScene(scene.view, x, y, innerHeight);
    const was = scene.inside;
    hand.move(p.x, p.y);
    if (scene.inside !== was || scene.lift > 0) kick();
  });
  addEventListener("pointermove", () => scene.fps < 30 && kick());
  document.documentElement.addEventListener("pointerleave", () => !inApp && scene.point(-999, -999));
  // Escondida por otro juego o por una pantalla completa, nada debe quedarse a medias.
  addEventListener("corner:visibility", () => {
    if (!isHidden()) return kick();
    scene.point(-999, -999);
    ui.finishNaming();
    attic.close();
    scene.lower();
    saveNow();
  });
  document.addEventListener("visibilitychange", () => !document.hidden && kick());
  addEventListener("resize", () => {
    scene.resize(innerWidth, innerHeight, devicePixelRatio);
    kick();
  });
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (ui.naming) ui.finishNaming();
    else if (attic.active) attic.close();
    else scene.lower();
    kick();
  });
  addEventListener("contextmenu", (e) => {
    if (!(e.target as Element).closest("textarea, input")) e.preventDefault();
  });
  $("alert-close").addEventListener("click", () => ($("alert").hidden = true));

  document.body.classList.toggle("web", !inApp);
  scene.resize(innerWidth, innerHeight, devicePixelRatio);
  setFocusable(false);
  void ask();
  autosave(save, alertText);
  kick();
  if (import.meta.env.DEV) Object.assign(window, { cielo: { game, scene, ui, attic, frame } });
}

start().catch((error) => {
  console.error(error);
  alertText("No se pudo abrir el cielo. Ciérralo desde la bandeja y vuelve a abrirlo.");
  shell.onQuitRequested(() => void shell.quit());
});
