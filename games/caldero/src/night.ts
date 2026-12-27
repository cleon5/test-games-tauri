import { POT, SCENE } from "./layout.ts";
import { COL, dim, INK, LIGHTS, mix, type Light } from "./palette.ts";
import { place, put, setLight, slate } from "./sprites.ts";

/** El cielo: una nube de noche, con el borde a festones. */
const CLOUD = new Path2D("M10 478C-6 440 -2 392 14 356C-6 282 30 196 112 168C128 104 216 74 292 98C340 38 452 22 528 62C590 10 724 0 800 42C880 8 998 20 1048 76C1130 54 1218 88 1244 148C1326 140 1400 188 1412 260C1440 312 1442 396 1428 440C1430 456 1428 470 1424 478Z");
const HILLS = new Path2D("M14 440C60 360 150 340 250 366C330 318 470 314 560 364C700 334 830 328 920 360C1010 314 1130 310 1210 358C1290 330 1390 346 1430 440V480H14Z");
const [SKY, FAR] = ["#1b2170", "#232d86"];
/** Lo que tarda la luz en cambiar de color, en segundos y en pasos. */
const FADE = { seconds: 0.7, steps: 8 };
/** En reposo la nube se agacha, para tapar menos pantalla. */
const LOW = 0.62;
const STARS = Array.from({ length: 30 }, (_, i) => ({ x: 90 + ((i * 397) % 1260), y: 84 + ((i * 173) % 200), k: 0.3 + (i % 4) * 0.16 }));
/** Las que parpadean. */
const ALIVE = [[250, 150, 0.9], [440, 110, 0.7], [676, 60, 0.8], [1000, 92, 0.9], [1190, 170, 0.8], [1330, 226, 0.7]] as const;

/** La noche, alumbrada por el caldero. El cielo solo se repinta cuando cambia el color de la luz. */
export function createNight() {
  const c = slate(SCENE.w, 484);
  let [hue, step, open] = [0, FADE.steps, 0];
  let from: Light = LIGHTS[0]!;
  let light = from;
  let painted = "";
  c.canvas.addEventListener("contextrestored", () => (painted = ""));

  function sky(far: string, near: string): void {
    c.clearRect(0, 0, SCENE.w, 484);
    c.save();
    // Un filo claro por fuera: sin él, sobre una ventana oscura no se vería dónde acaba.
    c.lineJoin = "round";
    c.strokeStyle = COL.paper;
    c.lineWidth = 15;
    c.stroke(CLOUD);
    c.fillStyle = SKY;
    c.fill(CLOUD);
    c.save();
    c.clip(CLOUD);
    // La luz va a franjas, sin degradados.
    for (const [rx, ry, fill] of [[640, 372, FAR], [452, 286, far], [300, 196, near]] as const) {
      c.fillStyle = fill;
      c.beginPath();
      c.ellipse(POT.x, POT.y, rx, ry, 0, 0, 7);
      c.fill();
    }
    for (const s of STARS) put(c, "twinkle", s.x, s.y, { k: s.k, a: 0.7 });
    c.fillStyle = dim(COL.hill);
    c.fill(HILLS);
    c.strokeStyle = INK;
    c.lineWidth = 6;
    c.stroke(HILLS);
    c.restore();
    c.strokeStyle = INK;
    c.lineWidth = 7;
    c.stroke(CLOUD);
    c.restore();
  }

  return {
    /** El color que alumbra ahora. */
    get hue(): number {
      return hue;
    },
    /** Alumbra otro color: cambia poco a poco. */
    turn(to: number): void {
      if (to === hue) return;
      [hue, step, from] = [to, 0, light];
    },
    paint(to: CanvasRenderingContext2D, seconds: number, now: number, awake: boolean, calm: boolean): void {
      if (step < FADE.steps) {
        step = calm ? FADE.steps : Math.min(FADE.steps, step + (seconds / FADE.seconds) * FADE.steps);
        const k = Math.floor(step) / FADE.steps;
        const goal = LIGHTS[hue]!;
        // El borde de las cosas cambia de una vez, a la mitad: así las piezas se repintan una vez, y no ocho.
        light = [mix(from[0], goal[0], k), mix(from[1], goal[1], k), k < 0.5 ? from[2] : goal[2], mix(from[3], goal[3], k)];
      }
      if (painted !== light[0]) {
        painted = light[0];
        setLight(light[2]);
        sky(light[0], light[1]);
      }
      open += ((awake ? 1 : 0) - open) * (calm ? 1 : 1 - Math.exp(-seconds * 11));
      const tall = LOW + (1 - LOW) * open;
      place(to, 0, 478 * (1 - tall), 0, 1, tall, () => {
        to.drawImage(c.canvas, 0, 0, SCENE.w, 484);
        if (awake) for (const [x, y, k] of ALIVE) put(to, "twinkle", x, y, { k: k * (0.75 + 0.35 * Math.sin(now * 2.6 + x)) });
      });
    },
    /** El charco de luz bajo el caldero. */
    pool(to: CanvasRenderingContext2D): void {
      to.fillStyle = light[3];
      to.globalAlpha = 0.5;
      to.beginPath();
      to.ellipse(POT.x, 442, 236, 15, 0, 0, 7);
      to.fill();
      to.globalAlpha = 1;
    },
  };
}
