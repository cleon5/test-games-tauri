import { $, autosave, awaySeconds, formatNumber, isHidden, openSave, setText, shell, startLoop, startPainter } from "@testgames/core";
import { createAlbum } from "./album.ts";
import { heightOf } from "./art-bird.ts";
import { DECOR, DECOR_IDS, FOODS, RARITY, WHISTLE_S } from "./balance.ts";
import { hitsOf, feederRect, pickerRect, solidRects, targetAt, type Hit, type Rect, type Stage, type Target } from "./hits.ts";
import { browserStorage, inApp } from "./host.ts";
import { H, WIRE } from "./layout.ts";
import { createLetter } from "./letter.ts";
import { createScene, type Show, type Tip } from "./scene.ts";
import { decorOffer, foodOffers, upgradeOffers } from "./shop.ts";
import { envAt, Game, isNight, type Env } from "./sim.ts";
import { createSound } from "./sound.ts";
import { PAGES, PER_PAGE, type Food } from "./species.ts";
import { World } from "./world.ts";

const SAVE_VERSION = 1;
const AWAY_NOTICE_S = 60;
const HITS_EVERY_MS = 100;
const FPS = { rest: 14, near: 30, flying: 40 };
/** Tras un clic, el sitio sigue tapado un momento: el segundo clic de un doble clic no debe caer en la ventana de abajo. */
const COOLING_MS = 600;
/** Lo que hay que pararse sobre un comedero para que saque la comida, y lo que tarda en guardarla. */
const PICKER = { open: 130, close: 380 };

const calm = matchMedia("(prefers-reduced-motion: reduce)");

function paper(id: "away" | "alert") {
  $(`${id}-close`).addEventListener("click", () => ($(id).hidden = true));
  return {
    show(text: string): void {
      setText($(`${id}-text`), text);
      $(id).hidden = false;
    },
    hide: () => ($(id).hidden = true),
  };
}
const away = paper("away");
const alerts = paper("alert");
const plural = (n: number, one: string, many: string) => `${formatNumber(n)} ${n === 1 ? one : many}`;

async function start(): Promise<void> {
  const opened = await openSave({
    version: SAVE_VERSION,
    create: (data) => new Game(data),
    dump: (current) => current.toSave(Date.now()),
    notice: alerts.show,
    ...(inApp ? {} : { storage: browserStorage }),
  });
  const { game } = opened;
  let saveFailed = false;
  const save = async () => {
    await opened.save();
    if (saveFailed) alerts.hide();
    saveFailed = false;
  };
  const saveAlert = (text: string) => {
    saveFailed = true;
    alerts.show(text);
  };
  const saveNow = () => save().catch((error) => {
    console.error(error);
    saveAlert("No se pudo guardar. Se intentará de nuevo en 30 segundos.");
  });

  const rng = Math.random;
  const world = new World(rng);
  const scene = createScene($<HTMLCanvasElement>("strip"));
  const sound = createSound(() => game.sound);
  /** Solo al desarrollar: otra hora u otro día. */
  let pretend: Partial<Env> = {};
  let env: Env = envAt(new Date());
  let hits: Hit[] = [];
  let hover: Hit | null = null;
  let cooling: { rect: Rect; until: number }[] = [];
  /** El ratón en el lienzo. */
  let mouse = { x: -999, y: -999 };
  let picker: { feeder: number; since: number; seen: number } | null = null;
  world.setCable(game.levels.cable);

  const dialogOpen = () => document.querySelector("dialog[open]") !== null;

  // --- Lo que se ve ---
  function stage(): Stage {
    const coming = game.levels.binoculares && game.next && game.nextIn < 30
      ? { species: game.next.species, known: game.album.has(game.next.species.id), seconds: Math.max(0, game.nextIn) }
      : null;
    const minutes = Math.ceil(game.timers.storm / 60);
    return {
      world, env, night: isNight(env),
      amount: formatNumber(game.feathers),
      found: `${game.pageFound}/${PER_PAGE}`,
      ready: game.canMigrate,
      offers: upgradeOffers(game),
      decor: game.decor,
      nextDecor: decorOffer(game),
      feeders: game.feeders,
      capacity: game.capacity,
      picker: picker && performance.now() - picker.since > PICKER.open && picker.feeder < game.feeders.length ? { feeder: picker.feeder, foods: foodOffers(game, picker.feeder) } : null,
      coming, binoculars: game.levels.binoculares,
      whistle: 1 - game.whistle / WHISTLE_S,
      stormIn: game.storm > 0 ? "Tormenta" : `Tormenta: ${minutes} min`,
    };
  }

  /** La ficha de lo que hay bajo el ratón. */
  function cardFor(at: Stage): Show["card"] {
    if (!hover) return null;
    const { target, rect: [x, y, w] } = hover;
    const top = { x: x + w / 2, y: y - 6 };
    const lifted = at.picker ? pickerRect(at, at.picker.feeder)[1] - 8 : y;
    switch (target.type) {
      case "bird": {
        const visit = world.find(target.id)?.visit;
        if (!visit) return null;
        const place = { x: x + w / 2, y: y - 26 };
        const entry = game.album.get(visit.species.id);
        if (!entry) return { title: "¿Quién será?", text: "Tómale una foto para conocerla", ...place };
        const stars = "★".repeat(entry.stars) + "☆".repeat(3 - entry.stars);
        return { title: visit.species.name, text: `${RARITY[visit.species.rarity].name}. Tu mejor foto: ${stars}`, ...place };
      }
      case "letter": return { title: "Correo", text: "Trae una carta para ti", ...top };
      case "feeder": {
        const { food, left } = game.feeders[target.index]!;
        const refill = game.fillPrice(target.index, food);
        const text = left >= game.capacity ? "Lleno" : `Quedan ${left} de ${game.capacity} raciones. Clic: rellenar ${refill ? `por ${formatNumber(refill)}` : "gratis"}`;
        return { title: FOODS[food].name, text, x: top.x, y: lifted };
      }
      case "food": {
        const { name, effect } = FOODS[target.food];
        return { title: name, text: effect, x: top.x, y: lifted };
      }
      case "upgrade": {
        const o = at.offers.find((offer) => offer.id === target.id)!;
        return { title: o.name, text: `${o.effect}. Nivel ${o.level}`, ...top };
      }
      case "decor": return { title: at.nextDecor!.name, text: at.nextDecor!.effect, ...top };
      case "album": return { title: "Cuaderno", text: at.ready ? "Página completa: cambia de temporada" : `${PAGES[game.season - 1]!.name}: ${game.pageFound} de ${PER_PAGE}`, x: top.x, y: WIRE + world.drop - 6 };
      case "whistle": return { title: "Silbato", text: game.whistle > 0 ? `Listo en ${Math.ceil(game.whistle)} s` : game.guests.length >= game.perches ? "El cable está lleno" : "La siguiente llega ya", x: top.x, y: WIRE + world.drop - 6 };
      case "duck": return { title: "Agachar", text: "Baja el cable para ver lo que tapa", x: top.x, y: WIRE + world.drop - 6 };
      case "raise": return { title: "Levantar", text: "Vuelven el puesto y los comederos", ...top };
      case "lens": return { title: "Binoculares", text: at.coming ? `Llega en ${Math.ceil(at.coming.seconds)} s${at.coming.known ? "" : ". No la conoces"}` : "Nadie a la vista", ...top };
    }
  }

  /** Una pista a la vez, y solo mientras hace falta. */
  function tips(): Tip[] {
    if (world.ducked || dialogOpen()) return [];
    const first = world.layout.feeders[0]!;
    if (!game.album.size && game.feeders.every((f) => f.left <= 0)) return picker ? [] : [{ text: "Clic: pon semillas, son gratis", x: first, y: WIRE + 8 }];
    const perched = world.actors.filter((a) => a.state === "perch" && a.visit.shots > 0);
    const guest = perched.find((a) => a.posing > 0) ?? perched[0];
    const above = (a: typeof perched[number]) => ({ x: a.x, y: a.y - heightOf(a.visit.species) - 26 });
    const busy = hover?.target.type === "bird";
    if (guest && !busy && !game.album.size) return [{ text: "Clic para tomarle una foto", ...above(guest) }];
    if (guest && !busy && game.album.size < 3 && ![...game.album.values()].some((e) => e.stars === 3)) {
      return [{ text: guest.posing > 0 ? "¡Ahora!" : "Espera a que abra las alas: vale el doble", ...above(guest) }];
    }
    const feather = world.feathers.find((f) => !f.caught && f.y > WIRE - 20);
    if (feather && world.caught < 3 && game.album.size < 6) return [{ text: "Pásale el ratón por encima", x: feather.x, y: feather.y - 8 }];
    return [];
  }

  // --- Lo que haces ---
  const lack = (price: number, x: number, y: number) => {
    sound.no();
    world.note(`Faltan ${plural(Math.ceil(price - game.feathers), "pluma", "plumas")}`, x, y, "#b3261e");
  };

  function shoot(id: number): void {
    const actor = world.find(id);
    if (!actor) return;
    const stars = world.starsNow(actor);
    const photo = game.photo(id, stars, env, rng);
    if (!photo) return;
    const { species } = actor.visit;
    world.flashAt(actor);
    sound.shutter();
    sound.sing(species);
    const top = actor.y - heightOf(species) - 12 + world.drop;
    world.note(`+${formatNumber(photo.pay)}`, actor.x, top, "#8a5a00", photo.first || stars === 3);
    if (photo.first) {
      sound.discover();
      world.stamps.push({ species, stars, x: actor.x, age: 0 });
      void saveNow();
    } else if (stars === 3) {
      sound.perfect(photo.streak);
      world.note(photo.streak > 1 ? `¡Perfecta! ×${photo.streak} seguidas` : "¡Perfecta!", actor.x, top - 24, "#c21a5f", true);
    } else if (photo.better) world.note("Mejor que la del cuaderno", actor.x, top - 22, "#2f7a63");
    if (game.canMigrate && photo.first) world.note("¡Página completa!", actor.x, top - 50, "#c21a5f", true);
    album.draw();
  }

  function fill(index: number, food: Food): void {
    const x = world.layout.feeders[index]!;
    const feeder = game.feeders[index]!;
    if (feeder.food === food && feeder.left >= game.capacity) return world.note("Ya está lleno", x, WIRE - 4, "#4a4652");
    const price = game.fillPrice(index, food);
    if (!game.fill(index, food)) return lack(price, x, WIRE - 4);
    sound.fill();
    world.swings[index]!.speed += 1.1;
    picker = null;
  }

  function use(target: Target, [x, y, w]: Rect): void {
    const cx = x + w / 2;
    if (target.type === "bird") shoot(target.id);
    else if (target.type === "letter") letter.open(target.id);
    else if (target.type === "feeder") fill(target.index, game.feeders[target.index]!.food);
    else if (target.type === "food") fill(target.index, target.food);
    else if (target.type === "album") {
      sound.paper();
      album.open("album");
    } else if (target.type === "whistle") {
      if (game.call()) sound.whistle();
      else sound.no();
    } else if (target.type === "duck") world.ducked = true;
    else if (target.type === "raise") world.ducked = false;
    else if (target.type === "upgrade") {
      const price = game.price(target.id);
      if (price === null) return;
      if (!game.buy(target.id)) return lack(price, cx, y - 4);
      bought(cx, y);
    } else if (target.type === "decor") {
      if (!game.decorate(target.id)) return lack(DECOR[target.id].price, cx, y - 4);
      bought(cx, y);
    }
  }
  function bought(x: number, y: number): void {
    sound.buy();
    world.setCable(game.levels.cable);
    world.note("¡Listo!", x, y - 4, "#2f7a63", true);
    album.draw();
  }

  // --- Cuaderno y carta ---
  const album = createAlbum(game, {
    env: () => env,
    exportText: opened.exportText,
    prepareImport: opened.prepareImport,
    bought: () => {
      sound.buy();
      world.setCable(game.levels.cable);
    },
    filled: () => sound.fill(),
    migrated: () => {
      sound.discover();
      const text = game.pages === PAGES.length ? "¡Las 60! El cable es tuyo" : `Temporada ${game.season}: ${PAGES[game.season - 1]!.name}`;
      world.note(text, world.layout.width / 2, WIRE - 90, "#c21a5f", true);
      const fresh = DECOR_IDS.filter((id) => DECOR[id].season === game.season && !game.decor.has(id));
      if (game.pages < PAGES.length && fresh.length) world.note(`En el puesto: ${fresh.map((id) => DECOR[id].name.toLowerCase()).join(" y ")}`, world.layout.width / 2, WIRE - 62, "#2f7a63", true);
      void saveNow();
    },
  });
  const letter = createLetter(game, rng, () => {
    sound.buy();
    void saveNow();
  }, () => sound.paper());

  let focusable = false;
  const watchDialogs = () => {
    const open = dialogOpen();
    if (open) picker = null;
    if (open === focusable) return;
    focusable = open;
    if (inApp) shell.setFocusable(open).catch(console.error);
  };
  for (const dialog of document.querySelectorAll("dialog")) {
    dialog.addEventListener("close", watchDialogs);
    new MutationObserver(watchDialogs).observe(dialog, { attributeFilter: ["open"] });
  }
  shell.onAlbum(() => {
    world.ducked = false;
    album.open("album");
  });

  // --- El ratón ---
  function point(clientX: number, clientY: number): void {
    mouse = { x: clientX, y: clientY - (innerHeight - H) };
    const caught = world.point(mouse.x, mouse.y - world.drop, performance.now());
    for (const f of caught) {
      const value = Math.max(1, Math.round(f.value * (1 + 0.25 * (world.combo.count - 1))));
      game.earn(value);
      world.note(`+${formatNumber(value)}`, f.x, f.y - 10 + world.drop, "#8a5a00");
    }
  }
  shell.onCursor(point);
  addEventListener("pointermove", (e) => point(e.clientX, e.clientY));
  addEventListener("pointerdown", (e) => {
    if (e.button || (e.target as Element).closest("dialog, .paper")) return;
    point(e.clientX, e.clientY);
    const now = performance.now();
    if (cooling.some(({ rect: [x, y, w, h], until }) => until > now && mouse.x >= x && mouse.x < x + w && mouse.y >= y && mouse.y < y + h)) return;
    const hit = targetAt(hitsOf(stage()), mouse.x, mouse.y);
    if (!hit) return;
    // Los comederos y el puesto se pueden pulsar seguido; lo que desaparece al pulsarlo, no.
    if (!["feeder", "upgrade"].includes(hit.target.type)) cooling.push({ rect: hit.rect, until: now + COOLING_MS });
    use(hit.target, hit.rect);
  });
  addEventListener("contextmenu", (e) => {
    if (!(e.target as Element).closest("textarea")) e.preventDefault();
  });

  function watchPicker(now: number, at: Stage): void {
    const inside = ([x, y, w, h]: Rect, pad = 0) => mouse.x >= x - pad && mouse.x < x + w + pad && mouse.y >= y - pad && mouse.y < y + h + pad;
    if (world.ducked || dialogOpen()) {
      picker = null;
      return;
    }
    const over = game.feeders.findIndex((_, i) => inside(feederRect(at, i)));
    if (over >= 0 && over !== picker?.feeder) picker = { feeder: over, since: now, seen: now };
    else if (picker) {
      if (over >= 0 || (at.picker && inside(pickerRect(at, picker.feeder), 12))) picker.seen = now;
      else if (now - picker.seen > PICKER.close || now - picker.since < PICKER.open) picker = null;
    }
  }

  // --- Dónde se puede hacer clic ---
  let sent = "";
  let sentAt = 0;
  function sendHits(now: number, at: Stage): void {
    if (!inApp || now - sentAt < HITS_EVERY_MS) return;
    const drop = innerHeight - H;
    cooling = cooling.filter((c) => c.until > now);
    const rects: Rect[] = [...hits.map((h) => h.rect), ...solidRects(at), ...cooling.map((c) => c.rect)].map(([x, y, w, h]) => [Math.round(x), Math.round(y + drop), Math.round(w), Math.round(h)]);
    if (at.picker) {
      const [x, y, w, h] = pickerRect(at, at.picker.feeder);
      rects.push([Math.round(x), Math.round(y + drop), Math.round(w), Math.round(h)]);
    }
    for (const element of document.querySelectorAll<HTMLElement>("dialog[open], .paper:not([hidden])")) {
      const { x, y, width, height } = element.getBoundingClientRect();
      if (width) rects.push([Math.floor(x), Math.floor(y), Math.ceil(width) + 1, Math.ceil(height) + 1]);
    }
    const text = JSON.stringify(rects);
    if (text === sent) return;
    sent = text;
    sentAt = now;
    // No hay suelo: todo lo que se puede tocar son recuadros sueltos.
    shell.setHits({ skyline: [], step: 16, rects }).catch(console.error);
  }

  // --- Ausencias ---
  function catchUp(seconds: number): void {
    if (seconds <= 0) return;
    const { visits, feathers, missed } = game.away(seconds, new Date(), rng);
    world.actors = [];
    if (seconds < AWAY_NOTICE_S || !visits) return;
    const unknown = missed.length ? ` ${missed.length === 1 ? "Una que no conoces se fue" : `${missed.length} que no conoces se fueron`} sin foto.` : "";
    away.show(`Mientras no estabas ${visits === 1 ? "vino" : "vinieron"} ${plural(visits, "pájaro", "pájaros")} y dejaron ${plural(feathers, "pluma", "plumas")}.${unknown}`);
  }
  catchUp(awaySeconds(game.savedAt, Date.now()));

  // --- El juego ---
  function advance(dt: number): void {
    for (const event of game.step(dt, env, rng, isHidden() || dialogOpen())) {
      if (event.type === "arrive") world.arrive(event.visit, game.feeders.length);
      else if (event.type === "leave") world.leave(event.visit);
      else if (event.type === "flock" && event.on) world.note("¡Bandada! Pasa el ratón por las plumas", world.layout.width / 2, WIRE - 110, "#1f4e9c", true);
      else if (event.type === "storm" && event.on) world.note("Se viene tormenta", world.layout.width / 2, WIRE - 110, "#1f4e9c", true);
      else if (event.type === "feathers") {
        const actor = event.visit && world.find(event.visit.id);
        // Las plumas caen al llegar a comer, no al aparecer por la orilla.
        if (actor) waiting.push({ id: event.visit!.id, value: event.value });
        else world.shedFromFlock(event.value, "#33415f");
      }
    }
  }
  const waiting: { id: number; value: number }[] = [];
  function dropFeathers(): void {
    for (let i = waiting.length - 1; i >= 0; i--) {
      const { id, value } = waiting[i]!;
      const actor = world.find(id);
      if (actor?.state === "fly") continue;
      if (actor) world.shed(value, actor.x, actor.y, actor.visit.unknown ? "#5a6078" : actor.visit.species.look.wing);
      waiting.splice(i, 1);
    }
  }

  let slow = 0;
  startLoop((dt) => {
    if ((slow += dt) >= 1) {
      slow = 0;
      env = { ...envAt(new Date()), ...pretend };
    }
    advance(dt);
  }, () => album.tick(), (ms) => catchUp(Math.min(ms / 1000, 8 * 3600)));

  // --- El dibujo ---
  const resize = () => world.resize(scene.resize());
  addEventListener("resize", resize);
  resize();
  let last = performance.now();
  function paint(now: number): void {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    world.still = calm.matches;
    world.step(dt, env, game.levels.camara, game.storm > 0, game.flock);
    dropFeathers();
    let current = stage();
    watchPicker(now, current);
    current = stage();
    hits = hitsOf(current);
    hover = dialogOpen() ? null : targetAt(hits, mouse.x, mouse.y);
    document.documentElement.style.cursor = hover ? "pointer" : "default";
    document.documentElement.classList.toggle("ducked", world.ducked);
    document.documentElement.classList.toggle("tall", world.hasSecond);
    scene.draw({ stage: current, hover, card: cardFor(current), tips: tips() });
    sendHits(now, current);
  }
  const near = () => mouse.y > 110 && mouse.y < H + 40 && performance.now() - world.mouse.at < 2500;
  startPainter(paint, () => (world.flying ? FPS.flying : near() || world.lively ? FPS.near : FPS.rest));
  autosave(save, saveAlert);
  if (import.meta.env.DEV) Object.assign(window, { pajaros: { game, world, album, letter, advance, setEnv: (e: Partial<Env>) => (pretend = e) } });
}

start().catch((error) => {
  console.error(error);
  alerts.show("No se pudo iniciar el juego. Ciérralo desde la bandeja y vuelve a abrirlo.");
  shell.onQuitRequested(() => void shell.quit());
});
