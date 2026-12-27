import { describe, expect, it } from "vitest";
import { HIGH, NARROWEST, WIDEST } from "./balance.ts";
import { DRAWER, inBox, MOUTH, rayRoom, SLEEVE, STAGE, starSize, THING_SPOTS, TICKET, TICKET_SPOTS, toBox, toStage, WINDOW } from "./layout.ts";

type Box = [x: number, y: number, w: number, h: number];
const overlap = (a: Box, b: Box) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
const boxes = (spots: Record<string, Box>) => Object.entries(spots);

describe("medidas", () => {
  it("de la caja a la mesa y vuelta, con el cajón a cualquier ancho", () => {
    for (const width of [NARROWEST, 100, WIDEST]) {
      const there = toStage(12.5, 40, width);
      const back = toBox(there.x, there.y, width);
      expect(back.x).toBeCloseTo(12.5);
      expect(back.y).toBeCloseTo(40);
      // El lado derecho siempre sale por la boca de la funda.
      expect(toStage(width, 0, width).x).toBeCloseTo(MOUTH);
    }
  });
  it("sabe si un punto cae en el cajón", () => {
    const { x, y } = toStage(0, 0, 100);
    expect([inBox(x + 1, y + 1, 100), inBox(x - 1, y + 1, 100), inBox(x + 1, y - 1, 100), inBox(MOUTH + 1, y + 1, 100)]).toEqual([true, false, false, false]);
  });
  it("el cajón más abierto cabe en la ventana, con su tirador", () => {
    const left = STAGE.x + toStage(0, 0, WIDEST).x - DRAWER.border - 30;
    expect(left).toBeGreaterThan(0);
    expect(STAGE.y + toStage(0, HIGH, WIDEST).y + DRAWER.border).toBeLessThan(WINDOW.open[1]);
  });
  it("los rayos no se salen de la ventana", () => {
    for (let x = -50; x < 830; x += 40) {
      for (let y = -90; y < 450; y += 40) {
        for (let a = 0; a < 6.3; a += 0.37) {
          const room = rayRoom(x, y, a);
          const [ex, ey] = [STAGE.x + x + room * Math.cos(a), STAGE.y + y + room * Math.sin(a)];
          expect(room).toBeGreaterThanOrEqual(0);
          if (ex < -0.01 || ey < -0.01 || ex > WINDOW.open[0] + 0.01 || ey > WINDOW.open[1] + 0.01) throw new Error(`${x}, ${y}: ${ex}, ${ey}`);
        }
      }
    }
  });
  it("una estrella crece con su masa", () => {
    expect(starSize(60)).toBeCloseTo(7.6);
    expect(starSize(480)).toBeCloseTo(15.2);
  });
  it("en la mesa nada se pisa, nada tapa la caja y todo cabe", () => {
    const things = boxes(THING_SPOTS);
    const tickets = boxes(Object.fromEntries(Object.entries(TICKET_SPOTS).map(([id, [x, y]]) => [id, [x, y, ...TICKET] as Box])));
    for (const list of [things, tickets]) {
      list.forEach(([a, box], i) => {
        for (const [b, other] of list.slice(i + 1)) if (overlap(box, other)) throw new Error(`${a} pisa ${b}`);
      });
    }
    for (const [id, [x, y, w, h]] of [...things, ...tickets]) {
      if (y < SLEEVE.y + SLEEVE.h) throw new Error(`${id} tapa la caja`);
      if (STAGE.x + x < 0 || STAGE.x + x + w > WINDOW.open[0] || STAGE.y + y + h > WINDOW.open[1]) throw new Error(`${id} no cabe`);
    }
    // Cada etiqueta cuelga cerca de lo suyo.
    for (const [id, [x, , w]] of tickets) {
      const [tx, , tw] = THING_SPOTS[id as keyof typeof THING_SPOTS];
      expect(Math.abs(x + w / 2 - (tx + tw / 2)), id).toBeLessThan(50);
    }
  });
});
