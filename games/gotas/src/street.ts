import { GLASS } from "./balance.ts";

const { width: W, height: H } = GLASS;
const RAINBOW = ["#ff5a5a", "#ffa04a", "#ffe45c", "#6fdd8b", "#4fb8ee", "#9a7cf0"];

export function makeCanvas(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d")!;
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** Lo que no se mueve: cielo, casas y acera. */
function paintFar(ctx: CanvasRenderingContext2D): void {
  const box = (x: number, y: number, width: number, height: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  };
  const sky = ctx.createLinearGradient(0, 0, 0, 240);
  sky.addColorStop(0, "#4d6f8e");
  sky.addColorStop(1, "#e0a98a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  for (const [x, y, width] of [[0, 90, 70], [60, 60, 60], [150, 100, 80], [330, 70, 60], [420, 96, 110]] as const) box(x, y, width, 200, "#56687f");
  for (const [x, y, width, wall, trim] of [
    [10, 70, 140, "#a4544a", "#74363a"], [150, 34, 120, "#d0a05a", "#97693a"], [270, 88, 130, "#5e8a86", "#3d605f"], [400, 50, 120, "#b7705f", "#7f463f"],
  ] as const) {
    box(x, y, width, 262 - y, wall);
    box(x - 4, y - 6, width + 8, 9, trim);
  }
  box(0, 262, W, 12, "#5a5560");
  box(0, 274, W, 70, "#3f4756");
  for (let i = 0; i < 6; i++) box(282 + i * 18, 206, 18, 20, i % 2 ? "#f3f1ea" : "#c8402f");
  box(286, 226, 100, 36, "#ffd98a");
  box(334, 226, 4, 36, "#3d605f");
}

/** Columnas de ventanas: esquina, cuántas a lo ancho y a lo alto, y separación. */
const WINDOWS = [[26, 88, 4, 4, 30], [164, 52, 3, 5, 34], [286, 106, 4, 2, 29], [414, 68, 3, 4, 34]] as const;

/** La calle al atardecer que se ve por el cristal, nítida y borrosa. */
export function createStreet() {
  const far = makeCanvas(W, H);
  paintFar(far);
  const sharp = makeCanvas(W, H);
  const soft = makeCanvas(W / 4, H / 4);
  const habits = Array.from({ length: 60 }, () => Math.random());

  function car(x: number, y: number, color: string, way: 1 | -1): void {
    const ctx = sharp;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x - 40, y - 14, 80, 20, 6);
    ctx.roundRect(x - 22, y - 28, 44, 18, 7);
    ctx.fill();
    ctx.fillStyle = "#cfe6ea";
    ctx.fillRect(x - 17, y - 25, 15, 11);
    ctx.fillRect(x + 2, y - 25, 15, 11);
    for (const wheel of [-24, 24]) circle(ctx, x + wheel, y + 7, 8, "#1d2229");
    ctx.fillStyle = "#fff3bf";
    ctx.fillRect(x + way * 37 - 3, y - 9, 6, 7);
    ctx.fillStyle = "#ff5138";
    ctx.fillRect(x - way * 37 - 3, y - 9, 6, 7);
    ctx.fillStyle = "rgb(255 236 170 / .35)";
    ctx.fillRect(x + way * 40 - 7, y + 14, 14, 26);
  }

  function paint(seconds: number, rainbow: boolean): void {
    const ctx = sharp;
    ctx.drawImage(far.canvas, 0, 0);
    if (rainbow) {
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = 11;
      RAINBOW.forEach((color, i) => {
        ctx.strokeStyle = color;
        ctx.beginPath();
        ctx.arc(250, 290, 262 - i * 11, Math.PI, 0);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
    }
    let n = 0;
    for (const [x, y, columns, rows, gap] of WINDOWS) {
      for (let i = 0; i < rows * columns; i++) {
        const lit = habits[n++]! > 0.45 + 0.25 * Math.sin(seconds / 9 + n);
        const [left, top] = [x + (i % columns) * gap, y + Math.floor(i / columns) * 40];
        ctx.fillStyle = lit ? "#ffd27a" : "#3b4a60";
        ctx.fillRect(left, top, 17, 25);
        if (!lit) continue;
        ctx.fillStyle = "#fff0c4";
        ctx.fillRect(left, top, 17, 6);
      }
    }
    ctx.fillStyle = "#26303a";
    ctx.fillRect(136, 128, 5, 146);
    ctx.fillRect(120, 126, 22, 5);
    circle(ctx, 121, 134, 9, "#ffeab0");
    circle(ctx, 121, 134, 32, "rgb(255 225 150 / .2)");
    const stop = Math.floor(seconds / 7) % 2 === 1;
    ctx.fillStyle = "#26303a";
    ctx.fillRect(462, 170, 5, 104);
    ctx.fillRect(454, 140, 21, 42);
    circle(ctx, 464.5, 151, 7, stop ? "#ff4b32" : "#5b2a2a");
    circle(ctx, 464.5, 170, 7, stop ? "#1f4a3a" : "#4fe08f");
    const walker = ((seconds * 16) % 700) - 60;
    const stride = 3 * Math.sin(seconds * 7);
    ctx.fillStyle = "#2b3140";
    ctx.fillRect(walker - 5, 236, 11, 26);
    ctx.fillRect(walker - 5 + stride, 260, 4, 12);
    ctx.fillRect(walker + 2 - stride, 260, 4, 12);
    ctx.fillStyle = "#e8662f";
    ctx.beginPath();
    ctx.arc(walker, 230, 21, Math.PI, 0);
    ctx.fill();
    car(((seconds * 62) % 900) - 120, 296, "#e3ad33", 1);
    car(620 - ((seconds * 48 + 300) % 980), 322, "#2d5aa0", -1);
    soft.filter = "blur(4px)";
    soft.drawImage(sharp.canvas, -4, -4, soft.canvas.width + 8, soft.canvas.height + 8);
    soft.filter = "none";
  }

  return { sharp: sharp.canvas, soft: soft.canvas, paint };
}
