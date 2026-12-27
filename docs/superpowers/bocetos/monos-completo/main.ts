import { head } from "../../../../games/monos/src/art-monkey.ts";
import { shop } from "../../../../games/monos/src/art-shop.ts";
import { FLOOR, H, PLACES, TOP, UNIT } from "../../../../games/monos/src/layout.ts";
import { createScene, short, type Target } from "./escena.ts";
import { Juego, WARES, type Id, type Task } from "./juego.ts";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const stage = $("pantalla"), canvas = $<HTMLCanvasElement>("franja"), book = $<HTMLDialogElement>("libro");
const scene = createScene(canvas);
let game = new Juego(false), hover: Target | null = null;

/** En una ventana más estrecha que cualquier pantalla de PC, todo encoge a la vez. */
let shrink = 1;
function resize() {
  shrink = Math.min(1, innerWidth / 1180);
  Object.assign(stage.style, { width: `${innerWidth / shrink}px`, height: `${innerHeight / shrink}px`, transform: shrink < 1 ? `scale(${shrink})` : "" });
  game.view.width = scene.resize(stage.clientWidth);
}
addEventListener("resize", resize);

// --- Ratón ---
type Press = { type: "monkey"; index: number; moved: boolean } | { type: "banana"; moved: boolean } | { type: "rope" | "bell" | "bucket" };
let press: Press | null = null, from = { x: 0, y: 0 }, track: { at: number; x: number; y: number }[] = [];
const place = (e: PointerEvent) => { const box = stage.getBoundingClientRect(); return { x: (e.clientX - box.left) / UNIT / shrink, y: H - (box.bottom - e.clientY) / UNIT / shrink - game.view.drop }; };
const speed = () => { const now = performance.now(), recent = track.filter((p) => p.at > now - 90), [a, b] = [recent[0], recent.at(-1)]; if (!a || !b || a === b) return [0, 0] as const; const dt = Math.max(0.016, (now - a.at) / 1000); return [(b.x - a.x) / dt, (b.y - a.y) / dt] as const; };

function aim() {
  const { x, y } = game.view.mouse;
  hover = press || book.open ? null : scene.targetAt(game, x, y);
  // Donde no hay dibujo, el clic es para la ventana de abajo.
  canvas.style.pointerEvents = press || hover ? "auto" : "none";
  const grab = hover && ["monkey", "bananas", "bucket"].includes(hover.type), plain = !hover || ["trunk", "ink", "mango"].includes(hover.type);
  canvas.style.cursor = press ? "grabbing" : grab ? "grab" : plain ? "default" : "pointer";
}
addEventListener("pointermove", (e) => {
  const { x, y } = place(e);
  game.view.point(x, y);
  if (press) {
    track.push({ at: performance.now(), x, y });
    const far = Math.hypot(x - from.x, y - from.y) > 3;
    if (press.type === "monkey" && !press.moved && far) { press.moved = true; game.view.busy = true; game.leave(press.index); game.world.grab(press.index); }
    else if (press.type === "banana") { press.moved ||= far; game.carry = { x, y }; }
    else if (press.type === "rope") game.rope = Math.max(0, Math.min(16, y - from.y));
    else if (press.type === "bell") game.pull = Math.max(0, Math.min(9, y - from.y));
    else if (press.type === "bucket" && game.bucket) { const { from: a, to: b } = game.zone(); game.bucket.x = Math.max(a - 20, Math.min(b + 10, x)); }
  }
  aim();
});
function down(e: PointerEvent) {
  if (e.button) return;
  e.preventDefault();
  const { x, y } = place(e), { view, world } = game;
  view.point(x, y);
  const target = scene.targetAt(game, x, y);
  if (!target) return;
  from = { x, y };
  track = [];
  const start = (next: Press) => { press = next; canvas.setPointerCapture(e.pointerId); };
  if (target.type === "raise") view.duck(false);
  else if (target.type === "bubble") game.catch(target.bubble, false);
  else if (target.type === "gap") game.drop(target.gap);
  else if (target.type === "keep") game.keep();
  else if (target.type === "ware") game.buy(target.id);
  else if (target.type === "ink") game.buy("tinta");
  else if (target.type === "book") openBook();
  else if (target.type === "home") view.scroll(-1e9, world.monkeys.length);
  else if (target.type === "left") view.scroll(-view.width / 2, world.monkeys.length);
  else if (target.type === "right") view.scroll(view.width / 2, world.monkeys.length);
  else if (target.type === "mango") game.say("Hace falta una torre", x, TOP - 20, "#f7c9bb");
  else if (target.type === "monkey") start({ type: "monkey", index: target.monkey.index, moved: false });
  else if (target.type === "bananas") { if (!game.bananas) game.say("Sin plátanos", x, y + 20, "#f7c9bb"); else { start({ type: "banana", moved: false }); game.carry = { x, y }; } }
  else if (target.type === "rope" || target.type === "bell") start({ type: target.type });
  else if (target.type === "bucket") { start({ type: "bucket" }); game.view.busy = true; if (game.bucket) game.bucket.held = true; }
  aim();
}
canvas.addEventListener("pointerdown", down);
// Con el dedo no hay movimiento previo: el toque cae en la ventana de abajo y se decide aquí.
stage.addEventListener("pointerdown", (e) => {
  if (e.target === canvas || (e.target as Element).closest("#ayuda")) return;
  const { x, y } = place(e);
  game.view.point(x, y);
  aim();
  if (hover) down(e);
}, true);
function duck() { game.rope = 0; game.view.duck(true); game.world.sendAway(); game.order = null; game.cloud = game.bucket = null; game.task("baja"); }
function release() {
  if (!press) return;
  const now = press, [vx, vy] = speed();
  press = null;
  game.view.busy = false;
  if (now.type === "monkey") {
    const monkey = game.world.monkeys[now.index];
    if (!now.moved) { if (monkey) game.poke(monkey); } else if (game.world.held !== null) game.release(vx, vy);
  } else if (now.type === "banana") { const at = game.carry; game.carry = null; if (at) game.throwBanana(at.x, at.y, vx, vy, !now.moved); }
  else if (now.type === "rope") { game.rope = 12; setTimeout(duck, 120); }
  else if (now.type === "bell") { game.pull = 6; setTimeout(() => (game.pull = 0), 140); game.bell(from.x); }
  else if (game.bucket) game.bucket.held = false;
  aim();
}
addEventListener("pointerup", release);
addEventListener("pointercancel", release);
addEventListener("blur", release);
canvas.addEventListener("wheel", (e) => game.view.scroll((e.deltaY || e.deltaX) * 0.9, game.world.monkeys.length), { passive: true });

// --- El libro ---
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = "") => { const el = document.createElement(tag); el.className = cls; el.textContent = text; return el; };
let spread = 0;
/** Un dibujo de la app en su propio lienzo. */
function picture(w: number, h: number, size: number, paint: (c: CanvasRenderingContext2D) => void) {
  const el = make("canvas"), px = devicePixelRatio * size;
  el.width = Math.ceil(w * px); el.height = Math.ceil(h * px);
  el.style.width = `${w * size}px`; el.style.height = `${h * size}px`;
  const c = el.getContext("2d")!;
  c.scale(px, px);
  paint(c);
  return el;
}
function drawBook() {
  const phrases = $("frases"), crew = $("plantilla"), wares = $("catalogo"), shelf = $("estante");
  phrases.replaceChildren(...(game.kept.length ? [...game.kept].reverse().slice(0, 7).map(({ text, words }) => {
    const li = make("li");
    // Lo que escribieron los monos va a máquina.
    const at = words.map((w) => ({ w, i: text.toLowerCase().indexOf(w.toLowerCase()) })).filter((x) => x.i >= 0).sort((a, b) => a.i - b.i);
    let end = 0;
    for (const { w, i } of at) { if (i < end) continue; li.append(text.slice(end, i), make("b", "", text.slice(i, i + w.length))); end = i + w.length; }
    li.append(text.slice(end));
    return li;
  }) : [make("p", "nada", "Completa una frase, toca la campanilla y guárdala. Aparecerá aquí.")]));
  crew.replaceChildren(...game.world.monkeys.slice(0, 12).map((m) => {
    const box = make("label"), input = make("input");
    input.value = game.nameOf(m.index);
    input.maxLength = 12;
    input.spellcheck = false;
    input.setAttribute("aria-label", `Nombre del mono ${m.index + 1}`);
    input.addEventListener("input", () => { if (input.value.trim()) { game.names[m.index] = input.value.trim(); game.task("nombre"); } });
    box.append(picture(34, 31, 1.75, (c) => { c.translate(17, 18.4); head(c, m.index, [0, 0.1], "normal", false); }), input, make("small", "", game.job === m.index ? "En la tetera" : game.tower && (game.tower.up.includes(m.index) || game.tower.base === m.index) ? "En la torre" : "Escribe"));
    return box;
  }));
  $("tinta").textContent = `${short(game.ink)} de tinta`;
  wares.replaceChildren(...(Object.keys(WARES) as Id[]).map((id) => {
    const { x, w } = PLACES[id], b = make("button"), price = game.cost(id);
    b.type = "button";
    if (game.ink < price) b.setAttribute("aria-disabled", "true");
    b.append(picture(w + 8, 52, 1.5, (c) => { c.beginPath(); c.rect(0, 0, w + 8, 52); c.clip(); c.translate(4 - x, 51 - FLOOR); shop(c, FLOOR, 0, game.level.escritura + 1, false); }), make("strong", "", `${WARES[id].name} ${game.level[id]}`), make("small", "", WARES[id].effect), make("em", "", short(price)));
    b.addEventListener("click", () => { game.buy(id); drawBook(); });
    return b;
  }));
  const colors = ["#e2a93f", "#35607f", "#e58a6d", "#3f6b3d", "#b7a3cf"], titles = ["Prohibido saber después de las diez", "Hay que comer antes de leer", "Dos caballeros por el precio de uno", "El rey ha muerto leyendo", "Aquí yace un zoquete"];
  shelf.replaceChildren(...(game.start ? [make("p", "nada", "Aquí quedarán los libros que publiques.")] : titles.map((title, i) => { const el = make("span", "", title); el.style.background = colors[i]!; el.style.color = i === 1 || i === 3 ? "#fff1cf" : "#2b1613"; el.style.height = `${196 + ((i * 37) % 30)}px`; return el; })));
}
function turn(to: number) {
  spread = to;
  document.querySelectorAll<HTMLElement>("[data-hoja]").forEach((el) => (el.hidden = Number(el.dataset.hoja) !== to));
  document.querySelectorAll<HTMLElement>("[data-cinta]").forEach((el) => el.setAttribute("aria-pressed", String(Number(el.dataset.cinta) === to)));
  book.classList.remove("pasa", "vuelve");
  void book.offsetWidth;
  book.classList.add(to ? "pasa" : "vuelve");
  drawBook();
}
function openBook() { release(); game.view.covered = true; book.showModal(); turn(spread); book.classList.remove("pasa", "vuelve"); }
book.addEventListener("close", () => (game.view.covered = false));
$("cerrar").addEventListener("click", () => book.close());
document.querySelectorAll<HTMLElement>("[data-cinta]").forEach((el) => el.addEventListener("click", () => turn(Number(el.dataset.cinta))));
book.addEventListener("keydown", (e) => { if ((e.target as Element).tagName === "INPUT") return; if (e.key === "ArrowRight" && !spread) turn(1); if (e.key === "ArrowLeft" && spread) turn(0); });
book.addEventListener("click", (e) => { if (e.target === book) book.close(); });

// --- La página de alrededor ---
const tick = (task: Task) => document.querySelector(`[data-tarea="${task}"]`)?.classList.add("hecha");
function restart(start: boolean) {
  const done = game.done;
  game = new Juego(start);
  game.done = done;
  game.onTask = tick;
  resize();
  $("nueva").textContent = start ? "Volver a la partida avanzada" : "Empezar de cero, con un mono";
}
game.onTask = tick;
$("nueva").addEventListener("click", () => restart(!game.start));
/** Los botones traen la visita ya, aunque haya otra. */
function clear() { game.wake = 7; game.world.parrot = null; game.order = null; game.cloud = game.bucket = null; }
$("traer-nube").addEventListener("click", () => { game.view.duck(false); clear(); game.callCloud(); });
$("traer-lora").addEventListener("click", () => { game.view.duck(false); clear(); game.callParrot(); });
$("fondo").addEventListener("click", () => { const dark = document.body.classList.toggle("oscuro"); $("fondo").textContent = dark ? "Fondo claro" : "Fondo oscuro"; });
$("plegar").addEventListener("click", () => { const shut = $("ayuda").classList.toggle("plegada"); $("plegar").textContent = shut ? "Qué probar" : "Ocultar"; $("plegar").setAttribute("aria-expanded", String(!shut)); });
if (innerHeight < 700) $("plegar").click();

resize();
let last = performance.now();
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.step(dt, scene.busy(game));
  const held = game.world.held;
  if (held !== null) game.world.dragTo(game.view.mouse.x + game.view.cam, game.view.mouse.y);
  aim();
  scene.draw(now, game, hover);
  requestAnimationFrame(frame);
}
void document.fonts.ready.then(() => requestAnimationFrame(frame));
Object.assign(window, { boceto: { get game() { return game; }, get hover() { return hover; }, places: () => scene.places(game),
  /** Para probar: adelanta el juego sin esperar. */
  corre(seconds: number) { for (let t = 0; t < seconds; t += 1 / 60) { game.step(1 / 60, scene.busy(game)); if (game.world.held !== null) game.world.dragTo(game.view.mouse.x + game.view.cam, game.view.mouse.y); } aim(); }, restart, openBook, UNIT, H } });
