/** Hoja de contactos para revisar el dibujo; solo al desarrollar (`/lamina.html`, con `?z=2` para ampliar y `?p=1` para la escena). */
import { paintItem } from "../src/art-item.ts";
import { agent, bundle, celebrity, coin, fluff, HOLE, keeper, machine, post, routeSign, stallBack, stallFront, tin, vortex, ware } from "../src/art-scene.ts";
import { patch } from "../src/pen.ts";
import { UPGRADE_IDS, WORLDS } from "../src/worlds.ts";
const canvas = document.getElementById("c") as HTMLCanvasElement;
const query = new URLSearchParams(location.search);
const zoom = Number(query.get("z") ?? 1);
const [w, h] = [1400, 400];
canvas.width = w * zoom * devicePixelRatio; canvas.height = h * zoom * devicePixelRatio;
canvas.style.width = `${w * zoom}px`;
const c = canvas.getContext("2d")!;
c.scale(zoom * devicePixelRatio, zoom * devicePixelRatio);
const at = (x: number, y: number, paint: () => void) => { c.save(); c.translate(x, y); paint(); c.restore(); };
if (!query.get("p")) WORLDS.forEach((def, row) => {
  for (let i = 0; i < 24; i++) at(40 + i * 56, 18 + row * 96, () => paintItem(c, def.id, Math.floor(i / 4), (Number(query.get("s") ?? 0) + i * 5) % def.looks[Math.floor(i / 4)]!, i % 4 === 3 ? def.set.size : 1));
});
else {
  WORLDS.forEach((def, i) => {
    for (const second of [0, 1]) at(40 + i * 150 + second * 72, 80, () => { patch(c, (p) => machine(p, def.id, !!second)); c.translate(0, HOLE.y); vortex(c, def.id); });
    at(660 + i * 100, 75, () => patch(c, (p) => tin(p, def.id, 14)));
    for (let k = 0; k < 4; k++) coin(c, def.id, 1060 + k * 22, 20 + i * 20, 7, k);
  });
  [0, 1, 2].forEach((i) => {
    at(90 + i * 165, 230, () => { patch(c, (p) => stallBack(p, 152, i)); c.translate(0, -46); patch(c, (p) => keeper(p, i)); c.translate(0, 46); patch(c, (p) => stallFront(p, 152, i, true)); });
    if (i) at(500 + i * 165, 230, () => { patch(c, (p) => stallBack(p, 152, i)); patch(c, (p) => stallFront(p, 152, i, false)); });
  });
  for (let i = 0; i < 5; i++) at(940 + i * 36, 220, () => { fluff(c, i); c.translate(14, 6); patch(c, (p) => bundle(p, i), { edge: 1.6 }); });
  for (const i of [0, 1]) at(1180 + i * 56, 225, () => patch(c, (p) => agent(p, i), { edge: 1.8 }));
  ["piegrande", "flamenco", "cenicienta", "ciempies"].forEach((id, i) => at(80 + i * 110, 380, () => patch(c, (p) => celebrity(p, id))));
  UPGRADE_IDS.forEach((id, i) => at(520 + i * 60, 330, () => ware(c, id, "calcetines")));
  at(920, 380, () => patch(c, (p) => post(p, 128)));
  at(925, 270, () => patch(c, (p) => routeSign(p, "CALLE", true)));
  at(925, 296, () => patch(c, (p) => routeSign(p, "DUCTO", false)));
}
