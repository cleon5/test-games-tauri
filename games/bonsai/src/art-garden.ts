import { INK } from "./art-tree.ts";
import { isFullMoon, type Season } from "./balance.ts";
import { seededRandom } from "./random.ts";

type Ctx = CanvasRenderingContext2D;

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export function blend(a: string, b: string, t: number): string {
  const [p, q] = [hex(a), hex(b)];
  return `rgb(${p.map((v, i) => Math.round(v + (q[i]! - v) * t)).join(" ")})`;
}

// --- La isla de musgo, al pie de la pantalla ---

/** Una lengua de musgo que se afina hacia los lados. `floor` es el borde de abajo. */
export function drawIsland(ctx: Ctx, left: number, right: number, floor: number, season: Season | null): void {
  const random = seededRandom(5);
  const [w, top] = [right - left, 13];
  const height = (t: number) => top * Math.min(1, Math.sin(Math.PI * t) * 2.6) ** 0.7;
  const edge = () => {
    ctx.beginPath();
    ctx.moveTo(left, floor + 2);
    const steps = Math.round(w / 15);
    for (let i = 1; i < steps; i++) {
      const [t, u] = [(i - 0.5) / steps, i / steps];
      ctx.quadraticCurveTo(left + w * t, floor - height(t) - 1.5 - random() * 3.5, left + w * u, floor - height(u) + random() * 1.4);
    }
    ctx.lineTo(right, floor + 2);
    ctx.closePath();
  };
  const [dark, light] = season === "invierno" ? ["#9fb4c4", "#f1f6f9"] : season === "otoño" ? ["#6b6a35", "#a59a4a"] : ["#3f6b3c", "#7ba34c"];
  edge();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = light;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = dark;
  for (let x = left; x < right; x += 9 + random() * 16) {
    ctx.beginPath();
    ctx.ellipse(x, floor + 1, 10 + random() * 12, 4 + random() * 4, 0, 0, 6.29);
    ctx.fill();
  }
  ctx.restore();
  // Piedras sueltas y brotes de hierba.
  ctx.lineWidth = 1.2;
  for (let i = 0; i < w / 75; i++) {
    const t = 0.06 + random() * 0.88;
    const [x, y] = [left + w * t, floor - height(t) + 3];
    if (random() < 0.45) {
      ctx.beginPath();
      ctx.ellipse(x, y, 5 + random() * 5, 3 + random() * 2, 0, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = "#8b909b";
      ctx.fill();
      ctx.stroke();
    } else {
      for (let j = -1; j <= 1; j++) {
        ctx.beginPath();
        ctx.moveTo(x + j * 2, y);
        ctx.quadraticCurveTo(x + j * 2.5, y - 4, x + j * 5, y - 7 - random() * 3);
        ctx.stroke();
      }
    }
  }
}

function stone(ctx: Ctx, path: () => void, fill: string, shade = 0.5): void {
  ctx.beginPath();
  path();
  ctx.closePath();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = fill;
  ctx.fill();
  if (!shade) return;
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#1b233340";
  ctx.fillRect(shade * 10, -80, 60, 90);
  ctx.restore();
}

export const LANTERN = { w: 46, h: 62 };

/** El farol de piedra: cuanta más paciencia, más luz. `glow` va de 0 a 1. */
export function drawLantern(ctx: Ctx, x: number, floor: number, glow: number, snow: boolean): void {
  ctx.save();
  ctx.translate(x, floor);
  if (glow > 0) {
    const halo = ctx.createRadialGradient(0, -36, 2, 0, -36, 20 + glow * 26);
    halo.addColorStop(0, `rgb(255 196 84 / ${0.15 + glow * 0.6})`);
    halo.addColorStop(1, "rgb(255 170 60 / 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(-50, -86, 100, 100);
  }
  const body = "#969aa3";
  stone(ctx, () => { ctx.moveTo(-15, 0); ctx.lineTo(-12, -7); ctx.lineTo(12, -7); ctx.lineTo(15, 0); }, body);
  stone(ctx, () => { ctx.moveTo(-6, -7); ctx.quadraticCurveTo(-4.5, -15, -6, -23); ctx.lineTo(6, -23); ctx.quadraticCurveTo(4.5, -15, 6, -7); }, body, 0.1);
  stone(ctx, () => { ctx.moveTo(-13, -28); ctx.lineTo(-9, -23); ctx.lineTo(9, -23); ctx.lineTo(13, -28); }, body);
  stone(ctx, () => { ctx.rect(-10, -43, 20, 15); }, body, 0.6);
  ctx.beginPath();
  ctx.roundRect(-6, -41, 12, 11, 2);
  ctx.fillStyle = blend("#2b3042", "#ffcf63", glow);
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -41);
  ctx.lineTo(0, -30);
  ctx.stroke();
  stone(ctx, () => {
    ctx.moveTo(-21, -43);
    ctx.quadraticCurveTo(-9, -47, -5, -54);
    ctx.lineTo(5, -54);
    ctx.quadraticCurveTo(9, -47, 21, -43);
  }, body);
  stone(ctx, () => { ctx.moveTo(-4, -54); ctx.quadraticCurveTo(-5, -59, 0, -62); ctx.quadraticCurveTo(5, -59, 4, -54); }, body, 0);
  if (snow) {
    ctx.beginPath();
    ctx.moveTo(-19, -44.5);
    ctx.quadraticCurveTo(-8, -51, -5, -56);
    ctx.lineTo(5, -56);
    ctx.quadraticCurveTo(8, -51, 19, -44.5);
    ctx.quadraticCurveTo(0, -48, -19, -44.5);
    ctx.fillStyle = "#f4f8fb";
    ctx.fill();
  }
  ctx.restore();
}

export const BASIN = { w: 58, h: 46 };

/** El cuenco donde se junta la savia. `level` de 0 a 1; `drip`, por dónde va la gota. */
export function drawBasin(ctx: Ctx, x: number, floor: number, level: number, drip: number): void {
  ctx.save();
  ctx.translate(x, floor);
  ctx.strokeStyle = INK;
  // Caño de bambú.
  ctx.lineCap = "round";
  for (const [width, color] of [[8.4, INK], [5.4, "#8aa04a"]] as const) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(25, -3);
    ctx.lineTo(25, -44);
    ctx.moveTo(29, -38);
    ctx.lineTo(4, -33);
    ctx.stroke();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (const y of [-14, -26]) {
    ctx.moveTo(22, y);
    ctx.lineTo(28, y);
  }
  ctx.stroke();
  stone(ctx, () => {
    ctx.moveTo(-25, -17);
    ctx.bezierCurveTo(-27, -6, -20, 0, -15, 0);
    ctx.lineTo(13, 0);
    ctx.bezierCurveTo(19, 0, 24, -7, 22, -17);
  }, "#8b909b", 0.7);
  ctx.beginPath();
  ctx.ellipse(-1.5, -17, 23.5, 5.6, 0, 0, 6.29);
  ctx.fillStyle = "#a9adb6";
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(-1.5, -17, 18.5, 3.9, 0, 0, 6.29);
  ctx.fillStyle = "#3a4152";
  ctx.fill();
  ctx.clip();
  ctx.beginPath();
  ctx.ellipse(-1.5, -13 - 4 * level, 19 * (0.35 + 0.65 * level), 4, 0, 0, 6.29);
  ctx.fillStyle = "#e79a1f";
  if (level > 0.02) ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-6, -14.4 - 4 * level, 7 * level, 1.1, 0, 0, 6.29);
  ctx.fillStyle = "#ffd777";
  ctx.fill();
  ctx.restore();
  if (drip < 1) {
    ctx.beginPath();
    ctx.ellipse(3.5, -30 + 13 * drip * drip, 1.5, 2.2, 0, 0, 6.29);
    ctx.fillStyle = "#f0aa2c";
    ctx.fill();
  }
  ctx.restore();
}

/** Banderola roja: hoy hay concurso y un árbol listo. */
export function drawBanner(ctx: Ctx, x: number, floor: number, wave: number): void {
  ctx.save();
  ctx.translate(x, floor);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -84);
  ctx.moveTo(-2, -82);
  ctx.lineTo(18, -82);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(1, -80);
  ctx.lineTo(17, -80);
  ctx.quadraticCurveTo(17 + wave * 3, -58, 17 + wave * 2, -34);
  ctx.lineTo(1, -34);
  ctx.closePath();
  ctx.fillStyle = "#c8402c";
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Un arbolito blanco por emblema.
  ctx.fillStyle = "#f2f0e6";
  for (const [dx, dy, r] of [[9, -68, 4.6], [6, -61, 3.6], [12.5, -61, 3.6]] as const) {
    ctx.beginPath();
    ctx.ellipse(dx + wave * 0.6, dy, r, r * 0.72, 0, 0, 6.29);
    ctx.fill();
  }
  ctx.fillRect(8.3 + wave * 0.6, -62, 1.8, 13);
  ctx.fillRect(4 + wave * 0.6, -49, 10.5, 3.4);
  ctx.restore();
}

export function drawPetal(ctx: Ctx, x: number, y: number, turn: number, size: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.beginPath();
  ctx.moveTo(-size, 0);
  ctx.quadraticCurveTo(0, -size * 0.95, size, 0);
  ctx.quadraticCurveTo(0, size * 0.6, -size, 0);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 0.6;
  ctx.strokeStyle = "#8f3e5e";
  ctx.stroke();
  ctx.restore();
}

// --- La estampa que se abre al tocar ---

type Sky = [hour: number, top: string, middle: string, low: string];
/** El cielo del reloj. Entre una hora y otra se mezclan. */
const SKY: Sky[] = [
  [0, "#0c1630", "#1c3160", "#41618c"],
  [4.5, "#16234a", "#3b4a7c", "#8b7f9e"],
  [6.5, "#40679a", "#c5a9a6", "#f4bd8c"],
  [9, "#2f77a8", "#8fc1d2", "#e9ecd6"],
  [16, "#2f77a8", "#9cc6cf", "#f0e6c4"],
  [18.5, "#335a90", "#c99a8e", "#f2a468"],
  [20, "#22306a", "#7b4a78", "#dd7557"],
  [21.5, "#101c3f", "#243866", "#4f6690"],
  [24, "#0c1630", "#1c3160", "#41618c"],
];

export function skyAt(hour: number): [string, string, string] {
  const i = Math.max(1, SKY.findIndex(([h]) => h >= hour));
  const [a, b] = [SKY[i - 1]!, SKY[i]!];
  const t = (hour - a[0]) / (b[0] - a[0]);
  return [blend(a[1], b[1], t), blend(a[2], b[2], t), blend(a[3], b[3], t)];
}

function hills(ctx: Ctx, w: number, base: number, rise: number, seed: number, color: string, mist: string): void {
  const random = seededRandom(seed);
  ctx.beginPath();
  ctx.moveTo(0, base + 90);
  ctx.lineTo(0, base - rise * random());
  for (let x = 0; x < w;) {
    const step = 90 + random() * 150;
    const peak = base - rise * (0.35 + random() * 0.65);
    ctx.bezierCurveTo(x + step * 0.35, peak - 6, x + step * 0.6, peak, x + step, base - rise * random() * 0.4);
    x += step;
  }
  ctx.lineTo(w + 200, base + 90);
  ctx.closePath();
  const fade = ctx.createLinearGradient(0, base - rise, 0, base + 24);
  fade.addColorStop(0, color);
  fade.addColorStop(1, mist);
  ctx.fillStyle = fade;
  ctx.fill();
}

/** La luna llena con su halo, que llega a 2,6 radios. */
export function drawFullMoon(ctx: Ctx, x: number, y: number, r: number): void {
  const reach = r * 2.6;
  const halo = ctx.createRadialGradient(x, y, r * 0.8, x, y, reach);
  halo.addColorStop(0, "rgb(255 240 190 / .55)");
  halo.addColorStop(1, "rgb(240 236 214 / 0)");
  ctx.fillStyle = halo;
  ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2);
  const disc = ctx.createLinearGradient(0, y - r, 0, y + r);
  disc.addColorStop(0, "#fffbe6");
  disc.addColorStop(1, "#f0dca0");
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 6.29);
  ctx.fill();
}

/** El sol, rojo de estampa, o la luna menguante. */
function drawSunOrMoon(ctx: Ctx, x: number, y: number, r: number, night: boolean, sky: string): void {
  if (night) {
    const halo = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 1.9);
    halo.addColorStop(0, "rgb(240 236 214 / .3)");
    halo.addColorStop(1, "rgb(240 236 214 / 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
  }
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 6.29);
  ctx.clip();
  const disc = ctx.createLinearGradient(0, y - r, 0, y + r);
  disc.addColorStop(0, night ? "#fffbe6" : "#d8452f");
  disc.addColorStop(1, night ? "#f0dca0" : blend("#ec8a5a", "#f4d6a8", 0.35));
  ctx.fillStyle = disc;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  if (night) {
    // El resto es cielo.
    ctx.fillStyle = sky;
    ctx.beginPath();
    ctx.arc(x - r * 0.42, y - r * 0.12, r * 0.92, 0, 6.29);
    ctx.fill();
  }
  ctx.restore();
}

/** Fondo de la estampa: cielo a la hora que es, astro, montes y suelo. */
export function drawPrint(ctx: Ctx, w: number, h: number, ground: number, sunX: number, now: Date, season: Season | null): void {
  const hour = now.getHours() + now.getMinutes() / 60;
  const [top, middle, low] = skyAt(hour);
  const night = hour < 5.5 || hour >= 20.5;
  const sky = ctx.createLinearGradient(0, 0, 0, ground);
  sky.addColorStop(0, top);
  sky.addColorStop(0.5, middle);
  sky.addColorStop(1, low);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  const random = seededRandom(31);
  if (night) {
    ctx.fillStyle = "#f2f0e6";
    for (let i = 0; i < 70; i++) {
      ctx.globalAlpha = 0.25 + random() * 0.6;
      ctx.fillRect(random() * w, random() * ground * 0.7, 1.6, 1.6);
    }
    ctx.globalAlpha = 1;
  }
  if (isFullMoon(now.getTime())) drawFullMoon(ctx, sunX, 150, 92);
  else drawSunOrMoon(ctx, night ? sunX + 128 : sunX, night ? 86 : 150, night ? 46 : 74, night, blend(hexOf(top), hexOf(middle), 0.4));
  // Franjas de niebla, planas y de puntas redondas, como las recorta la madera.
  ctx.fillStyle = low;
  for (const [mx, my, mw] of [[-40, 222, 330], [250, 246, 300], [610, 214, 270], [820, 238, 330]] as const) {
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.roundRect(mx, my, mw, 13, 7);
    ctx.roundRect(mx + 46, my + 10, mw * 0.7, 10, 5);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const winter = season === "invierno";
  hills(ctx, w, ground - 22, 92, 12, blend(hexOf(middle), winter ? "#dfe8ef" : "#24406b", 0.62), low);
  hills(ctx, w, ground - 2, 52, 4, blend(hexOf(low), winter ? "#c3d3df" : night ? "#17294a" : "#2f5d5a", 0.78), low);
  const soil = ctx.createLinearGradient(0, ground, 0, h);
  const [near, deep] = winter ? ["#eaf1f5", "#a9bccb"] : season === "otoño" ? ["#b39a4c", "#6a5c34"] : ["#7fa552", "#38613f"];
  soil.addColorStop(0, night ? blend(near, "#1b2d50", 0.55) : near);
  soil.addColorStop(1, night ? blend(deep, "#0f1a35", 0.6) : deep);
  ctx.fillStyle = soil;
  ctx.fillRect(0, ground, w, h - ground);
  ctx.fillStyle = INK;
  ctx.fillRect(0, ground - 1, w, 1.6);
  // Veta de la plancha.
  ctx.strokeStyle = "#fff";
  ctx.globalAlpha = 0.045;
  ctx.lineWidth = 1;
  for (let gy = 6; gy < h; gy += 5 + random() * 5) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.bezierCurveTo(w * 0.3, gy + random() * 10 - 5, w * 0.6, gy + random() * 14 - 7, w, gy + random() * 6 - 3);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** `rgb(r g b)` a `#rrggbb`, para volver a mezclar. */
function hexOf(rgb: string): string {
  if (rgb.startsWith("#")) return rgb;
  return `#${rgb.match(/\d+/g)!.map((v) => Number(v).toString(16).padStart(2, "0")).join("")}`;
}

/** Mesa baja de madera, con la tapa en `y`. */
export function drawStand(ctx: Ctx, x: number, y: number, half: number): void {
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.lineJoin = "round";
  ctx.fillStyle = "#4a2c2a";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + side * (half - 6), y + 6);
    ctx.quadraticCurveTo(x + side * (half - 2), y + 22, x + side * (half + 5), y + 30);
    ctx.lineTo(x + side * (half - 12), y + 30);
    ctx.quadraticCurveTo(x + side * (half - 16), y + 18, x + side * (half - 26), y + 8);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.roundRect(x - half - 6, y, half * 2 + 12, 10, 3);
  ctx.stroke();
  ctx.fillStyle = "#6f4136";
  ctx.fill();
  ctx.fillStyle = "#9a6350";
  ctx.fillRect(x - half - 2, y + 1.6, half * 2 + 4, 2.2);
}
