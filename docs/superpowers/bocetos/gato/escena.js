/* ================================================================== Muebles */
const ROOM = {
  salon: { top: "#3fc4b8", topD: C.teal, front: C.teal, frontD: C.tealD, leg: C.org, legD: C.orgD },
  cocina: { top: "#fff3c9", topD: "#f3dc98", front: C.yel, frontD: C.yelD, leg: "#ffffff", legD: "#c9d6e6" },
  biblioteca: { top: "#c4763a", topD: "#a45c28", front: "#8f4a22", frontD: "#6b3216", leg: "#8f4a22", legD: "#6b3216" },
};
const PIG = 240, PEN = { x: 306, y: -164 }, BOX = { x: 990, w: 272, top: -86 }, VAN = 1338, DOCK = 957, BOOK = { x: 957, y: -166 };
const boxX = (i) => BOX.x + 34 + i * 51;
/** Los sitios del rascador para los gatos que no juegan. */
const PERCH = [[134, -66], [52, -134], [140, -204], [64, -9]];
const catY = (level) => BOARDS[level].y - 18;
/** `d` va de 2 (al fondo) a 0 (al borde) y un poco más allá. */
const baseY = (d, level) => BOARDS[level].y - 1 - d * 10;

function plank(c, b, k, thick = 16) {
  vol(c, `M${b.x0 + 18} ${b.y - 36}H${b.x1 - 18}L${b.x1} ${b.y}H${b.x0}Z`, k.topD, k.top, -8, -7, null, 3.4);
  vol(c, box(b.x0 - 3, b.y - 1, b.x1 - b.x0 + 6, thick, 5), k.frontD, k.front, 0, -5, null, 3.4);
}
function paintShelf(c, room, high) {
  const k = ROOM[room], b = BOARDS[high ? 1 : 0];
  if (high) {
    for (const x of [b.x0 + 14, b.x1 - 14]) vol(c, box(x - 7, b.y + 8, 14, 146, 5), k.legD, k.leg, -4, 0);
    plank(c, b, k, 15); return;
  }
  for (const x of [b.x0 + 28, b.x1 - 28]) {
    if (room === "salon") { vol(c, `M${x - 11} ${b.y + 8}H${x + 11}L${x + 7}-52Q${x + 15}-40 ${x + 7}-28L${x + 9} 0H${x - 9}L${x - 7}-28Q${x - 15}-40 ${x - 7}-52Z`, k.legD, k.leg, -5, 0); line(c, `M${x - 9}-52H${x + 9}M${x - 9}-28H${x + 9}`, 2.8); }
    if (room === "cocina") { vol(c, box(x - 13, b.y + 8, 26, 164, 5), k.legD, k.leg, -6, 0); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? C.teal : "#fff"; c.fillRect(x - 10, b.y + 26 + i * 22, 20, 20); } }
    if (room === "biblioteca") for (let i = 0; i < 9; i++) { const s = [3, -4, 5, -2, 0, 4, -5, 2, -3][i], w = [21, 24, 20, 25, 22, 19, 24, 21, 25][i]; vol(c, box(x - w + s, -17.500 - i * 17.500, 2 * w, 17.500, 4), [C.redD, C.bluD, C.grnD, C.purD][i % 4], [C.red, C.blu, C.grn, C.pur][i % 4], -4, -4, null, 2.8); line(c, `M${x - w + s + 8} ${-15 - i * 17.500}v12`, 3, C.yel); }
  }
  if (room === "cocina") { // Cacharros colgados, por detrás de lo que cae
    line(c, "M420-150H840", 5); line(c, "M420-150H840", 2, "#c9d6e6");
    for (const [x, d] of [[470, "s"], [545, "c"], [720, "s"], [790, "c"]]) { wire(c, `M${x}-150v26`, "#c9d6e6", 4, 5); if (d === "s") vol(c, `M${x - 26}-126H${x + 26}Q${x + 24}-98 ${x}-98Q${x - 24}-98 ${x - 26}-126Z`, "#c94a18", C.org, -5, -4); else vol(c, el(x, -112, 13, 16), "#aebccf", "#e9f0f8", -4, -4); }
  }
  plank(c, b, k);
  if (room === "salon") { // Puntilla
    const n = 20, w = (b.x1 - b.x0 - 8) / n; let d = `M${b.x0 + 4} ${b.y + 12}`;
    for (let i = 0; i < n; i++) d += `q${w / 2} ${i % 2 ? 22 : 32} ${w} 0`;
    ot(c, d + "Z", "#fff", 2.8); for (let i = 0; i < n; i++) oval(c, b.x0 + 4 + w * (i + 0.5), b.y + 18, 2.6, 2.6, "#a9c4ea");
  }
  if (room === "biblioteca") for (let i = 0; i < 11; i++) ot(c, `M${b.x0 + 34 + i * 53} ${b.y + 7}l9-5l9 5l-9 5Z`, C.yel, 2);
}
function drawShelf(c, g, shake) {
  const room = houseOf(g).id;
  c.save(); c.translate(0, shake);
  stamp(c, `alta ${room} ${g.up.alta}`, 600, -392, 350, 224, (k) => { if (g.up.alta) paintShelf(k, room, true); });
  stamp(c, `repisa ${room}`, 306, -224, 650, 236, (k) => paintShelf(k, room, false));
  c.restore();
}

/** Una cosa y lo que lleve encima. La torre se bambolea más cuanto más alta. */
function drawPile(c, o, x, y, k, tilt, mood, lx, ly, now, faceK = 1) {
  const list = stackOf(o); c.save(); c.translate(x, y); c.scale(k, k); c.rotate(tilt);
  list.forEach((q, n) => {
    if (n) { c.translate(3 * Math.sin(q.uid * 5), -ITEMS[list[n - 1].id].h * 0.92); c.rotate((calm ? 0 : 0.035 * n * Math.sin(now * 2.3 + q.uid)) + tilt * 0.5); }
    const f = FACE[q.id]; drawItem(c, q.id); drawFace(c, f[0], f[1], f[2] * faceK, mood === "calma" && ripe(q) >= 1 ? "oro" : mood, lx, ly, now);
    if (q.bonus > 1) { c.save(); c.translate(20, -10); c.rotate(0.3); stamp(c, "tirita", -14, -9, 28, 18, (c) => { ot(c, box(-10, -4, 20, 8, 4), "#ffd9b0", 2); oval(c, 0, 0, 1.6, 1.6, "#d99a68"); }, 0.6, 1.4); c.restore(); }
  });
  c.restore();
}
/** Etiqueta con lo que pagaría ahora; se llena de amarillo según se dora. */
function drawTag(c, g, i, o, shake, pop) {
  const all = stackOf(o), s = short(worth(g, o)), k = all.reduce((t, q) => t + ripe(q), 0) / all.length, w = Math.max(40, s.length * 11 + 18), level = k >= 1 ? 1 : Math.floor(k * 20) / 20;
  c.save(); c.translate(slotX(i), BOARDS[levelOf(i)].y + 24 + shake); c.rotate(Math.sin(o.uid * 7) * 0.05); c.scale(1 + 0.35 * pop, 1 + 0.35 * pop);
  stamp(c, `etiqueta ${w} ${level} ${o.cosy}`, -62, -20, 124, 40, (c) => {
    const d = `M${-w / 2 + 7}-12H${w / 2 - 7}L${w / 2}-5V13H${-w / 2}V-5Z`;
    fill(c, d, "#fff"); c.save(); c.clip(P(d)); c.fillStyle = k >= 1 ? C.yel : o.cosy ? "#ffc0d0" : "#ffe9a8"; c.fillRect(-w / 2, -13, w * level, 28); c.restore(); line(c, d, 2.6);
  }, 0.8, 2.4);
  text(c, s, 0, 2, 17); c.restore();
}

function drawPig(c, amount, bump) {
  c.save(); c.translate(PIG, 0); c.scale(1 + 0.07 * bump, 1 - 0.09 * bump);
  stamp(c, "hucha", -84, -120, 170, 128, (c) => {
    wire(c, "M-58-50C-74-46-78-64-66-64C-58-64-62-52-72-54", C.pnk, 4, 5);
    for (const x of [-34, 26]) vol(c, box(x - 10, -22, 22, 22, 6), C.pnkD, C.pnk, -4, 0);
    vol(c, "M-60-52C-58-88-30-98 0-97C14-97 26-93 34-88C40-100 54-104 60-99C56-92 55-84 58-76C62-71 64-64 65-60H72Q77-46 71-34H62C56-22 40-12 24-9C10-6-14-6-30-9C-50-14-61-30-60-52Z", C.pnkD, C.pnk, -7, -6);
    ot(c, box(64, -61, 13, 28, 6), "#ffc7d3"); oval(c, 71, -52, 2, 3.6, INK); oval(c, 71, -42, 2, 3.6, INK);
    oval(c, 45, -66, 8, 9, "#fff"); ring(c, 45, -66, 8, 9, 2.6); oval(c, 47.500, -65, 3.4, 4, INK); line(c, "M-16-96H14", 7);
  });
  text(c, short(amount), -6, -50, amount > 99999 ? 24 : 32, "#fff", 9, INK, 900);
  c.restore();
}

function drawTree(c) {
  stamp(c, "rascador", -10, -232, 214, 240, (c) => {
    vol(c, box(82, -212, 24, 206, 6), "#c79a63", "#f0cf9b", -6, 0, (c) => { for (let i = 0; i < 17; i++) line(c, `M80 ${-204 + i * 12}l28 6`, 2.4, "#c79a63"); });
    vol(c, box(14, -11, 168, 11, 5), C.purD, C.pur, 0, -4);
    for (const [x, y] of PERCH.slice(0, 3)) { vol(c, box(x - 46, y, 92, 13, 6), C.purD, C.pur, 0, -4);}
  });
}

function drawBox(c, g, hover, held) {
  const ids = houseOf(g).items, key = "caja " + g.moves + ids.map((id) => [g.seen >= cost(g, ITEMS[id].price) * 0.5, g.money >= cost(g, ITEMS[id].price), hover === id, held === id].map(Number).join("")).join("");
  const { x, w, top } = BOX;
  stamp(c, key, x - 40, -176, w + 80, 186, (c) => {
    vol(c, `M${x + 8} ${top - 16}H${x + w - 8}L${x + w} ${top}H${x}Z`, "#7d4a22", "#7d4a22", 0, 0);
    ids.forEach((id, i) => {
      if (held === id) return;
      const seen = g.seen >= cost(g, ITEMS[id].price) * 0.5, can = g.money >= cost(g, ITEMS[id].price);
      c.save(); c.translate(boxX(i), top + ITEMS[id].h * 0.78 * 0.3 - (hover === id && can ? 12 : 0)); c.rotate([-0.08, 0.06, -0.04, 0.07, -0.05][i]); c.scale(0.78, 0.78);
      if (seen) { drawRaw(c, id); const f = FACE[id]; if (can) drawFace(c, f[0], f[1], f[2], hover === id ? "nervio" : "calma"); else { c.globalAlpha = 0.5; drawShade(c, id, "#7d4a22"); } } else drawShade(c, id);
      c.restore();
    });
    vol(c, `M${x} ${top}H${x + w}L${x + w - 8} 0H${x + 8}Z`, C.woodD, C.wood, -8, -5);
    vol(c, `M${x} ${top}L${x - 24} ${top + 26}L${x + 2} ${top + 32}Z`, C.woodD, C.woodD, 0, 0); vol(c, `M${x + w} ${top}L${x + w + 24} ${top + 26}L${x + w - 2} ${top + 32}Z`, C.woodD, C.woodD, 0, 0);
    c.save(); c.translate(x + w / 2, -23); c.rotate(-0.03); text(c, "FRÁGIL", 0, 0, 34, "#a65a26", 0, CREMA, 900); c.restore();
    ids.forEach((id, i) => {
      const can = g.money >= cost(g, ITEMS[id].price), s = short(cost(g, ITEMS[id].price)), tw = Math.max(32, s.length * 10 + 12);
      c.save(); c.translate(boxX(i), top + 19); c.rotate(i % 2 ? 0.05 : -0.05); ot(c, box(-tw / 2, -12, tw, 24, 6), can ? "#fff" : "#dfa86c", 2.8); text(c, s, 0, 1.500, 16, can ? INK : "#7d4a22"); c.restore();
    });
  });
}

function drawPen(c, l, a) {
  wire(c, `M${BOARDS[0].x0} ${PEN.y}H${PEN.x}`, "#c9d6e6", 3, 5);
  c.save(); c.translate(PEN.x, PEN.y); c.rotate(a);
  stamp(c, "láser", -20, -24, 40, 92, (c) => { vol(c, "M-10-14Q0-20 10-14V44L6 52V58H-6V52L-10 44Z", C.redD, C.red, -4, 0); ot(c, box(-5, 0, 10, 38, 3), INK, 2); });
  const k = l.power / LIGHT.max; c.fillStyle = k < 0.25 ? "#ff8236" : "#8ed04b"; c.fillRect(-3, 36 - 34 * k, 6, 34 * k);
  c.restore();
}
function drawBookIcon(c, n, wiggle) {
  wire(c, `M${BOARDS[0].x1} ${BOOK.y}H${BOOK.x}V${BOOK.y + 14}`, "#c9d6e6", 3, 5);
  c.save(); c.translate(BOOK.x, BOOK.y + 10); c.rotate(0.06 + 0.12 * Math.sin(wiggle * 20) * Math.min(1, wiggle));
  stamp(c, "álbum", -30, -6, 60, 74, (c) => { vol(c, box(-20, 4, 42, 52, 6), C.purD, C.pur, -3, -3); line(c, "M-12 4v52", 3.4, C.yel); ot(c, box(-6, 12, 22, 16, 3), CREMA, 2.4); line(c, "M-3 24l5-7l4 4l3-4l4 7", 2.4); });
  text(c, String(n), 5, 43, 17, "#fff", 6, INK); c.restore();
}
function drawRug(c) {
  stamp(c, "alfombra", 366, -22, 528, 34, (c) => {
    vol(c, "M396-16H864L888 0H372Z", C.redD, C.red, 0, -4, (c) => { for (let i = 0; i < 13; i++) fill(c, `M${400 + i * 37}-9l12-6l12 6l-12 6Z`, i % 2 ? C.yel : CREMA); });
    let d = ""; for (let i = 0; i < 4; i++) d += `M${392 - i * 6} ${-14 + i * 4.500}l-9 2M${868 + i * 6} ${-14 + i * 4.500}l9 2`; line(c, d, 3, C.yel);
  });
}
function drawVacuum(c, x, on, now) {
  c.save(); c.translate(x, on ? Math.sin(now * 40) * 0.6 : 0);
  stamp(c, "aspiradora", -40, -34, 80, 42, (c) => { oval(c, -16, -3, 5, 4, INK); oval(c, 16, -3, 5, 4, INK); vol(c, "M-30-5C-32-20-18-26 0-26C18-26 32-20 30-5Q30-3 26-3H-26Q-30-3-30-5Z", C.bluD, "#6aa8ff", -5, -4); line(c, "M-31-10H31", 3.4); });
  oval(c, -9, -17, 3, 4, INK); oval(c, 9, -17, 3, 4, INK); line(c, on ? "M-4-14q4 5 8 0" : "M-4-13h8", 2.4); oval(c, 0, -27, 3.4, 2.4, on ? C.red : INK); c.restore();
}
function drawParcel(c, x, y, now) {
  c.save(); c.translate(x, y); const s = 1 + 0.03 * Math.sin(now * 5); c.scale(s, 2 - s); c.rotate(0.03 * Math.sin(now * 9) * Math.max(0, Math.sin(now * 1.500)));
  stamp(c, "paquete", -44, -84, 88, 92, (c) => {
    vol(c, box(-30, -46, 60, 46, 5), C.purD, "#a87bf0", -6, -4); ot(c, box(-34, -55, 68, 15, 5), "#c9a6ff"); c.fillStyle = C.yel; c.fillRect(-6, -54, 12, 53); line(c, "M-6-54V-1M6-54V-1", 2.4);
    vol(c, "M0-56C-10-80-34-74-24-60Q-18-54 0-56C10-80 34-74 24-60Q18-54 0-56Z", C.yelD, C.yel, -3, -3);
  });
  text(c, "?", 18, -20, 26, "#fff", 7, INK, 900); c.restore();
}
function drawVan(c, g, now, x = VAN) {
  const next = HOUSES[(g.moves + 1) % 3];
  c.save(); c.translate(x, Math.sin(now * 22) * 0.8);
  stamp(c, "furgoneta " + next.id, -74, -124, 148, 132, (c) => {
    vol(c, box(-62, -98, 82, 82, 7), C.orgD, C.org, -6, -4); vol(c, "M20-72H40Q46-72 50-60L62-44Q64-42 64-36V-16H20Z", C.yelD, C.yel, -4, -4); ot(c, "M27-64H39Q43-64 45-56L50-42H27Z", "#bfeaff", 2.6);
    for (const x of [-38, 40]) { ot(c, el(x, -13, 14), "#4a3a5e"); ot(c, el(x, -13, 5.500), "#d5dcea", 2.4); }
    ot(c, box(-54, -88, 66, 40, 5), CREMA, 2.6); text(c, next.id === "salon" ? "Al" : "A la", -21, -77, 13, INK, 0); text(c, next.name.split(" ")[1], -21, -61, next.id === "biblioteca" ? 12.500 : 16, C.redD, 0, CREMA, 900);
  });
  c.restore();
}
/** Lo que se puede comprar para la casa se enseña en su sitio, con su precio colgando. */
const OFFER = { alta: [774, -356], rug: [420, -26], vacuum: [DOCK, -30] };
function drawOffer(c, g, id, now) {
  const can = g.money >= cost(g, UPGRADES[id].price), s = short(cost(g, UPGRADES[id].price)), w = s.length * 11 + 22, [x, y] = OFFER[id];
  c.save();
  if (id === "alta") { const b = BOARDS[1]; c.setLineDash([12, 9]); c.lineDashOffset = -now * 12; const d = `M${b.x0 + 18} ${b.y - 34}H${b.x1 - 18}L${b.x1} ${b.y}V${b.y + 14}H${b.x0}V${b.y}ZM${b.x0 + 14} ${b.y + 14}V-186M${b.x1 - 14} ${b.y + 14}V-186`; line(c, d, 7, CREMA); line(c, d, 3.2, can ? C.tealD : "#8a7f96"); }
  if (id === "rug") stamp(c, "alfombra enrollada", 372, -36, 96, 44, (c) => { vol(c, box(378, -26, 84, 26, 12), C.redD, C.red, 0, -5); ot(c, el(452, -13, 9, 12), CREMA, 2.8); line(c, "M452-13m-4 0a4 5 0 1 1 5 4", 2.4); });
  if (id === "vacuum") { c.globalAlpha = can ? 1 : 0.75; drawVacuum(c, DOCK, false, now); c.globalAlpha = 1; }
  c.restore(); c.save(); c.translate(x, y + (id === "alta" ? 0 : -22) + (can ? 3 * Math.sin(now * 5) : 0)); c.rotate(-0.05);
  stamp(c, `oferta ${s} ${can}`, -60, -22, 120, 44, (c) => { ot(c, box(-w / 2, -15, w, 30, 8), can ? C.grn : "#d9d2e2"); text(c, s, 0, 1.500, 19, INK); });
  c.restore();
}
const short = (n) => (n < 1e5 ? Math.round(n).toLocaleString("es", { useGrouping: "always" }) : n < 1e6 ? `${Math.floor(n / 1e3)} mil` : `${(Math.floor(n / 1e4) / 100).toLocaleString("es")} M`);
