import { autosave, isHidden, openSave, shell, startPainter, type Hits } from "@testgames/core";
import type { ArtId, IngId } from "./data.ts";
import { bake } from "./art/pen.ts";
import { warmUp } from "./art/things.ts";
import { createBook } from "./book.ts";
import { addMoth, flyMoths, shoo, sneeze, stepMouse } from "./critters.ts";
import { drawHorn, drawSun, dress, endDay, open, outside, pause, showClose } from "./day.ts";
import { blink, collect, lookAt, poke, stepGuests } from "./guests.ts";
import { cursor, dropHeld, giveBack, holdBlank, holdItem, holdProduct, holdTea, release, stepProducts, track } from "./hand.ts";
import { inApp, setFocusable, setHits, storage } from "./host.ts";
import { catchSeed, crank, drawFoam, drawMortar, drawPot, drawStill, essenceReady, groundReady, potTake, pound, pull, relaxPlanter, startPump, stepPot, stopPump, takeDust, takeEssence, trace, tugPlanter } from "./kitchen.ts";
import { hint, nextStep, refresh } from "./orders.ts";
import { Shop } from "./rules.ts";
import { SFX, sound, wakeSound } from "./sound.ts";
import { $, buildScene, burst, CRANK_AT, later, replay, runTimers, SCENE, tip, wobble } from "./stage.ts";
import { G, learn, openShop, pending, people, shop } from "./state.ts";

const SAVE_VERSION = 1;
/** Segundos con el ratón fuera hasta que baja la persiana y se encoge. */
const AWAY_S = 5;
/** La primera vez se queda abierta un rato, para que se vea. */
const WELCOME_S = 90;
const CURSOR_LAG_MS = 300;
/** Encogida, esconde bajo el borde de la pantalla los cajones. */
const MINI = { k: 0.48, sunk: 108 };
const FPS = { lively: 60, open: 20, waiting: 12, mini: 4 };
/** Cada cuánto cambian de postura las llamas, y más o menos cada cuánto parpadea alguien. */
const TIC_S = 0.25;
const BLINK_S = 1.6;
const PLACE_KEY = "sitio-barra";
/** Lo que gira la manivela con un clic, para quien no quiera dar vueltas. */
const CLICK_TURN = 0.34;

document.body.classList.toggle("web", !inApp);

const scene = $("scene");
const alertNode = $("alert");
function notice(text: string): void {
  alertNode.textContent = text;
  alertNode.hidden = false;
  sendHits();
}
alertNode.addEventListener("click", () => {
  alertNode.hidden = true;
  sendHits();
});

// --- Tamaño y sitio ---
let K = { k: 1, x: 0, y: 0 };
let seat = Number(localStorage.getItem(PLACE_KEY) ?? 0.5);
if (!(seat >= 0 && seat <= 1)) seat = 0.5;
/** El tamaño que cabe, con el tejado. */
const fit = (): number => Math.min(innerWidth / 1424, innerHeight / (SCENE.h + SCENE.roof + 2), 1.25);
function arrange(): void {
  const full = fit();
  const k = G.mini ? full * MINI.k : full;
  const room = innerWidth - SCENE.w * k;
  K = { k, x: G.mini ? room * seat : room / 2, y: innerHeight - SCENE.h * k + (G.mini ? MINI.sunk * k : 0) };
  scene.style.transform = `translate(${K.x}px,${K.y}px) scale(${k})`;
  scene.classList.toggle("mini", G.mini);
  sendHits();
}
function setMini(on: boolean): void {
  if (G.mini === on) return;
  G.mini = on;
  arrange();
}
let sent = "";
/** Solo recibe clics donde está dibujada. */
function sendHits(): void {
  const rect = (x: number, y: number, w: number, h: number): Hits["rects"][number] => [Math.floor(K.x + x * K.k), Math.floor(K.y + y * K.k), Math.ceil(w * K.k), Math.ceil(h * K.k)];
  // La tienda y, por encima del toldo, solo el rótulo.
  const rects: Hits["rects"] = [rect(-6, -22, SCENE.w + 12, SCENE.h + 22), rect(494, -48, 394, 30)];
  for (const node of document.querySelectorAll<HTMLElement>(".notice:not([hidden]), dialog[open]")) {
    const box = node.getBoundingClientRect();
    rects.push([Math.floor(box.x), Math.floor(box.y), Math.ceil(box.width) + 1, Math.ceil(box.height) + 1]);
  }
  const hits: Hits = { skyline: Array<number>(Math.ceil(innerWidth / 64) + 1).fill(1e6), step: 64, rects };
  const text = JSON.stringify(hits);
  if (text === sent) return;
  sent = text;
  setHits(hits);
}
const local = (x: number, y: number) => ({ x: (x - K.x) / K.k, y: (y - K.y) / K.k });
const over = ({ x, y }: { x: number; y: number }): boolean => x > -20 && x < SCENE.w + 20 && y > -30 && y < SCENE.h + 40;

async function start(): Promise<void> {
  warmUp();
  await bake(Math.min(2.5, fit() * devicePixelRatio));
  buildScene(scene);
  const { game, save, exportText, prepareImport } = await openSave({
    version: SAVE_VERSION,
    create: (data) => new Shop(Math.random, data),
    dump: (current) => ({ ...current.toSave(pending()), sound: sound.on }),
    notice,
    storage,
  });
  openShop(game);
  sound.on = shop.sound;
  const persist = () => void save().catch((error) => {
    console.error(error);
    notice("No se pudo guardar. Se intentará de nuevo en 30 segundos.");
  });
  autosave(save, notice);

  const book = createBook({
    exportText,
    prepareImport,
    closed: () => {
      setFocusable(false);
      sendHits();
    },
  });
  function openBook(): void {
    pause();
    setMini(false);
    book.open();
    // Con el cuaderno abierto la franja acepta el teclado; al cerrarlo, vuelve a quien lo tenía.
    setFocusable(true);
    sendHits();
  }
  Object.assign(outside, { arrange, save: persist, openBook });
  shell.onAlbum(openBook);

  drawPot();
  drawFoam();
  drawMortar();
  drawStill();
  drawHorn();
  dress();
  if (shop.closed) showClose();
  arrange();

  // --- El ratón ---
  let inside = false;
  let away = 0;
  let moving: { from: number; seat: number; far: boolean } | null = null;
  let seenAt = -Infinity;
  let lookedAt = 0;
  function point(x: number, y: number, fresh = false): void {
    const p = local(x, y);
    inside = over(p);
    if (moving) {
      const room = innerWidth - SCENE.w * K.k;
      if (Math.abs(x - moving.from) > 6) moving.far = true;
      if (moving.far && room > 0) seat = Math.max(0, Math.min(1, moving.seat + (x - moving.from) / room));
      return arrange();
    }
    track(p.x, p.y, fresh);
    const dark = $("dark");
    if (!dark.hidden) {
      dark.style.setProperty("--mx", `${p.x.toFixed(0)}px`);
      dark.style.setProperty("--my", `${p.y.toFixed(0)}px`);
    }
    if (!G.running) return;
    if (G.pulling !== null) pull(G.pulling - p.y);
    if (G.tracing) trace(p.x, p.y);
    if (G.cranking !== null) {
      const angle = Math.atan2(p.y - CRANK_AT.y, p.x - CRANK_AT.x);
      const turned = Math.atan2(Math.sin(angle - G.cranking), Math.cos(angle - G.cranking));
      G.cranking = angle;
      crank(Math.abs(turned) / (2 * Math.PI));
    }
    const t = performance.now();
    if (t - lookedAt < 90) return;
    lookedAt = t;
    lookAt(p.x, p.y);
  }
  // El cursor nativo llega con retraso: mientras la página lo ve, manda ella.
  shell.onCursor((x, y) => {
    if (performance.now() - seenAt > CURSOR_LAG_MS) point(x, y);
    // Si sale deprisa, este es el último aviso que llega: no se puede perder.
    else if (!moving) inside = over(local(x, y));
  });
  window.addEventListener("pointermove", (e) => {
    seenAt = performance.now();
    point(e.clientX, e.clientY);
    const target = e.target as Element;
    const coin = target.closest?.(".coin");
    if (coin) coinOf(coin);
    const shade = G.running || G.mini ? null : target.closest?.<HTMLElement>("#shadows .cust");
    if (shade && !shade.classList.contains("startle")) {
      replay(shade, "startle");
      window.setTimeout(() => shade.classList.remove("startle"), 900);
    }
  });
  document.documentElement.addEventListener("pointerleave", (e) => {
    if (e.pointerType !== "touch") inside = false;
  });
  const coinOf = (node: Element): void => {
    const coin = G.coins.find((m) => m.el === node);
    if (coin) collect(coin);
  };

  function wakeUp(): void {
    setMini(false);
    away = 0;
    open();
  }
  scene.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    wakeSound();
    seenAt = performance.now();
    if (G.mini) {
      moving = { from: e.clientX, seat, far: false };
      scene.setPointerCapture(e.pointerId);
      return;
    }
    point(e.clientX, e.clientY, true);
    const target = e.target as Element;
    if (target.closest("button:not([data-k])")) return;
    e.preventDefault();
    G.idle = 0;
    if (!G.running) {
      if (shop.closed) return;
      if (target.closest("#blind")) open();
      else if (target.closest("[data-k]")) {
        tip(790, 190, "Sube la persiana para seguir.");
        void wobble($("cord"), "scale", ["1", "1.12", "1"], 380);
      }
      return;
    }
    if (G.held?.stuck) {
      if (!dropHeld()) giveBack();
      return;
    }
    const node = target.closest<HTMLElement>("[data-k]");
    if (!node) return;
    use(node);
    if (G.held || G.pumping || G.tracing || G.cranking !== null || G.pulling !== null) scene.setPointerCapture(e.pointerId);
  });
  function use(node: HTMLElement): void {
    const [what, id = ""] = node.dataset.k!.split(":");
    const { x, y } = cursor;
    const guest = () => G.bar[Number(id)] ?? null;
    switch (what) {
      case "ing":
        learn("ing");
        return holdItem({ id: id as IngId, form: "entero" }, 58);
      case "art":
        learn("art");
        return holdBlank(id as ArtId);
      case "prod": {
        const product = G.products.find((q) => q.el === node);
        return product && holdProduct(product);
      }
      case "moth": {
        const i = G.moths.findIndex((m) => m.el === node);
        if (i < 0) return;
        learn("moth");
        G.moths.splice(i, 1);
        node.remove();
        later(6, addMoth);
        SFX.squeak();
        return holdItem({ id: "polilla", form: "entero" }, 54);
      }
      case "planter":
        return tugPlanter(y);
      case "mortar": {
        if (!groundReady()) return pound();
        const item = takeDust();
        return item ? holdItem(item) : undefined;
      }
      case "seed":
        return catchSeed(node, x, y);
      case "still": {
        if (!G.still) return tip(1056, 170, "Echa aquí guindilla o escarcha, y dale a la manivela.");
        if (essenceReady()) {
          const item = takeEssence();
          return item ? holdItem(item) : undefined;
        }
        crank(CLICK_TURN);
        G.cranking = essenceReady() ? null : Math.atan2(y - CRANK_AT.y, x - CRANK_AT.x);
        return;
      }
      case "out": {
        const item = potTake(Number(id));
        if (item) holdItem(item);
        return;
      }
      case "pot":
        return tip(1085, 200, G.pot.items.length > 1 ? "Ahora, el fuelle: mantenlo pulsado." : G.pot.items.length ? "Falta algo." : "Echa aquí los ingredientes del pedido.");
      case "bellows":
        return startPump();
      case "mat":
        if (!G.mat) return tip(1260, 200, "Pon aquí algo de la balda y repasa su signo.");
        G.tracing = true;
        return trace(x, y);
      case "tea":
        return holdTea();
      case "cust": {
        const c = guest();
        return c ? poke(c) : undefined;
      }
      case "coin":
        return coinOf(node);
      case "spray":
        node.classList.remove("hint");
        return guest()?.onPuff?.();
      case "bones":
        node.classList.remove("hint");
        return guest()?.onBone?.();
      case "barter":
        return G.onBarter?.(id);
      case "hag":
        return G.onHaggle?.(id === "no");
      case "mouse":
        return shoo();
      case "jar":
        SFX.coin();
        return void wobble($("jar"), "rotate", ["0deg", "7deg", "-6deg", "0deg"], 300);
      case "pet":
        return sneeze();
      case "cat":
        SFX.purr();
        burst(1134, -40, 5, ["#ff9db4", "#ff5a6e"], 34, 8);
        return void wobble(node, "scale", ["1", "1.06 .92", "1"], 360);
    }
  }
  window.addEventListener("pointerup", () => {
    if (moving) {
      const { far } = moving;
      moving = null;
      if (far) localStorage.setItem(PLACE_KEY, String(seat));
      else wakeUp();
      return;
    }
    relaxPlanter();
    G.tracing = false;
    G.cranking = null;
    stopPump();
    release();
  });
  function interrupt(): void {
    moving = null;
    relaxPlanter();
    G.tracing = false;
    G.cranking = null;
    stopPump(true);
    giveBack();
  }
  window.addEventListener("pointercancel", interrupt);
  $("cord").addEventListener("click", () => (G.running ? pause() : open()));
  $("book").addEventListener("click", openBook);
  $("mute").addEventListener("click", () => {
    sound.on = !sound.on;
    drawHorn();
    persist();
  });

  // Si otro juego pide el turno, espera encogida: al volver no debe tapar nada.
  window.addEventListener("corner:visibility", () => {
    if (!isHidden()) return;
    interrupt();
    pause();
    setMini(true);
  });
  if (!inApp) {
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", () => document.hidden && pause());
  }
  window.addEventListener("resize", arrange);

  // --- El reloj ---
  let sunAt = -1;
  let ticAt = 0;
  let blinkAt = 2;
  /** Algo se mueve deprisa y a 30 cuadros se notaría. */
  const lively = () => G.held !== null || G.pumping || G.cranking !== null || G.pot.foam > 0 || G.mouse !== null || G.products.some((q) => q.sent);
  function step(dt: number): void {
    G.clock += dt;
    G.idle += dt;
    runTimers();
    stepGuests(dt);
    stepMouse(dt);
    stepProducts(dt);
    stepPot(dt);
    flyMoths();
    hint();
    if (G.clock > ticAt) {
      ticAt = G.clock + TIC_S;
      scene.classList.toggle("tic");
    }
    if (G.clock > blinkAt) {
      blinkAt = G.clock + BLINK_S * (0.5 + Math.random());
      blink();
    }
    if (sunAt !== shop.seen) {
      sunAt = shop.seen;
      drawSun();
    }
    if (shop.queue.length || people().length || G.coins.length || G.ending) return;
    G.ending = true;
    later(0.9, () => {
      G.ending = false;
      sunAt = -1;
      endDay();
      persist();
    });
  }
  /** Respirar, balancearse, dormir: las animaciones sin fin van al paso de los cuadros, no al de la pantalla. */
  const ambient = new WeakMap<Animation, boolean>();
  function breathe(ms: number): void {
    for (const a of document.getAnimations()) {
      if (!ambient.has(a)) ambient.set(a, a instanceof CSSAnimation && a.effect?.getTiming().iterations === Infinity);
      if (!ambient.get(a) || (!G.running && (a as CSSAnimation).animationName !== "nod")) continue;
      if (a.playState === "running") a.pause();
      a.currentTime = Number(a.currentTime ?? 0) + ms;
    }
  }
  let breathed = 0;
  let last = performance.now();
  startPainter((now) => {
    const seconds = Math.max(0, now - last) / 1000;
    last = now;
    if (G.running) step(Math.min(0.06, seconds));
    breathed += Math.min(200, seconds * 1000);
    if (!G.mini && breathed >= 1000 / FPS.open - 4) {
      breathe(breathed);
      breathed = 0;
    }
    away = inside || moving || book.dialog.open ? 0 : away + Math.min(1, seconds);
    const patience = shop.day === 1 && !shop.seen ? WELCOME_S : AWAY_S;
    if (away < patience || G.mini) return;
    pause();
    setMini(true);
  }, () => (G.mini ? FPS.mini : !G.running ? FPS.waiting : lively() ? FPS.lively : FPS.open));

  if (import.meta.env.DEV) {
    Object.assign(window, { barra: { G, shop, open, pause, step, nextStep, refresh, setMini, dress, K: () => K, local } });
  }
}

start().catch((error) => {
  console.error(error);
  notice("Algo falló al abrir. Cierra el juego desde la bandeja y vuelve a abrirlo.");
});
