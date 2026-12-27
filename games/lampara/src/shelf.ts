import { $, setText } from "@testgames/core";
import { HANGING, hook, jar, THINGS } from "./art.ts";
import { BOOK, FAMILIES, PIGMENT_COLORS, PIGMENT_IDS, PIGMENT_NAMES, PIGMENT_UPGRADE, type Pigment, UPGRADE_IDS, UPGRADES, type UpgradeId } from "./balance.ts";
import { ORDERS } from "./orders.ts";

const SVG = "http://www.w3.org/2000/svg";
const LEAVE_MS = 400;
/** La perilla gira de -135 a 135 grados. */
const TURN = 270;
const TICKET_WORDS: Partial<Record<UpgradeId, string>> = { cera: "Más cera", fino: "Gota fina" };

function button(parent: HTMLElement, className: string, html: string, label: string): HTMLButtonElement {
  const el = document.createElement("button");
  el.type = "button";
  el.className = className;
  el.innerHTML = html;
  el.ariaLabel = label;
  parent.append(el);
  return el;
}

/** Repite la animación de una clase aunque ya la tuviera. */
function replay(el: HTMLElement, className: string): void {
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
}

/** La hoja apoyada en la pared. */
export function createOrderSheet() {
  const sheet = $("order");
  let shown: string | null | undefined;
  return {
    /** Pinta el dibujo con la cera entregada. */
    paint: (css: string) => $("thing").style.setProperty("--ink", css),
    show(name: string | null): void {
      if (name === shown) return;
      shown = name;
      if (name === null) return; // Sigue a la vista, pintada, hasta que se va.
      const { thing, who, words } = ORDERS[name]!;
      setText($("who"), who);
      setText($("words"), words);
      setText($("wanted"), `Pide el color ${name}.`);
      $("thing").innerHTML = THINGS[thing];
      $("thing").style.removeProperty("--ink");
      $("app").style.setProperty("--wanted", BOOK.find((r) => r.name === name)!.color.css);
      sheet.classList.remove("leave");
      replay(sheet, "jump");
      requestAnimationFrame(() => sheet.classList.remove("jump"));
    },
    /** Se despide un poco antes de que llegue el siguiente. */
    leaveIn: (ms: number) => window.setTimeout(() => {
      if (shown === null) sheet.classList.add("leave");
    }, ms - LEAVE_MS),
  };
}

/** Escribe solo si cambia: repetir el mismo valor 10 veces por segundo también gasta. */
function put<K extends "hidden" | "ariaLabel" | "tabIndex" | "ariaValueMax" | "ariaValueNow" | "ariaValueText">(el: HTMLElement, key: K, value: HTMLElement[K]): void {
  if (el[key] !== value) el[key] = value;
}

/** El abanico enseña una familia; el remache pasa a la siguiente. */
export function createFan(onPick: (name: string) => void, onHover: (name: string | null) => void) {
  const names = Object.keys(FAMILIES);
  let family = names[0]!;
  const blades = BOOK.map((recipe, index) => {
    const el = button($("fan"), "blade", `<span><i></i><em>${recipe.name}</em></span>`, recipe.name);
    el.style.setProperty("--turn", `${-50 + (index % 10) * 10.4}deg`);
    el.style.setProperty("--ink", recipe.color.css);
    el.style.setProperty("--on", recipe.color.lab[0] > 0.62 ? "#26272b" : "#fff");
    el.addEventListener("click", () => onPick(recipe.name));
    for (const type of ["pointerenter", "focus"]) el.addEventListener(type, () => onHover(recipe.name));
    for (const type of ["pointerleave", "blur"]) el.addEventListener(type, () => onHover(null));
    return { el, recipe };
  });
  // Una sola parada de Tab; dentro, las flechas.
  $("fan").addEventListener("keydown", (e) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const own = blades.filter(({ recipe }) => recipe.family === family);
    const at = own.findIndex(({ el }) => el === document.activeElement);
    own[(at + step + own.length) % own.length]!.el.focus();
  });
  let state = { found: new Set<string>() as ReadonlySet<string>, order: null as string | null, missing: (_: string): Pigment[] => [] };
  function draw(): void {
    let stop = true;
    for (const { el, recipe: { name, family: home } } of blades) {
      put(el, "hidden", home !== family);
      if (el.hidden) continue;
      const found = state.found.has(name);
      const locked = !found && state.missing(name).length > 0;
      el.classList.toggle("found", found);
      el.classList.toggle("locked", locked);
      el.classList.toggle("wanted", name === state.order);
      put(el, "ariaLabel", `${name}, ${found ? "descubierto" : locked ? "todavía no se puede" : "sin descubrir"}`);
      const focused = $("fan").contains(document.activeElement);
      put(el, "tabIndex", (focused ? el === document.activeElement : stop) ? 0 : -1);
      stop = false;
    }
    const count = blades.filter(({ recipe }) => recipe.family === family && state.found.has(recipe.name)).length;
    setText($("family"), `${family}, ${count} de 10`);
    put($("rivet"), "ariaLabel", `Familia ${family}, ${count} de 10. Cambiar de familia`);
  }
  $("rivet").addEventListener("click", () => {
    family = names[(names.indexOf(family) + 1) % names.length]!;
    draw();
  });
  return {
    update(next: typeof state): void {
      state = next;
      draw();
    },
    /** Abre el abanico por un color recién descubierto. */
    reveal(name: string): void {
      const blade = blades.find(({ recipe }) => recipe.name === name)!;
      family = blade.recipe.family;
      draw();
      replay(blade.el, "new");
    },
  };
}

export function createJars() {
  const jars = PIGMENT_IDS.map((id) => {
    const lock = PIGMENT_UPGRADE[id];
    const el = button($("jars"), "jar", jar(PIGMENT_COLORS[id]!.css, !!lock), PIGMENT_NAMES[id]);
    el.style.left = `${476 + id * 60}px`;
    return { id, lock, el };
  });
  return {
    jars,
    update(owned: (id: Pigment) => boolean, price: (id: UpgradeId) => { text: string; enough: boolean }, fine: boolean): void {
      for (const { id, lock, el } of jars) {
        const closed = !owned(id);
        el.classList.toggle("closed", closed);
        el.classList.toggle("fine", fine);
        if (!lock) continue;
        if (!closed) {
          el.querySelector(".lock")?.remove();
          el.classList.remove("cant");
          put(el, "ariaLabel", PIGMENT_NAMES[id]);
          continue;
        }
        const { text, enough } = price(lock);
        setText(el.querySelector(".price")!, text);
        el.classList.toggle("cant", !enough);
        put(el, "ariaLabel", `Comprar ${PIGMENT_NAMES[id].toLowerCase()} por ${text} de calor`);
      }
    },
  };
}

/** Lo que cuelga de la repisa: las mejoras que no son pigmentos. */
export function createHooks(buy: (id: UpgradeId) => boolean, onHover: (id: UpgradeId | null) => void) {
  const hooks = UPGRADE_IDS.filter((id) => HANGING[id]).map((id, i) => {
    const el = button($("hooks"), "hook", hook(HANGING[id]!, TICKET_WORDS[id] ?? UPGRADES[id].name), UPGRADES[id].name);
    el.style.left = `${98 + i * 102}px`;
    el.addEventListener("click", () => {
      if (buy(id)) replay(el, "bought");
    });
    for (const type of ["pointerenter", "focus"]) el.addEventListener(type, () => onHover(id));
    for (const type of ["pointerleave", "blur"]) el.addEventListener(type, () => onHover(null));
    return { id, el };
  });
  return (level: (id: UpgradeId) => number, price: (id: UpgradeId) => { text: string; enough: boolean } | null): void => {
    for (const { id, el } of hooks) {
      // Las que se compran una vez dejan el gancho y pasan a su sitio.
      put(el, "hidden", UPGRADES[id].max === 1 && level(id) > 0);
      if (el.hidden) continue;
      const cost = price(id);
      setText(el.querySelector(".price")!, cost?.text ?? "al tope");
      el.classList.toggle("cant", !cost?.enough);
      put(el, "ariaLabel", cost ? `Comprar ${UPGRADES[id].name} por ${cost.text} de calor` : `${UPGRADES[id].name}, al máximo`);
    }
  };
}

export function createKnob(set: (stop: number) => void) {
  const knob = $("knob");
  let [stop, stops] = [0, 0];
  const go = (to: number) => {
    const next = Math.min(stops - 1, Math.max(0, to));
    if (next !== stop) set(next);
  };
  const angle = (at: number) => -TURN / 2 + (stops > 1 ? at / (stops - 1) : 0) * TURN;
  knob.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    knob.setPointerCapture(e.pointerId);
    const from = { x: e.clientX, y: e.clientY, stop };
    // De una punta a la otra, 120 píxeles hacia arriba o a la derecha.
    const move = (m: PointerEvent) => go(from.stop + Math.round(((from.y - m.clientY + m.clientX - from.x) / 120) * (stops - 1)));
    knob.addEventListener("pointermove", move);
    knob.addEventListener("lostpointercapture", () => knob.removeEventListener("pointermove", move), { once: true });
  });
  knob.addEventListener("wheel", (e) => go(stop - Math.sign(e.deltaY)), { passive: true });
  knob.addEventListener("keydown", (e) => {
    const to = { ArrowUp: stop + 1, ArrowRight: stop + 1, ArrowDown: stop - 1, ArrowLeft: stop - 1, Home: 0, End: stops - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    go(to);
  });
  return (nextStop: number, nextStops: number, precise: boolean): void => {
    stop = nextStop;
    if (stops !== nextStops) {
      stops = nextStops;
      $("ticks").replaceChildren(...Array.from({ length: stops }, (_, i) => {
        const tick = document.createElementNS(SVG, "path");
        tick.setAttribute("d", "M27 4.500v2");
        tick.setAttribute("transform", `rotate(${angle(i)} 27 28)`);
        return tick;
      }));
    }
    const turn = `rotate(${angle(stop)} 27 28)`;
    if ($("needle").getAttribute("transform") !== turn) $("needle").setAttribute("transform", turn);
    knob.classList.toggle("precise", precise);
    put(knob, "ariaValueMax", String(stops));
    put(knob, "ariaValueNow", String(stop + 1));
    put(knob, "ariaValueText", stops === 3 ? ["Baja", "Media", "Alta"][stop]! : `${stop + 1} de ${stops}`);
  };
}
