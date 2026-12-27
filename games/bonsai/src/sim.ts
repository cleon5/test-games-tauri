import {
  afterTouch, BLOOM, BRANCH_S, BRANCH_YIELD, CONTEST, contestPoints, cuttingsFrom, FERTILIZER, fertilizerPrice, growthSpeed,
  isFullMoon, LEAF_S, LEAF_YIELD, LEAVES_PER_BRANCH, MAX_TREES, MOON_BONUS, NEST, PATIENCE, PLANT_PRICES, POTS, type Season,
  SEASON_S, SEASONS, SEASONS_PRICE, SPECIES, SPECIES_IDS, type Species, WATER_HOURS, WATER_PRICES, YEAR_S,
} from "./balance.ts";
import { branchesOf, type Branch, family, judge, type Plan, skeleton, type Skeleton, type Verdict } from "./shape.ts";

export interface Tree extends Plan {
  species: Species;
  /** Posición en `POTS`. */
  pot: number;
  leaves: number;
  /** Segundos hacia la próxima hoja y la próxima rama. */
  leafT: number;
  branchT: number;
  age: number;
  /** Segundos hacia la próxima floración; en flor, los que le quedan. */
  bloomT: number;
  blooming: boolean;
}

/** Un árbol presentado a concurso. Ya no crece. */
export interface Shown extends Plan {
  species: Species;
  pot: number;
  leaves: number;
  age: number;
  form: number;
  points: number;
  at: number;
}

/** El pájaro: cuándo viene o, si `tree` es una semilla, dónde anida y cuánto se queda. */
export interface Bird { t: number; tree: number | null; branch: number }

export type Ware = "abono" | "maceta" | "riego" | "estaciones";

const MAX_STEP_S = 10;

export class Garden {
  savia = 0;
  /** Lo que se junta en el cuenco hasta que alguien toque el jardín. */
  bowl = 0;
  patience = 1;
  open = false;
  cuttings = 0;
  fertilizer = 0;
  water = 0;
  species: Species[] = ["olmo"];
  /** Segundos desde que hay estaciones, o `null` si no las hay. */
  seasonT: number | null = null;
  trees: Tree[] = [];
  points = 0;
  gallery: Shown[] = [];
  /** Día del último concurso. */
  contestDay = "";
  bird: Bird;
  /** Dónde está el jardín a lo ancho de la pantalla, de 0 a 1. */
  place = 0.86;
  savedAt: number | null = null;

  private readonly random: () => number;
  private readonly shapes = new WeakMap<Tree, { key: string; branches: Branch[] }>();
  private undo: { tree: Tree; copy: Tree; cuttings: number; bird: Bird } | null = null;

  constructor(random: () => number, data?: unknown) {
    this.random = random;
    this.bird = { t: this.birdWait(), tree: null, branch: 0 };
    if (data === undefined) this.trees.push(this.seedling("olmo"));
    else this.restore(data);
  }

  private birdWait = () => NEST.every[0] + this.random() * (NEST.every[1] - NEST.every[0]);

  private seedling(species: Species): Tree {
    return {
      seed: Math.floor(this.random() * 2 ** 31), species, pot: 0, born: 1, cuts: [],
      leaves: 3, leafT: 0, branchT: 0, age: 0, bloomT: 0, blooming: false,
    };
  }

  // --- Formas ---
  branches(tree: Tree): Branch[] {
    const key = `${tree.born}/${tree.cuts.length}`;
    let known = this.shapes.get(tree);
    if (known?.key !== key) this.shapes.set(tree, (known = { key, branches: branchesOf(tree) }));
    return known.branches;
  }
  skeleton = (tree: Tree): Skeleton => skeleton(tree, Math.min(1, tree.branchT / BRANCH_S), tree.leaves, this.branches(tree));
  judge = (tree: Tree): Verdict => judge(this.skeleton(tree));
  /** Cómo quedaría tras un corte, sin hacerlo. */
  afterCut(tree: Tree, id: number): { verdict: Verdict; cuttings: number; branches: number } {
    const branches = this.branches(tree);
    const gone = family(branches, id);
    const left = branches.filter((b) => !gone.has(b.id));
    const leaves = tree.leaves * (left.length + 1) / (branches.length + 1);
    return {
      verdict: judge(skeleton(tree, Math.min(1, tree.branchT / BRANCH_S), leaves, left)),
      // Un brote tierno no prende.
      cuttings: id === tree.born - 1 && tree.branchT < BRANCH_S ? 0 : cuttingsFrom(gone.size),
      branches: gone.size,
    };
  }

  // --- Lo que da ---
  get season(): Season | null {
    return this.seasonT === null ? null : SEASONS[Math.floor(this.seasonT / SEASON_S) % 4]!;
  }
  years = (tree: { age: number }) => tree.age / YEAR_S;
  roomIn = (tree: Tree) => POTS[tree.pot]!.room;

  private yieldOf(tree: Tree): number {
    let rate = (tree.leaves * LEAF_YIELD + this.branches(tree).length * BRANCH_YIELD) * SPECIES[tree.species].yield;
    if (tree.blooming) rate *= BLOOM.bonus;
    if (tree.species === "arce" && this.season === "otoño") rate *= 3;
    return rate / 60;
  }
  /** Savia por segundo sin contar la paciencia. */
  baseRate(now: number): number {
    let rate = this.trees.reduce((sum, tree) => sum + this.yieldOf(tree), 0);
    rate *= FERTILIZER.step ** this.fertilizer * (1 + this.points * CONTEST.bonus);
    if (this.bird.tree !== null) rate *= NEST.bonus;
    if (this.season === "verano") rate *= 1.25;
    return isFullMoon(now) ? rate * MOON_BONUS : rate;
  }
  rate = (now: number) => this.baseRate(now) * this.patience;

  // --- El tiempo ---
  /** `now` es la hora del reloj al empezar. */
  advance(seconds: number, now: number): void {
    for (let left = seconds; left > 1e-9; left -= MAX_STEP_S) {
      this.step(Math.min(left, MAX_STEP_S), now + (seconds - left) * 1000);
    }
  }

  private step(dt: number, now: number): void {
    // Con el jardín abierto la paciencia no sube y la savia va directa a la mano.
    const made = this.rate(now) * dt;
    if (this.open) this.savia += made;
    else {
      this.bowl += made;
      const speed = this.season === "invierno" ? 2 : 1;
      this.patience = Math.min(PATIENCE.max, this.patience + (PATIENCE.perMinute / 60) * speed * dt);
    }
    if (this.seasonT !== null) this.seasonT += dt;
    const growth = dt * growthSpeed(this.patience) * (this.season === "primavera" ? 1.5 : 1);
    for (const tree of this.trees) this.grow(tree, growth * SPECIES[tree.species].growth, dt);
    this.stepBird(dt);
  }

  private grow(tree: Tree, growth: number, dt: number): void {
    tree.age += dt;
    tree.leafT += growth;
    const full = () => (this.branches(tree).length + 1) * LEAVES_PER_BRANCH;
    while (tree.leafT >= LEAF_S) {
      tree.leafT -= LEAF_S;
      if (tree.leaves < full()) tree.leaves++;
    }
    tree.branchT += growth;
    if (tree.branchT >= BRANCH_S) {
      const room = this.branches(tree).length < this.roomIn(tree);
      // Sin sitio en la maceta, la rama espera a punto de brotar.
      tree.branchT = room ? tree.branchT - BRANCH_S : BRANCH_S;
      if (room) tree.born++;
    }
    if (tree.species !== "cerezo") return;
    if (tree.blooming) {
      tree.bloomT -= dt;
      if (tree.bloomT <= 0) [tree.blooming, tree.bloomT] = [false, 0];
    } else if ((tree.bloomT += dt) >= BLOOM.every) [tree.blooming, tree.bloomT] = [true, BLOOM.lasts];
  }

  private stepBird(dt: number): void {
    this.bird.t -= dt;
    if (this.bird.t > 0) return;
    if (this.bird.tree !== null) return this.birdLeaves();
    const homes = this.trees.filter((tree) => this.branches(tree).length >= NEST.branches);
    const home = homes[Math.floor(this.random() * homes.length)];
    if (!home) return this.birdLeaves();
    // Mejor una rama hecha que un brote.
    const branches = this.branches(home).slice(0, -1);
    this.bird = { t: NEST.lasts, tree: home.seed, branch: branches[Math.floor(this.random() * branches.length)]!.id };
  }
  private birdLeaves(): void {
    this.bird = { t: this.birdWait(), tree: null, branch: 0 };
  }

  // --- Tocar ---
  /** Abre el jardín: cobra el cuenco y parte la paciencia. */
  touch(): number {
    if (this.open) return 0;
    const got = this.bowl;
    this.savia += got;
    this.bowl = 0;
    this.patience = afterTouch(this.patience);
    this.open = true;
    return got;
  }
  leave(): void {
    this.open = false;
    this.undo = null;
  }

  prune(tree: Tree, id: number): number {
    const branches = this.branches(tree);
    if (!branches.some((b) => b.id === id)) return 0;
    this.undo = { tree, copy: structuredClone(tree), cuttings: this.cuttings, bird: { ...this.bird } };
    const { cuttings } = this.afterCut(tree, id);
    const gone = family(branches, id);
    if (gone.has(tree.born - 1)) tree.branchT = Math.min(tree.branchT, BRANCH_S * 0.99);
    tree.leaves = Math.round(tree.leaves * (branches.length + 1 - gone.size) / (branches.length + 1));
    tree.cuts.push([id, tree.born]);
    this.cuttings += cuttings;
    if (this.bird.tree === tree.seed && gone.has(this.bird.branch)) this.birdLeaves();
    return cuttings;
  }
  get canUndo(): boolean {
    return this.undo !== null;
  }
  undoCut(): void {
    if (!this.undo) return;
    const { tree, copy, cuttings, bird } = this.undo;
    Object.assign(tree, copy);
    this.cuttings = cuttings;
    this.bird = bird;
    this.undo = null;
  }

  // --- Compras ---
  price(ware: Ware, tree: Tree): number | null {
    if (ware === "abono") return fertilizerPrice(this.fertilizer);
    if (ware === "maceta") return POTS[tree.pot + 1]?.price ?? null;
    if (ware === "riego") return WATER_PRICES[this.water] ?? null;
    return this.seasonT === null ? SEASONS_PRICE : null;
  }
  private pay(price: number | null): boolean {
    if (price === null || this.savia < price) return false;
    this.savia -= price;
    this.undo = null;
    return true;
  }
  buy(ware: Ware, tree: Tree): boolean {
    if (!this.pay(this.price(ware, tree))) return false;
    if (ware === "abono") this.fertilizer++;
    else if (ware === "maceta") tree.pot++;
    else if (ware === "riego") this.water++;
    else this.seasonT = 0;
    return true;
  }
  unlock(species: Species): boolean {
    if (this.species.includes(species) || !this.pay(SPECIES[species].price)) return false;
    this.species.push(species);
    return true;
  }
  get plantPrice(): number | null {
    return this.trees.length < MAX_TREES ? PLANT_PRICES[this.trees.length]! : null;
  }
  plant(species: Species): Tree | null {
    if (!this.species.includes(species) || this.cuttings < 1 || !this.pay(this.plantPrice)) return null;
    this.cuttings--;
    const tree = this.seedling(species);
    this.trees.push(tree);
    return tree;
  }
  get awayHours(): number {
    return WATER_HOURS[this.water]!;
  }

  // --- Concurso ---
  contestToday = (now: number) => this.contestDay !== new Date(now).toDateString();
  pointsFor = (tree: Tree) => contestPoints(this.judge(tree).form, this.branches(tree).length, this.years(tree));
  canShow = (tree: Tree, now: number) => this.contestToday(now) && this.branches(tree).length >= CONTEST.branches;
  /** El árbol se va a la galería y deja puntos para siempre. */
  show(tree: Tree, now: number): Shown | null {
    if (!this.canShow(tree, now)) return null;
    const { seed, born, cuts, species, pot, leaves, age } = tree;
    const shown: Shown = { seed, born, cuts, species, pot, leaves, age, form: this.judge(tree).form, points: this.pointsFor(tree), at: now };
    this.gallery.push(shown);
    this.points += shown.points;
    this.contestDay = new Date(now).toDateString();
    this.undo = null;
    if (this.bird.tree === tree.seed) this.birdLeaves();
    this.trees = this.trees.filter((t) => t !== tree);
    // Nunca te quedas sin jardín.
    if (!this.trees.length) this.trees.push(this.seedling("olmo"));
    return shown;
  }

  // --- Partida ---
  toSave(now: number) {
    const { savia, bowl, patience, cuttings, fertilizer, water, species, seasonT, trees, points, gallery, contestDay, bird, place } = this;
    return { savia, bowl, patience, cuttings, fertilizer, water, species, seasonT, trees, points, gallery, contestDay, bird, place, savedAt: now };
  }

  private restore(data: unknown): void {
    const d = record(data);
    this.savia = number(d.savia);
    this.bowl = number(d.bowl);
    this.patience = number(d.patience, 1, PATIENCE.max);
    this.cuttings = whole(d.cuttings);
    this.fertilizer = whole(d.fertilizer);
    this.water = whole(d.water, WATER_PRICES.length);
    this.species = list(d.species).map(speciesOf);
    this.seasonT = d.seasonT === null ? null : number(d.seasonT);
    this.trees = list(d.trees).map((v) => {
      const t = record(v);
      return { ...planOf(t), leafT: number(t.leafT), branchT: number(t.branchT, 0, BRANCH_S), bloomT: number(t.bloomT), blooming: t.blooming === true };
    });
    if (!this.trees.length || this.trees.length > MAX_TREES || !this.species.length) throw new Error("El jardín no tiene árboles válidos");
    this.points = whole(d.points);
    this.gallery = list(d.gallery).map((v) => {
      const t = record(v);
      return { ...planOf(t), form: number(t.form, 0, 10), points: whole(t.points), at: number(t.at) };
    });
    if (typeof d.contestDay !== "string") throw new Error("El día del concurso no es válido");
    this.contestDay = d.contestDay;
    const bird = record(d.bird);
    const home = this.trees.find((t) => t.seed === bird.tree);
    this.bird = { t: number(bird.t), tree: home ? home.seed : null, branch: whole(bird.branch) };
    if (home && !this.branches(home).some((b) => b.id === this.bird.branch)) this.birdLeaves();
    this.place = number(d.place, 0, 1);
    this.savedAt = number(d.savedAt);
  }
}

function record(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null) throw new Error("Falta un dato de la partida");
  return value as Record<string, unknown>;
}
function list(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new Error("Falta una lista de la partida");
  return value;
}
function number(value: unknown, min = 0, max = Infinity): number {
  if (typeof value !== "number" || !(value >= min && value <= max)) throw new Error(`Número fuera de sitio: ${String(value)}`);
  return value;
}
function whole(value: unknown, max = Infinity): number {
  if (!Number.isInteger(value)) throw new Error(`No es un número entero: ${String(value)}`);
  return number(value, 0, max);
}
function speciesOf(value: unknown): Species {
  const found = SPECIES_IDS.find((id) => id === value);
  if (!found) throw new Error(`No conozco la especie ${String(value)}`);
  return found;
}
function planOf(t: Record<string, unknown>) {
  return {
    seed: whole(t.seed),
    born: whole(t.born),
    cuts: list(t.cuts).map((c): [number, number] => {
      const [branch, at] = list(c);
      return [whole(branch), whole(at)];
    }),
    species: speciesOf(t.species),
    pot: whole(t.pot, POTS.length - 1),
    leaves: whole(t.leaves),
    age: number(t.age),
  };
}
