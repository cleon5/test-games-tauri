import { $, formatNumber, setText } from "@testgames/core";
import { drawPetal, drawPrint, drawStand } from "./art-garden.ts";
import { drawTree, POT_SIZE } from "./art-tree.ts";
import {
  BLOOM, BRANCH_S, CONTEST, FERTILIZER, growthSpeed, isFullMoon, MAX_TREES, MOON_BONUS, NEST, POTS, SEASON_HINTS, SEASON_S, SPECIES, SPECIES_IDS,
  WATER_HOURS,
} from "./balance.ts";
import { nameOf } from "./names.ts";
import { family, skeleton } from "./shape.ts";
import type { Garden, Shown, Tree, Ware } from "./sim.ts";
import { lookOf, lookOfShown, type Mote, mote, PETALS, Sprite, stepMotes, treeKey } from "./sprite.ts";

/** Medidas de la estampa. Si no cabe, se encoge entera. */
const W = 1060;
const H = 446;
const GROUND = 318;
const TREE = { x: 545, floor: 386, k: 2.5 };
const BIG = { w: 520, h: 400, soil: 330 };
const REACH = 3.2;

export const decimal = (value: number, digits = 1) => value.toFixed(digits).replace(".", ",");
export const times = (value: number) => `×${decimal(value)}`;
const plural = (n: number, one: string, many: string) => `${formatNumber(n)} ${n === 1 ? one : many}`;
export const minutesText = (seconds: number) => (seconds < 60 ? "menos de 1 min" : `${Math.round(seconds / 60)} min`);
export const yearsText = (years: number) => (years < 0.1 ? "recién plantado" : `${decimal(years)} ${years >= 0.95 && years < 1.05 ? "año" : "años"}`);

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text = ""): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text) e.textContent = text;
  return e;
}

/** La estampa: el jardín de cerca, para podar, comprar, plantar y concursar. */
export function createBench(garden: Garden, { onChange, onLeave, calm }: { onChange: () => void; onLeave: () => void; calm: () => boolean }) {
  const root = $("bench");
  const canvas = $<HTMLCanvasElement>("print");
  const ctx = canvas.getContext("2d")!;
  const [background, sprite] = [new Sprite(), new Sprite()];
  let selected: Tree = garden.trees[0]!;
  let aimed: number | null = null;
  let motes: Mote[] = [];
  let scale = 1;
  let shownPrints = -1;

  // --- Macetas ---
  const pots = $("pots");
  const potButtons = Array.from({ length: MAX_TREES }, (_, i) => {
    const button = element("button", "pot");
    button.type = "button";
    const picture = new Sprite();
    const label = element("small");
    button.append(picture.canvas, label);
    pots.append(button);
    button.addEventListener("click", () => {
      const tree = garden.trees[i];
      $("seeds").hidden = tree !== undefined || !$("seeds").hidden;
      if (tree) select(tree);
      else if (!$("seeds").hidden) {
        const box = button.offsetLeft + pots.offsetLeft;
        $("seeds").style.left = `${Math.min(box, W - 340)}px`;
      }
      draw();
    });
    return { button, picture, label };
  });

  function select(tree: Tree): void {
    selected = tree;
    aim(null);
    $("judges").hidden = true;
  }

  // --- Semillas ---
  const seeds = $("seeds");
  const seedsHelp = element("p");
  seeds.append(seedsHelp);
  const seedRows = SPECIES_IDS.map((id) => {
    const button = element("button", "seed");
    button.type = "button";
    const [name, hint, price] = [element("b", "", SPECIES[id].name), element("small", "", SPECIES[id].hint), element("span", "price")];
    button.append(name, hint, price);
    seeds.append(button);
    button.addEventListener("click", () => {
      if (!garden.species.includes(id)) garden.unlock(id);
      else {
        const tree = garden.plant(id);
        if (tree) {
          select(tree);
          seeds.hidden = true;
        }
      }
      changed();
    });
    return { id, button, price };
  });

  // --- Cobertizo ---
  const WARES: Ware[] = ["abono", "maceta", "riego", "estaciones"];
  const wares = WARES.map((id) => {
    const button = $<HTMLButtonElement>(`ware-${id}`);
    const [name, effect, price] = [element("b"), element("small"), element("span", "price")];
    button.append(name, effect, price);
    button.addEventListener("click", () => {
      if (garden.buy(id, selected)) changed();
    });
    return { id, button, name, effect, price };
  });

  function wareText(id: Ware): [name: string, effect: string] {
    if (id === "abono") return ["Abono", `+${Math.round((FERTILIZER.step - 1) * 100)} % de savia. Llevas ${garden.fertilizer}`];
    if (id === "maceta") {
      const next = POTS[selected.pot + 1];
      return next ? [next.name, `Caben ${next.room} ramas, no ${garden.roomIn(selected)}`] : [POTS[selected.pot]!.name, "La más grande que hay"];
    }
    if (id === "riego") {
      const next = WATER_HOURS[garden.water + 1];
      return ["Riego automático", next ? `Con el juego cerrado crece ${next} h, no ${garden.awayHours}` : `Con el juego cerrado crece ${garden.awayHours} h`];
    }
    const { season } = garden;
    if (!season) return ["Estaciones", "Cada una cambia el jardín"];
    const left = SEASON_S - (garden.seasonT! % SEASON_S);
    return [season[0]!.toUpperCase() + season.slice(1), `${SEASON_HINTS[season]}. Quedan ${left < 5400 ? minutesText(left) : `${Math.round(left / 3600)} h`}`];
  }

  // --- Podar ---
  const cut = $("cut");
  const soil = () => TREE.floor - (POT_SIZE[selected.pot]![2] + (selected.pot === 2 || selected.pot === 3 ? 3 : 0)) * TREE.k;

  /** La rama que hay bajo un punto de la estampa. */
  function limbAt(px: number, py: number): number | null {
    const [x, y] = [(px - TREE.x) / TREE.k, (soil() - py) / TREE.k];
    const { limbs, pads } = garden.skeleton(selected);
    let [best, near] = [null as number | null, REACH];
    for (const { id, points } of limbs) {
      for (let i = 1; i < points.length - 1; i++) {
        const [a, b] = [points[i]!, points[i + 1]!];
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
        const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
        const d = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t);
        if (d < near) [best, near] = [id, d];
      }
    }
    if (best !== null) return best;
    // Si no, la copa: la de arriba del todo es del tronco y no se corta.
    let edge = 1;
    for (const pad of pads) {
      const d = ((x - pad.x) / pad.rx) ** 2 + ((y - pad.y) / pad.ry) ** 2;
      if (d < edge && pad.branch >= 0) [best, edge] = [pad.branch, d];
    }
    return best;
  }

  function aim(id: number | null): void {
    aimed = id;
    cut.hidden = id === null;
    canvas.classList.toggle("aiming", id !== null);
    if (id === null) return;
    const now = garden.judge(selected).form;
    const { verdict, cuttings, branches } = garden.afterCut(selected, id);
    const nest = garden.bird.tree === selected.seed && family(garden.branches(selected), id).has(garden.bird.branch);
    const gain = cuttings ? plural(cuttings, "esqueje", "esquejes") : "brote tierno, sin esqueje";
    setText(cut, `Cortar ${branches === 1 ? "esta rama" : `${branches} ramas`}: ${gain} · forma ${decimal(now)} → ${decimal(verdict.form)}${nest ? " · se irá el pájaro" : ""}`);
  }

  function prune(): void {
    if (aimed === null) return;
    const { pads } = garden.skeleton(selected);
    const gone = family(garden.branches(selected), aimed);
    const color = selected.species === "cerezo" ? PETALS : selected.species === "arce" ? ["#cc3930", "#f78d50"] : ["#4d8a57", "#a3c96f"];
    if (!calm()) {
      for (const pad of pads) {
        if (!gone.has(pad.branch)) continue;
        for (let i = 0; i < 9; i++) motes.push(mote(TREE.x + (pad.x + (Math.random() - 0.5) * pad.rx * 2) * TREE.k, soil() - pad.y * TREE.k, 3.5 + Math.random() * 2, color[i % color.length]!));
      }
    }
    const cuttings = garden.prune(selected, aimed);
    aim(null);
    if (cuttings) say(`+${plural(cuttings, "esqueje", "esquejes")}`);
    changed();
  }

  const inPrint = (e: PointerEvent): [number, number] => {
    const { left, top } = canvas.getBoundingClientRect();
    return [(e.clientX - left) / scale, (e.clientY - top) / scale];
  };
  const pointAt = (e: PointerEvent) => {
    const id = limbAt(...inPrint(e));
    if (id !== aimed) aim(id);
  };
  canvas.addEventListener("pointermove", pointAt);
  canvas.addEventListener("pointerleave", () => aim(null));
  canvas.addEventListener("pointerdown", (e) => {
    seeds.hidden = true;
    if (e.button) return;
    pointAt(e);
    prune();
  });
  canvas.addEventListener("keydown", (e) => {
    const ids = garden.skeleton(selected).limbs.map((l) => l.id);
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (step && ids.length) {
      const at = aimed === null ? (step > 0 ? -1 : 0) : ids.indexOf(aimed);
      aim(ids[(at + step + ids.length) % ids.length]!);
      e.preventDefault();
    } else if (e.key === "Enter") prune();
  });
  $("undo").addEventListener("click", () => {
    garden.undoCut();
    aim(null);
    changed();
  });

  // --- Concurso ---
  const judges = $("judges");
  $("contest").addEventListener("click", () => {
    const { form } = garden.judge(selected);
    const points = garden.pointsFor(selected);
    setText($("judges-text"), `${nameOf(selected.seed)} se presenta con forma ${decimal(form)}, ${garden.branches(selected).length} ramas y ${yearsText(garden.years(selected))}. `
      + `Le darían ${plural(points, "punto", "puntos")}: +${Math.round(points * CONTEST.bonus * 100)} % de savia para siempre. El árbol pasa a la galería y deja su sitio libre.`);
    seeds.hidden = true;
    judges.hidden = false;
    $("judges-yes").focus();
  });
  $("judges-no").addEventListener("click", () => {
    judges.hidden = true;
    $("contest").focus();
  });
  $("judges-yes").addEventListener("click", () => {
    const shown = garden.show(selected, Date.now());
    judges.hidden = true;
    if (!shown) return;
    select(garden.trees[0]!);
    changed();
    openGallery();
  });

  // --- Galería ---
  const gallery = $("gallery");
  function openGallery(): void {
    if (shownPrints !== garden.gallery.length) {
      shownPrints = garden.gallery.length;
      $("prints").replaceChildren(...garden.gallery.map(printOf).reverse());
    }
    setText($("gallery-help"), garden.gallery.length
      ? `${plural(garden.gallery.length, "árbol premiado", "árboles premiados")}. Sus ${plural(garden.points, "punto", "puntos")} dan +${formatNumber(Math.round(garden.points * CONTEST.bonus * 100))} % de savia para siempre.`
      : `Aquí quedan los árboles que lleves a concurso. Hay uno cada día y piden al menos ${CONTEST.branches} ramas.`);
    seeds.hidden = judges.hidden = true;
    gallery.hidden = false;
    $("gallery-close").focus();
  }
  function printOf(tree: Shown): HTMLElement {
    const figure = element("figure");
    const picture = new Sprite().update(String(tree.seed), 190, 178, 95, 150, (c) => drawTree(c, skeleton(tree, 1, tree.leaves), lookOfShown(tree), 1.12));
    const caption = element("figcaption");
    const date = new Date(tree.at).toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" });
    caption.append(element("b", "", nameOf(tree.seed)), element("span", "", `${SPECIES[tree.species].name}, ${yearsText(garden.years(tree))} · forma ${decimal(tree.form)}`), element("span", "", date));
    figure.append(picture, element("span", "stamp", String(tree.points)), caption);
    return figure;
  }
  $("to-gallery").addEventListener("click", openGallery);
  $("gallery-close").addEventListener("click", () => {
    gallery.hidden = true;
    $("to-gallery").focus();
  });
  $("prints").addEventListener("wheel", (e) => ($("prints").scrollLeft += e.deltaY), { passive: true });

  // --- Abrir y cerrar ---
  let saidUntil = 0;
  function say(text: string): void {
    setText($("got"), text);
    $("got").hidden = false;
    // Vuelve a empezar la animación.
    $("got").getAnimations().forEach((a) => (a.currentTime = 0));
    saidUntil = performance.now() + 2600;
  }
  function changed(): void {
    onChange();
    draw();
  }
  $("leave").addEventListener("click", onLeave);
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || root.hidden) return;
    if (!gallery.hidden) gallery.hidden = true;
    else if (!judges.hidden) judges.hidden = true;
    else if (!seeds.hidden) seeds.hidden = true;
    else onLeave();
  });

  function resize(): void {
    scale = Math.min(1, (innerWidth - 20) / (W + 20), (innerHeight - 6) / (H + 20));
    canvas.width = Math.ceil(W * scale * devicePixelRatio);
    canvas.height = Math.ceil(H * scale * devicePixelRatio);
    root.style.setProperty("--scale", String(scale));
    const half = ((W + 20) * scale) / 2;
    root.style.left = `${Math.max(10 + half, Math.min(innerWidth - 10 - half, garden.place * innerWidth))}px`;
  }

  // --- Textos ---
  function draw(): void {
    if (root.hidden) return;
    const now = Date.now();
    if (!garden.trees.includes(selected)) select(garden.trees[0]!);
    setText($("savia"), formatNumber(garden.savia));
    setText($("rate"), `+${formatNumber(garden.rate(now) * 60)} por minuto`);
    setText($("patience"), `Paciencia ${times(garden.patience)}, parada`);
    setText($("cuttings"), garden.cuttings ? plural(garden.cuttings, "esqueje", "esquejes") : "Sin esquejes: poda una rama");
    const luck = [
      isFullMoon(now) && `Luna llena: savia ×${MOON_BONUS}`,
      garden.bird.tree !== null && `Hay un nido: savia ${times(NEST.bonus)}`,
      garden.trees.some((t) => t.blooming) && `Cerezo en flor: da ×${BLOOM.bonus}`,
    ].filter(Boolean).join(" · ");
    setText($("luck"), luck);
    if (performance.now() > saidUntil) $("got").hidden = true;
    // Comparten sitio: lo que acaba de pasar va primero.
    $("luck").hidden = !luck || !$("got").hidden;

    const count = garden.branches(selected).length;
    const { form, advice } = garden.judge(selected);
    setText($("tree-name"), nameOf(selected.seed));
    setText($("tree-facts"), `${SPECIES[selected.species].name}, ${yearsText(garden.years(selected))}`);
    setText($("tree-form"), `Forma ${decimal(form)} de 10. ${advice}`);
    const wait = (BRANCH_S - selected.branchT) / (growthSpeed(garden.patience) * SPECIES[selected.species].growth * (garden.season === "primavera" ? 1.5 : 1));
    setText($("tree-next"), count >= garden.roomIn(selected)
      ? `${count} ramas: no caben más en la maceta`
      : `${count} de ${garden.roomIn(selected)} ramas. Otra en ${minutesText(wait)}`);
    const contest = $<HTMLButtonElement>("contest");
    contest.disabled = !garden.canShow(selected, now);
    setText($("contest-why"), !garden.contestToday(now) ? "Mañana hay otro concurso" : count < CONTEST.branches ? `Piden ${CONTEST.branches} ramas` : `Le darían ${plural(garden.pointsFor(selected), "punto", "puntos")}`);

    potButtons.forEach(({ button, picture, label }, i) => {
      const tree = garden.trees[i];
      button.hidden = i > garden.trees.length;
      button.classList.toggle("empty", !tree);
      button.setAttribute("aria-pressed", String(tree === selected));
      if (button.hidden) return;
      if (tree) {
        const look = lookOf(garden, tree);
        picture.update(treeKey(tree, look), 58, 70, 29, 58, (c) => drawTree(c, garden.skeleton(tree), look, 0.44));
        button.setAttribute("aria-label", `${nameOf(tree.seed)}, ${SPECIES[tree.species].name}`);
        setText(label, "");
      } else {
        picture.update("empty", 58, 70, 29, 58, (c) => {
          c.setLineDash([4, 4]);
          c.strokeStyle = "#f2f0e6";
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(-16, -27);
          c.lineTo(-12, -11);
          c.lineTo(12, -11);
          c.lineTo(16, -27);
          c.closePath();
          c.stroke();
          c.setLineDash([]);
          c.beginPath();
          c.moveTo(0, -50);
          c.lineTo(0, -34);
          c.moveTo(-8, -42);
          c.lineTo(8, -42);
          c.stroke();
        });
        button.setAttribute("aria-label", "Plantar un esqueje");
        setText(label, "Plantar");
      }
    });
    if (!seeds.hidden) {
      const price = garden.plantPrice;
      if (price === null) seeds.hidden = true;
      setText(seedsHelp, garden.cuttings ? "Elige qué plantar" : "Para plantar hace falta un esqueje: poda una rama");
      for (const { id, button, price: tag } of seedRows) {
        const known = garden.species.includes(id);
        setText(tag, known ? `${formatNumber(price ?? 0)} y 1 esqueje` : `Conseguirlo: ${formatNumber(SPECIES[id].price)}`);
        button.disabled = known ? garden.cuttings < 1 || garden.savia < (price ?? 0) : garden.savia < SPECIES[id].price;
      }
    }

    for (const { id, button, name, effect, price } of wares) {
      const cost = garden.price(id, selected);
      const [title, text] = wareText(id);
      setText(name, title);
      setText(effect, text);
      setText(price, cost === null ? "" : formatNumber(cost));
      price.hidden = cost === null;
      button.disabled = cost === null || garden.savia < cost;
      button.classList.toggle("owned", cost === null);
      button.style.setProperty("--progress", String(cost === null ? 0 : Math.min(1, garden.savia / cost)));
    }
    setText($("fame"), garden.points ? `+${formatNumber(Math.round(garden.points * CONTEST.bonus * 100))} % de savia` : "vacía");
    $("undo").hidden = !garden.canUndo;
  }

  /** El dibujo de fondo y el árbol grande. */
  function paint(now: number, dt: number): void {
    if (root.hidden) return;
    const date = new Date();
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.drawImage(background.update(`${Math.floor(date.getTime() / 300_000)}/${garden.season}`, W, H, 0, 0, (c) => drawPrint(c, W, H, GROUND, TREE.x, date, garden.season)), 0, 0, W, H);
    drawStand(ctx, TREE.x, TREE.floor, POT_SIZE[selected.pot]![1] * TREE.k + 16);
    const look = lookOf(garden, selected);
    if (aimed !== null) look.marked = family(garden.branches(selected), aimed);
    const image = sprite.update(`${treeKey(selected, look)}/${aimed}`, BIG.w, BIG.h, BIG.w / 2, BIG.soil, (c) => drawTree(c, garden.skeleton(selected), look, TREE.k));
    ctx.drawImage(image, TREE.x - BIG.w / 2, soil() - BIG.soil, BIG.w, BIG.h);
    if (selected.blooming && !calm() && Math.random() < dt * 6) {
      const pads = garden.skeleton(selected).pads;
      const pad = pads[Math.floor(Math.random() * pads.length)]!;
      motes.push(mote(TREE.x + pad.x * TREE.k, soil() - pad.y * TREE.k, 4 + Math.random() * 2, PETALS[Math.floor(Math.random() * 3)]!));
    }
    stepMotes(motes, dt, now);
    motes = motes.filter((m) => m.y < H - 10 - m.size * 6);
    for (const m of motes) drawPetal(ctx, m.x, m.y, m.turn, m.size, m.color);
  }

  return {
    resize, draw, paint, say,
    isOpen: () => !root.hidden,
    lively: () => motes.length > 0,
    open(tree?: Tree): void {
      if (tree) select(tree);
      root.hidden = false;
      resize();
      draw();
      root.focus({ preventScroll: true });
    },
    close(): void {
      for (const id of ["gallery", "judges", "seeds"]) $(id).hidden = true;
      aim(null);
      motes = [];
      root.hidden = true;
    },
  };
}
