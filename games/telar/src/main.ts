import { $, autosave, isHidden, openSave, shell } from "@testgames/core";
import { ASK_EVERY_MS, inApp, minuteSource, setFocusable, setHits, storage } from "./host.ts";
import { hitRects, type Rect } from "./hits.ts";
import { PEEK, place, wakesAt } from "./layout.ts";
import { createCooling } from "./cooling.ts";
import { createCutting } from "./cutting.ts";
import { createSampler } from "./sampler.ts";
import { createScene } from "./scene.ts";
import { migrations } from "./migrate.ts";
import { Game } from "./sim.ts";
import { pouredText, reales } from "./words.ts";
import { createWorkshop } from "./workshop.ts";

const SAVE_VERSION = 2;
/** Con el ratón encima, tarda esto en despertar; al irse, esto en dormirse. */
const WAKE_MS = 170;
const SLEEP_MS = 650;
const CROSS_EVERY_MS = 30_000;
/** Un clic que hace desaparecer lo pulsado deja su sitio tapado un momento, por si era doble. */
const COOLING_MS = 600;

/** Ha cambiado lo que se puede pulsar: hay que decírselo a la ventana. */
let hitsStale = true;
const showAlert = (on: boolean) => {
  $("alert").hidden = !on;
  hitsStale = true;
};
const alertText = (text: string) => {
  $("alert-text").textContent = text;
  showAlert(true);
};
$("alert-close").addEventListener("click", () => showAlert(false));

async function start(): Promise<void> {
  const opened = await openSave({
    version: SAVE_VERSION,
    migrations,
    create: (data) => new Game(data),
    dump: (current) => current.toSave(),
    notice: alertText,
    storage,
  });
  const { game } = opened;
  let dirty = false;
  let saveFailed = false;
  const save = async (): Promise<void> => {
    if (!dirty) return;
    dirty = false;
    try {
      await opened.save();
    } catch (error) {
      dirty = saveFailed = true;
      throw error;
    }
    if (saveFailed) showAlert(false);
    saveFailed = false;
  };
  const saveNow = (): void => {
    dirty = true;
    save().catch((error) => {
      console.error(error);
      alertText("No se pudo guardar. Se intentará de nuevo en 30 segundos.");
    });
  };

  const scene = createScene(game, {
    openShop: () => openShop(),
    pour() {
      const { cloth } = game.day;
      const result = game.pour();
      if (result === "poor") {
        const card = $("flask");
        card.classList.remove("shake");
        card.getBoundingClientRect();
        card.classList.add("shake");
        return scene.say(`Aún no te alcanza: tienes ${reales(game.cash)} y cuesta ${reales(game.flaskPrice)}.`);
      }
      if (result === "used") return scene.say("Un frasco por tela. Mañana habrá otro.");
      if (result === "resting") return scene.say("El telar descansa. Con la tela de mañana habrá frasco nuevo.");
      if (result === "wait") return scene.say("Espera un minuto, a que se teja la próxima fila. Así el tinte cae en la hora que viene.");
      scene.refresh();
      scene.say(pouredText(cloth), 20);
      saveNow();
    },
    cutSample() {
      const pay = game.cutSample();
      if (!pay) return;
      scene.snipped();
      scene.say(`Marcapáginas vendido: ${reales(pay)}. ${game.cash >= game.flaskPrice ? "Te llega para un frasco de tinte." : "Mañana cortarás la tela entera."}`, 30);
      saveNow();
    },
    openPile() {
      if (!game.pile.length) return openDiary();
      cutting.openOldest();
      scene.rouse(true);
    },
    openDiary: () => openDiary(),
  });
  const cutting = createCutting(game, scene, {
    sold: saveNow,
    changed() {
      hitsStale = true;
      wantKeys();
    },
  });

  // --- El taller y el muestrario ---
  const workshop = createWorkshop(game, () => {
    scene.refresh();
    saveNow();
  });
  function openShop(): void {
    workshop.open();
    scene.rouse(true);
    hitsStale = true;
    wantKeys();
  }
  const sampler = createSampler(game, opened);
  /** La franja solo toma el teclado mientras cortas o hay una hoja abierta. */
  const wantKeys = () => setFocusable(cutting.active || sampler.active || workshop.active);
  function openDiary(): void {
    if (workshop.active) workshop.close();
    sampler.open();
    scene.rouse(true);
    hitsStale = true;
    wantKeys();
  }
  for (const id of ["sampler", "workshop"]) $(id).addEventListener("close", () => {
    hitsStale = true;
    wantKeys();
  });
  shell.onAlbum(openDiary);

  // --- Los minutos ---
  const minutes = minuteSource(game.day.last);
  async function ask(): Promise<void> {
    try {
      const measured = await minutes();
      if (!measured.length) return;
      const events = game.minutes(measured);
      dirty = true;
      scene.weave();
      for (const event of events) scene.on(event);
      cutting.refresh();
      workshop.refresh();
      if (events.some((e) => e.type === "full" || e.type === "night" || e.type === "auto")) saveNow();
      hitsStale = true;
    } catch (error) {
      console.error(error);
    } finally {
      setTimeout(ask, ASK_EVERY_MS);
    }
  }
  setInterval(() => !isHidden() && scene.cross(), inApp ? CROSS_EVERY_MS : 1500);

  // --- Dónde se puede hacer clic ---
  const cooling = createCooling(COOLING_MS);
  // Antes que nadie: el sitio se apunta cuando el botón aún está, y el clic repetido no llega a nada.
  for (const type of ["pointerdown", "click"] as const) addEventListener(type, (e) => {
    const { target, clientX, clientY, detail } = e as PointerEvent;
    // Con el teclado no hay sitio que tapar.
    if (type === "click" && !detail) return;
    const now = performance.now();
    if (cooling.covers(clientX, clientY, now)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    const button = type === "click" && (target as Element).closest("#scene button, #alert button");
    if (!button) return;
    const { x, y, width, height } = button.getBoundingClientRect();
    cooling.add([x, y, width, height], now);
    hitsStale = true;
  }, { capture: true });
  let sent = "";
  function sendHits(rects: Rect[]): void {
    const text = JSON.stringify(rects);
    if (text === sent) return;
    sent = text;
    setHits({ skyline: [], step: 16, rects });
  }

  // --- Despertar y dormirse ---
  let mouse = { x: -1, y: -1 };
  let turning = 0;
  function near(): boolean {
    const { k, x } = place(true, innerWidth, innerHeight, scene.warps);
    // Con una hoja abierta o una tela en la mesa se queda despierta hasta que te vas.
    if (sampler.active || workshop.active || cutting.busy || (cutting.active && document.hasFocus())) return true;
    if (mouse.x < 0 || mouse.y > innerHeight) return false;
    if (scene.awake) return hitRects(document).some(([l, t, w, h]) => mouse.x >= l - 24 && mouse.x < l + w + 24 && mouse.y >= t - 24 && mouse.y < t + h + 40);
    return mouse.y > innerHeight - PEEK * k && wakesAt((mouse.x - x) / k, game.day.resting ? null : game.day.cloth.rows.length, game.pile.length > 0);
  }
  function watch(now: number): void {
    const wanted = near();
    if (wanted === scene.awake) turning = 0;
    else if (!turning) turning = now;
    else if (now - turning >= (wanted ? WAKE_MS : SLEEP_MS)) {
      turning = 0;
      scene.rouse(wanted);
      hitsStale = true;
    }
  }
  const point = (x: number, y: number) => (mouse = { x, y });
  shell.onCursor(point);
  addEventListener("pointermove", (e) => point(e.clientX, e.clientY));
  document.documentElement.addEventListener("pointerleave", () => !inApp && point(-1, -1));
  addEventListener("focusin", (e) => {
    if (!scene.awake && (e.target as Element).matches("#scene :focus-visible")) scene.rouse(true);
  });
  // Escondida por otro juego o por una pantalla completa, nada debe quedarse a medias.
  addEventListener("corner:visibility", () => {
    hitsStale = true;
    if (!isHidden()) return scene.weave();
    mouse = { x: -1, y: -1 };
    scene.rouse(false);
  });
  addEventListener("transitionend", () => (hitsStale = true));
  addEventListener("resize", () => (hitsStale = true));
  addEventListener("contextmenu", (e) => {
    if (!(e.target as Element).closest("textarea")) e.preventDefault();
  });

  setInterval(() => {
    if (isHidden()) return;
    const now = performance.now();
    watch(now);
    // La venta puede acabar con la franja ya dormida o escondida: el telar tiene que volver igual.
    if (!scene.awake && cutting.finished) cutting.close();
    const cooled = cooling.rects(now);
    if (!scene.awake && !hitsStale && !cooled.length) return;
    // Mientras haya un sitio tapado, falta avisar de cuándo se destapa.
    hitsStale = cooled.length > 0;
    sendHits([...hitRects(document), ...cooled]);
    if (scene.awake) scene.refresh();
  }, 120);

  setFocusable(false);
  void ask();
  autosave(save, alertText);
  if (import.meta.env.DEV) Object.assign(window, { telar: { game, scene, cutting, sampler, workshop, saveNow } });
}

start().catch((error) => {
  console.error(error);
  alertText("No se pudo iniciar el telar. Ciérralo desde la bandeja y vuelve a abrirlo.");
  shell.onQuitRequested(() => void shell.quit());
});
