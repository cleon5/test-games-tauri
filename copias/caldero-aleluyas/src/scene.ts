import { $, formatNumber, isHidden, setText } from "@testgames/core";
import { amulet, basket, bolt, broom, cat, FLASK, flask, jar, pot, spoon, wood } from "./art.ts";
import { AMULET_IDS, AMULETS, UPGRADE_IDS, type UpgradeId } from "./balance.ts";
import { INKS, type Ink } from "./brew.ts";
import { createBrewView, spotOf } from "./brew-view.ts";
import { CAT_SPOT, charmSpot, LIQUID, liquidAt, SCENE, type Point } from "./layout.ts";
import { carved, cuts, DEFS, INK, PAPER, put, shape, star, svg } from "./pen.ts";
import { ENOUGH, recipeOf, WITCH_IDS, type EffectId, type Recipe, type WitchId } from "./recipes.ts";
import type { Bottled, Game } from "./sim.ts";
import type { Voice } from "./voice.ts";
import { beard, centellaHands, crown, SHRUNK, vignette, whiskers, WITCHES } from "./witches.ts";

export const OWNER: Record<Ink, WitchId> = { 1: "centella", 2: "retama", 3: "bruma" };
/** Lo que dura un efecto. */
const EFFECT_MS = 20_000;
/** Vaciar el caldero, el vuelo de la botella y volver a llenarse de caldo. */
const DRAIN_MS = 700;
const FLIGHT_MS = 1100;
const REFILL_MS = 350;
const GAIN_MS = 2600;
const BOLT_MS = 420;
/** Lo que tardan en irse volando y volver. */
const COVEN_MS = 5200;
const MESSES = ["¡Hip! Mejunje.", "Sabe a charco. ¡Hip!", "¡Hip! Esto no es nada."];
/** Repintar el líquido: mientras se mueve, de cerca y en reposo. */
const REPAINT_MS = { lively: 60, awake: 200, rest: 600 };

/** El color que más manda en una receta, para su trama. */
export const mainHue = (recipe: Recipe): number => recipe.shares.indexOf(Math.max(...recipe.shares)) + 1;
/** Una fila de estrellas de cuatro puntas gruesas; las que faltan, huecas. */
export const starRow = (stars: number): string => svg(48, 14, [0, 1, 2].map((i) => star(8 + i * 16, 7, 6.4, `fill="${i < stars ? "var(--red)" : "none"}" stroke="${INK}" stroke-width="1.4"`)).join(""), 'class="stars"');

/** La cuchara se inclina con la mano; a la derecha se tumba, para no tapar a Centella. */
const lean = (x: number): number => (x - LIQUID.x) * 0.05 - 40 * Math.max(0, Math.min(1, (x - 740) / 110));

export function createScene(game: Game, voice: Voice, calm: () => boolean) {
  const app = $("app");
  document.body.insertAdjacentHTML("afterbegin", DEFS);
  $("pot").innerHTML = pot();
  $("spoon").innerHTML = spoon();
  $("paper").innerHTML = svg(240, 280, carved(shape("M4 6L58 3L120 6L180 2L236 5L238 90L234 180L238 300H2L6 170L2 80Z", PAPER, 3.5)));
  const view = createBrewView($<HTMLCanvasElement>("liquid"), game.brew);

  const effects: Record<WitchId, EffectId | null> = { retama: null, centella: null, bruma: null };
  const wearing: Partial<Record<WitchId, number>> = {};
  /** A quién le ha dejado bigotes el gato. */
  let clawed: WitchId | null = null;
  let awake = false;
  /** Lo último que se bebió. Al abrir, lo último que se descubrió. */
  const latest = (): Recipe | null => recipeOf([...game.found.keys()].at(-1) ?? "") ?? null;
  let shown = latest();
  let drainedAt = -Infinity;
  let flying: { land: () => void; timer: number } | null = null;
  const spoonAt = spotOf(game.spoon);

  /** Cambia el dibujo de `id` solo si `key` cambió. */
  const drawn = new Map<string, string>();
  function redraw(id: string, key: string, html: () => string): boolean {
    if (drawn.get(id) === key) return false;
    drawn.set(id, key);
    $(id).innerHTML = html();
    return true;
  }

  // --- Las brujas ---
  function drawWitch(id: WitchId): void {
    const { x, y, art } = WITCHES[id];
    const fx = effects[id];
    const whole = (body: string) => svg(SCENE.w, SCENE.h, body);
    // La corona, solo con el sombrero en su sitio.
    const [rules, cats] = [game.boss === id && !fx, clawed === id];
    redraw(id, `${fx} ${game.moon} ${rules} ${cats}`, () => whole(carved(put(x, y, art(fx, game.moon) + (rules ? crown(id) : "") + (cats ? whiskers(id, fx) : "")))));
    if (id === "centella") {
      const hands = () => (fx === "encoge" ? put(0, SHRUNK.y, centellaHands(), ` scale(${SHRUNK.k})`) : centellaHands());
      redraw("hands", `${fx}`, () => whole((fx === "barba" ? `<g class="beard">${carved(put(x, y, beard()))}</g>` : "") + carved(put(x, y, hands()))));
      // Encogida no llega a sostener el frasco: se queda en el borde.
      $("jar-1").classList.toggle("low", fx === "encoge");
    }
    $(id).classList.toggle("floats", fx === "flota");
    $(id).classList.toggle("shakes", fx === "risa");
    if (id === "bruma") $("moon").classList.toggle("low", fx === "reves");
    if (id === "bruma") for (const hung of ["jar-3", "moon"]) $(hung).classList.toggle("floats", fx === "flota");
  }
  function setEffect(id: WitchId, fx: EffectId | null, cats = false): void {
    effects[id] = fx;
    voice.wear(id, fx);
    if (cats) clawed = id;
    else if (clawed === id) clawed = null;
    drawWitch(id);
    if (fx === "cohete" && awake) {
      for (const part of ["centella", "hands", "jar-1"]) {
        $(part).classList.remove("launched", "hop");
        void $(part).offsetWidth;
        $(part).classList.add("launched");
      }
    }
    clearTimeout(wearing[id]);
    if (fx) wearing[id] = window.setTimeout(() => setEffect(id, null), EFFECT_MS);
  }
  function hop(id: WitchId): void {
    $(id).classList.remove("hop", "launched");
    void $(id).offsetWidth;
    $(id).classList.add("hop");
  }

  // --- La mesa ---
  function drawJars(): void {
    for (const ink of INKS) {
      const level = Math.floor(game.jars[ink] + 1e-9);
      redraw(`jar-${ink}`, `${level} ${game.jarMax}`, () => jar(ink, level / game.jarMax));
      $(`jar-${ink}`).classList.toggle("empty", !level);
    }
  }
  function drawRecipe(): void {
    const { recipe, pinned } = game;
    const changed = redraw("recipe", `${recipe.id} ${pinned}`, () => svg(146, 258, carved(`
      <path d="M56 180L40 262H54L70 190ZM92 180L108 262H94L78 190Z" fill="${INK}"/><path d="M8 186H138V202H8Z" fill="${INK}"/>${cuts([[16, 194, 60, 193, 1.8], [70, 195, 128, 194, 1.6]])}
      ${shape("M14 10C50 4 100 4 132 10L136 188C100 182 50 182 10 188Z", PAPER, 4)}
      <path d="M136 188C132 176 130 170 118 168L120 183Z" fill="var(--paper-dark)" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
      ${put(35, 16, flask(recipe.shares, 1, "want"), " scale(.92 .97)")}
      ${pinned ? `<circle cx="24" cy="24" r="8" fill="var(--red)" stroke="${INK}" stroke-width="3"/>` : ""}`)));
    if (changed) $("recipe").setAttribute("aria-label", `Receta: ${game.found.has(recipe.id) ? recipe.name : "sin probar"}`);
  }
  function drawFlask(): void {
    const result = busy() ? null : game.result;
    app.classList.toggle("ready", result !== null);
    document.querySelectorAll(".stud").forEach((s, i) => s.classList.toggle("on", (result?.stars ?? 0) > i));
    // Mientras vuela, la botella que hay que dibujar es la siguiente.
    const [shares, full] = [game.brew.shares(), Math.min(1, game.brew.filled / (ENOUGH + 0.05))];
    redraw("flask", shares.map((s) => s.toFixed(2)).join() + full.toFixed(2), () => svg(84, 170, carved(put(0, 8, flask(shares, full, "have")))));
  }
  const WARES: Record<UpgradeId, (level: number) => string> = { lena: wood, despensa: basket };
  const seen = new Set<UpgradeId>(UPGRADE_IDS.filter((id) => game.levels[id]));
  function drawWares(): void {
    for (const id of UPGRADE_IDS) {
      const [price, level] = [game.price(id), game.levels[id]];
      // La leña, cuando puedes pagarla; la despensa, después de la leña.
      if (game.bottles && game.sparks >= price && (id === "lena" || game.levels.lena)) seen.add(id);
      const element = $(id);
      element.hidden = !seen.has(id);
      if (element.hidden) continue;
      const drawing = element.firstElementChild!;
      const key = String(Math.min(level, 4));
      if (drawn.get(id) !== key) {
        drawn.set(id, key);
        drawing.innerHTML = WARES[id](level);
      }
      setText(element.lastElementChild as HTMLElement, formatNumber(Math.ceil(price)));
      element.classList.toggle("can", game.sparks >= price);
      element.setAttribute("aria-label", `${id === "lena" ? "Leña" : "Despensa"}: ${formatNumber(Math.ceil(price))} destellos`);
    }
  }
  function drawCharms(): void {
    redraw("charms", [...game.amulets].join(), () => AMULET_IDS.map((id, i) => (game.amulets.has(id) ? `<span class="charm" id="charm-${id}" style="left:${charmSpot(i).x - 18}px;top:${charmSpot(i).y}px">${amulet(id, true)}</span>` : "")).join(""));
    const { offer } = game;
    const element = $("amulet");
    // Se ofrece cuando ya casi puedes pagarlo, y ahí se queda.
    if (offer && game.sparks >= offer.price) offered = offer.id;
    element.hidden = !offer || offered !== offer.id;
    if (!offer || element.hidden) return;
    const i = AMULET_IDS.indexOf(offer.id);
    if (drawn.get("amulet") !== offer.id) {
      drawn.set("amulet", offer.id);
      element.firstElementChild!.innerHTML = amulet(offer.id, false);
      Object.assign(element.style, { left: `${charmSpot(i).x - 18}px`, top: `${charmSpot(i).y}px` });
    }
    const price = formatNumber(Math.ceil(offer.price));
    setText(element.lastElementChild as HTMLElement, price);
    element.classList.toggle("can", game.sparks >= offer.price);
    element.setAttribute("aria-label", `${AMULETS[offer.id].name}: ${price} destellos`);
  }
  let offered: string | null = null;
  $("cat").innerHTML = cat();
  Object.assign($("cat").style, { left: `${CAT_SPOT.x}px`, top: `${CAT_SPOT.y}px` });

  function drawSparks(): void {
    setText($("sparks").firstElementChild as HTMLElement, formatNumber(game.sparks));
    const rate = game.production();
    setText($("sparks").lastElementChild as HTMLElement, rate <= 0 ? "destellos" : `destellos, +${rate < 100 ? rate.toFixed(rate < 1 ? 2 : 1).replace(".", ",") : formatNumber(rate)}/s`);
  }

  // --- El pliego ---
  const small = (recipe: Recipe, own: number | undefined): string => svg(32, 62, `${put(4, 2, `<path d="${FLASK}" fill="${own ? `url(#h${mainHue(recipe)})` : PAPER}" stroke="${INK}" stroke-width="7"/><rect x="30" y="4" width="24" height="14" fill="${INK}"/>`, " scale(.29)")}
    ${own ? [0, 1, 2].map((i) => star(6 + i * 10, 56, 4.8, `fill="${i < own ? "var(--red)" : "none"}" stroke="${INK}" stroke-width="1.3"`)).join("") : `<text x="16" y="42" text-anchor="middle" font-size="16" font-weight="700" fill="${INK}">?</text>`}`);
  let onPick = (_: Recipe): void => {};
  let row = 0;
  function drawSheet(): void {
    $("sheet").hidden = !game.bottles;
    $("jar-3").hidden = !game.bottles;
    $("moon").hidden = !game.bottles;
    $("bruma").classList.toggle("growing", game.goal.ready || game.leaderless);
    const recipes = game.open.filter((r) => r.moon === game.moon);
    if (row !== game.moon) {
      row = game.moon;
      $("row").replaceChildren(...recipes.map((recipe) => {
        const button = document.createElement("button");
        button.type = "button";
        button.id = `pick-${recipe.id}`;
        button.addEventListener("click", () => onPick(recipe));
        return button;
      }));
    }
    for (const recipe of recipes) {
      const id = `pick-${recipe.id}`;
      const own = game.found.get(recipe.id);
      if (redraw(id, String(own), () => small(recipe, own))) $(id).setAttribute("aria-label", own ? recipe.name : "Receta sin probar");
      $(id).className = `pick${recipe === game.recipe ? " now" : ""}`;
      $(id).setAttribute("aria-pressed", String(recipe === game.recipe && game.pinned));
    }
  }
  function drawPrint(fresh = false): void {
    const changed = redraw("print", shown?.id ?? "", () => (shown ? vignette(shown.who, shown.effect, mainHue(shown), "print-frame") : svg(212, 126, `<rect x="2" y="2" width="208" height="122" fill="none" stroke="${INK}" stroke-width="2.6" stroke-dasharray="9 6"/>`)));
    if (changed) $("verse").replaceChildren(...(shown ? [shown.verse[0], document.createElement("br"), shown.verse[1]] : ["Aquí se imprime lo que le pase a quien beba."]));
    if (!fresh) return;
    $("print").classList.remove("new");
    void $("print").offsetWidth;
    $("print").classList.add("new");
  }

  // --- Embotellar y beber ---
  const busy = () => performance.now() - drainedAt < DRAIN_MS;
  function level(now: number): number {
    const t = now - drainedAt;
    if (t < DRAIN_MS) return Math.min(0.999, 1 - t / DRAIN_MS);
    const back = t - DRAIN_MS - FLIGHT_MS / 2;
    return back < 0 ? 0 : back < REFILL_MS ? back / REFILL_MS : 1;
  }
  function gain(who: WitchId, text: string): void {
    const label = document.createElement("div");
    label.className = "gain";
    label.textContent = text;
    $("scene").append(label);
    Object.assign(label.style, { left: `${WITCHES[who].x - label.offsetWidth / 2}px`, top: `${WITCHES[who].y + 62}px` });
    setTimeout(() => label.remove(), GAIN_MS);
  }
  /** Una bruja se lo bebe. La partida ya lo tiene apuntado: esto es solo verlo. */
  function drink({ recipe, stars, pays, fresh, lucky, whiskers: cats }: Bottled): void {
    flying?.land();
    const who = recipe?.who ?? WITCH_IDS[Math.floor(Math.random() * 3)]!;
    const art = $("flask").innerHTML.replaceAll("have", "gone");
    const bottle = document.createElement("div");
    const land = () => {
      clearTimeout(flying?.timer);
      flying = null;
      bottle.remove();
      $("flask").classList.remove("away");
      gain(who, `+${formatNumber(Math.max(1, pays))}${lucky ? " ¡Trébol!" : ""}`);
      if (!recipe) {
        hop(who);
        voice.say(who, MESSES[Math.floor(Math.random() * MESSES.length)]!, 3.5);
        return;
      }
      setEffect(who, recipe.effect, cats);
      shown = recipe;
      drawPrint(true);
      if (fresh && game.found.size > 1) voice.say(who === "bruma" ? "retama" : "bruma", `«${recipe.name}», ${["", "una estrella", "dos estrellas", "tres estrellas"][stars]}. Nueva en el pliego.`, 4);
    };
    if (isHidden() || calm()) {
      view.reset();
      return land();
    }
    drainedAt = performance.now();
    bottle.className = "flying";
    bottle.innerHTML = art;
    $("flask").classList.add("away");
    $("scene").append(bottle);
    const [x, y] = WITCHES[who].mouth;
    bottle.animate([
      { transform: "translate(156px, 148px)" },
      { transform: `translate(${(156 + x) / 2 - 42}px, ${Math.min(-70, y - 190)}px) rotate(20deg) scale(.8)`, offset: 0.5 },
      { transform: `translate(${x - 74}px, ${y - 96}px) rotate(100deg) scale(.55)`, offset: 0.85 },
      { transform: `translate(${x - 74}px, ${y - 100}px) rotate(125deg) scale(.55)` },
    ], { delay: DRAIN_MS, duration: FLIGHT_MS, easing: "ease-in-out", fill: "both" });
    // Con un reloj y no al acabar la animación: con la ventana oculta puede no acabar nunca.
    flying = { land, timer: window.setTimeout(land, DRAIN_MS + FLIGHT_MS) };
  }

  /** El rayo cae en un punto del caldero. En reposo no se ve: un destello distrae a quien trabaja. */
  function strike(at: Point): void {
    if (!awake) return;
    const { x, y } = spotOf(at);
    $("bolt").innerHTML = bolt(x, y);
    $("bolt").hidden = false;
    setTimeout(() => ($("bolt").hidden = true), BOLT_MS);
  }
  /** Se van las tres en sus escobas y vuelven. La partida ya ha cambiado: `then` es cuando asoman otra vez. */
  function coven(then: () => void): void {
    for (const id of WITCH_IDS) setEffect(id, null);
    if (isHidden() || calm()) return then();
    app.classList.add("coven");
    const sky = document.createElement("div");
    sky.className = "sky";
    sky.innerHTML = WITCH_IDS.map((id) => broom(put(124, id === "centella" ? 108 : 78, WITCHES[id].art(null, 5), " scale(.52)"))).join("");
    $("scene").append(sky);
    setTimeout(then, COVEN_MS * 0.6);
    setTimeout(() => {
      sky.remove();
      app.classList.remove("coven");
    }, COVEN_MS);
  }

  /** Los ojos siguen lo que se mueve. */
  function look(at: Point | null): void {
    for (const id of ["centella", "bruma"] as const) {
      const { x, y } = WITCHES[id];
      const [dx, dy] = at ? [at.x - x, at.y - y] : [0, 0];
      const far = Math.hypot(dx, dy) || 1;
      const to = at ? `translate(${Math.round((dx / far) * 3.5)}px, ${Math.round((dy / far) * 3)}px)` : "";
      for (const pupil of $(id).querySelectorAll<SVGElement>(".pupil")) if (pupil.style.transform !== to) pupil.style.transform = to;
    }
  }

  let nudged: string | null = null;
  return {
    busy,
    drink,
    hop,
    look,
    gain,
    strike,
    coven,
    /** ¿Va una botella de camino? */
    get serving(): boolean {
      return flying !== null;
    },
    /** Llevan prisa los dibujos: hay algo moviéndose. */
    get lively(): boolean {
      return game.stirring || game.pouring || flying !== null;
    },
    show(recipe: Recipe): void {
      shown = recipe;
      drawPrint();
    },
    set onPick(fn: (recipe: Recipe) => void) {
      onPick = fn;
    },
    setAwake(on: boolean): void {
      awake = on;
    },
    /** Lo que toca tocar, tiembla. */
    nudge(id: string | null): void {
      if (id === nudged) return;
      if (nudged) $(nudged).classList.remove("nudge");
      if (id) $(id).classList.add("nudge");
      nudged = id;
    },
    /** Al volver de una ausencia: lo último que descubrieron. */
    refresh(): void {
      shown = latest();
      drawPrint();
    },
    draw(): void {
      for (const id of WITCH_IDS) drawWitch(id);
      drawJars();
      drawRecipe();
      drawFlask();
      drawWares();
      drawCharms();
      $("cat").hidden = !game.cat.peeking;
      drawSparks();
      drawSheet();
      drawPrint();
    },
    /** Un cuadro. `held` es lo que llevas en la mano, en la mesa; `stirring`, si es la cuchara. */
    paint(now: number, held: Point | null, stirring: boolean, mark: boolean): void {
      const target = spotOf(game.spoon);
      // Sola, la cuchara se mueve a pasos: se suaviza. En tu mano va donde tú.
      const by = stirring ? 1 : 0.4;
      spoonAt.x += (target.x - spoonAt.x) * by;
      spoonAt.y += (target.y - spoonAt.y) * by;
      $("spoon").style.transform = `translate(${spoonAt.x.toFixed(1)}px, ${spoonAt.y.toFixed(1)}px) rotate(${lean(spoonAt.x).toFixed(1)}deg)`;
      const lively = game.stirring || game.pouring;
      view.draw(now, {
        level: level(now),
        broth: game.broth,
        moon: game.moon,
        every: !awake ? REPAINT_MS.rest : lively ? REPAINT_MS.lively : REPAINT_MS.awake,
        aim: held && !stirring && liquidAt(held, 1.1) ? held : null,
        mark,
        lively: awake && !calm(),
      });
    },
  };
}
export type Scene = ReturnType<typeof createScene>;
