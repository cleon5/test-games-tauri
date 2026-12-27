/* ================================================================== Las dieciocho cosas
   Origen en el centro de la base. `face`: dónde lleva la cara y a qué tamaño. */
const FACE = {
  copa: [0, -50, 0.78], taza: [-2, -24, 0.95], cactus: [0, -56, 0.8], reloj: [0, -30, 0.95], jarron: [0, -36, 1.25], joya: [0, -46, 1],
  huevo: [0, -33, 0.85], leche: [0, -28, 0.9], platos: [0, -27, 0.85], mermelada: [0, -25, 0.95], sopera: [0, -26, 1.1], tarta: [0, -47, 0.85],
  tintero: [0, -20, 0.95], libro: [4, -34, 1.05], nieve: [0, -38, 0.85], mundo: [0, -50, 1.1], busto: [0, -56, 0.95], arena: [0, -60, 0.8],
};
const ART = {
  copa(c) {
    ot(c, "M-17-3C-10-8 10-8 17-3Q18 0 14 0H-14Q-18 0-17-3Z", "#c4ece8"); wire(c, "M0-8V-28", "#c4ece8", 5);
    vol(c, "M-20-66C-25-42-15-26 0-26C15-26 25-42 20-66Z", "#9fd6d4", "#e2f7f4", -4, 0, (c) => { fill(c, "M-30-56Q-10-51 0-55T30-56V-20H-30Z", "#b3203f"); fill(c, "M-34-57Q-12-51-4-55T22-57V-34Q0-28-34-30Z", C.red); });
  },
  taza(c) {
    wire(c, "M18-34C38-38 38-8 14-11", C.org, 7);
    vol(c, "M-24-44H21C23-14 15 0-1 0C-18 0-26-14-24-44Z", C.orgD, C.org, -5, -3, (c) => { c.fillStyle = CREMA; c.fillRect(-30, -11, 60, 5); });
    ot(c, el(-1.5, -44, 22.500, 5), "#7a4526");
  },
  cactus(c) {
    vol(c, "M13-46C24-46 22-60 23-66C24-74 34-73 34-65C34-50 28-36 13-36ZM-13-40C-24-40-24-52-24-57C-24-64-33-64-33-56C-33-42-26-30-13-30Z", C.grnD, C.grn, -3, -3);
    vol(c, "M-18-26C-22-60-14-80 0-80C14-80 22-60 18-26Z", C.grnD, C.grn, -5, -2, (c) => line(c, "M-13-72l-3-3M10-74l3-3M-14-40l-4 0M13-38l4 0M-1-77v-3M13-68l4-1", 2.4, CREMA));
    for (let i = 0; i < 5; i++) { oval(c, 5.5 * Math.cos(i * 1.257 + 0.3), -82 + 5 * Math.sin(i * 1.257 + 0.3), 5, 4.4, INK); }
    for (let i = 0; i < 5; i++) { oval(c, 5.5 * Math.cos(i * 1.257 + 0.3), -82 + 5 * Math.sin(i * 1.257 + 0.3), 3.6, 3.1, C.pnk); } oval(c, 0, -82, 2.8, 2.6, C.yel);
    vol(c, "M-21-26H21L15 0H-15Z", C.orgD, C.org, -4, -3); vol(c, "M-25-35H25V-24H-25Z", C.orgD, "#ff9d57", -3, -3);
  },
  reloj(c) {
    wire(c, "M-15-8L-21-1M15-8L21-1", C.yel, 4); wire(c, "M0-52V-62", C.yel, 4); ot(c, box(-7, -66, 14, 7, 3), C.yel, 2.6);
    vol(c, "M-26-46C-28-62-8-66-4-54ZM26-46C28-62 8-66 4-54Z", C.yelD, C.yel, -2, -3);
    vol(c, el(0, -29, 27, 26), C.redD, C.red, -5, -4); ot(c, el(0, -29, 20, 19), CREMA, 2.6);
    line(c, "M0-45v3M0-13v-3M-16-29h3M16-29h-3", 2.4);
  },
  jarron(c) {
    vol(c, "M-14 0L-16-6C-42-20-42-54-16-66C-10-70-10-76-15-84Q-15-90 0-90Q15-90 15-84C10-76 10-70 16-66C42-54 42-20 16-6L14 0Z", "#a9c4ea", "#ffffff", -7, -4, (c) => {
      c.fillStyle = C.blu; c.fillRect(-40, -92, 80, 9); c.fillRect(-40, -5, 80, 6); line(c, "M-40-66H40M-40-13H40", 3.4, C.blu);
      line(c, "M-36-22q4.500-6 9 0t9 0t9 0t9 0t9 0t9 0t9 0t9 0", 3, C.blu); line(c, "M-32-56C-24-62-20-50-28-46M32-56C24-62 20-50 28-46", 3, C.blu); oval(c, -26, -52, 3, 3, C.blu); oval(c, 26, -52, 3, 3, C.blu);
    });
  },
  joya(c) {
    vol(c, "M-20 0Q-14-6-10-14H10Q14-6 20 0Z", C.yelD, C.yel, -3, -3);
    vol(c, "M0-74C18-74 27-48 26-36C25-20 14-11 0-11C-14-11-25-20-26-36C-27-48-18-74 0-74Z", C.purD, "#a87bf0", -6, -4, (c) => {
      line(c, "M-28-60L28-16M28-60L-28-16M-30-22Q0-12 30-22M-24-62Q0-54 24-62", 3.4, C.yel);
      for (const [x, y, k] of [[-19, -53, C.red], [19, -53, C.teal], [-20, -20, C.teal], [20, -20, C.red]]) { oval(c, x, y, 5, 5, INK); oval(c, x, y, 3.4, 3.4, k); }
      oval(c, 0, -44, 19, 14, "#c9a6ff");
    });
    ot(c, el(0, -75, 5), C.red, 2.6);
  },
  huevo(c) {
    vol(c, "M0-47C12-47 18-32 18-22C18-10 10-6 0-6C-10-6-18-10-18-22C-18-32-12-47 0-47Z", "#f0c79c", "#fff0dc", -4, -3);
    vol(c, "M-20-18Q-10-13 0-18T20-18C20-6 12-5 6-5L9 0H-9L-6-5C-12-5-20-6-20-18Z", C.tealD, C.teal, -4, -2);
  },
  leche(c) {
    vol(c, "M-9-60V-50C-9-44-20-42-20-32V-5Q-20 0-14 0H14Q20 0 20-5V-32C20-42 9-44 9-50V-60Z", "#b9dcec", "#ffffff", -5, -1, (c) => { fill(c, "M-10-62H10V-49Q0-46-10-49Z", "#d5eef8"); });
    vol(c, box(-12, -70, 24, 12, 4), C.redD, C.red, -3, -3); line(c, "M-13-34v10", 3.4, "#ffffff");
  },
  platos(c) {
    for (const [i, x, k, d] of [[0, 0, "#7fd6cf", C.teal], [1, 3, "#fff6e0", "#e3c99a"], [2, -3, "#ffb0c2", C.pnkD], [3, 2, "#ffe08a", C.yelD]]) {
      const y = -i * 11; vol(c, `M${x - 33} ${y - 14}H${x + 33}C${x + 30} ${y - 4} ${x + 16} ${y} ${x + 10} ${y}H${x - 10}C${x - 16} ${y} ${x - 30} ${y - 4} ${x - 33} ${y - 14}Z`, d, k, -4, -4);
    }
    ot(c, el(2, -47, 32, 5), "#fff0c0"); line(c, "M-14-47Q2-43 18-47", 2, C.yelD);
  },
  mermelada(c) {
    vol(c, "M-22-44H22C28-40 28-8 24-3Q22 0 16 0H-16Q-22 0-24-3C-28-8-28-40-22-44Z", "#a5142f", "#f0344f", -6, -3);
    ot(c, box(-17, -36, 34, 26, 5), CREMA, 2.6);
    vol(c, "M-27-46Q-28-58-18-58H18Q28-58 27-46L30-40Q22-44 15-40Q8-44 0-40Q-8-44-15-40Q-22-44-30-40Z", C.redD, "#ffffff", -2, -2, (c) => { c.fillStyle = C.red; for (let i = -3; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) c.fillRect(i * 9 - 4, -60 + j * 8, 9, 8); });
  },
  sopera(c) {
    wire(c, "M-34-34C-50-38-50-18-34-20M34-34C50-38 50-18 34-20", C.yel, 6);
    ot(c, "M-18 0L-13-8H13L18 0Z", "#ffc7d3");
    vol(c, "M-39-42H39C40-18 24-5 0-5C-24-5-40-18-39-42Z", C.pnkD, "#ffd9e2", -6, -4, (c) => { for (const [x, y] of [[-28, -24], [28, -24]]) { for (let i = 0; i < 5; i++) oval(c, x + 4.5 * Math.cos(i * 1.257), y + 4.5 * Math.sin(i * 1.257), 3.6, 3.6, C.red); oval(c, x, y, 2.4, 2.4, C.yel); } });
    vol(c, "M-41-42C-36-60-16-64 0-64C16-64 36-60 41-42Z", C.pnkD, "#ffb0c2", -5, -4); ot(c, el(0, -66, 7, 5.500), C.yel, 2.8); ot(c, box(-43, -45, 86, 7, 3), C.yel, 2.8);
  },
  tarta(c) {
    ot(c, "M-42-5H42L36 0H-36Z", "#d5dcea");
    const drip = (y, w) => { let d = `M${-w - 3} ${y - 3}H${w + 3}V${y + 5}`; const n = 5, k = (2 * w + 6) / n; for (let i = 0; i < n; i++) d += `q${-k / 2} ${i % 2 ? 11 : 6} ${-k} 0`; return d + "Z"; };
    for (const [y, w, h] of [[-28, 37, 23], [-52, 27, 24], [-72, 16, 20]]) { vol(c, box(-w, y, 2 * w, h, 4), "#f2b98a", "#ffe3b8", -5, -3); ot(c, drip(y, w), "#fff", 2.6); }
    for (const x of [-28, -9, 9, 28]) { oval(c, x, -8, 4.4, 4.4, INK); oval(c, x, -8, 3, 3, C.red); }
    ot(c, "M-12-74L-9-84H-4L-1-74Z", "#fff", 2.2); ot(c, el(-6.500, -87, 4), "#ffc9a3", 2.2); ot(c, box(1, -84, 9, 10, 2), C.purD, 2.2); ot(c, el(5.500, -88, 4), "#ffc9a3", 2.2);
  },
  tintero(c) {
    vol(c, "M4-34C4-60 16-80 34-88C40-66 28-46 10-34Z", C.tealD, "#4fd6cc", -5, -3); line(c, "M5-26C10-48 20-68 31-82M14-52l12-3M19-62l11-3", 2.6);
    ot(c, box(-9, -42, 18, 12, 3), "#d5dcea"); vol(c, "M-11-33H11C24-30 27-8 24-3Q22 0 16 0H-16Q-22 0-24-3C-27-8-24-30-11-33Z", C.bluD, "#6aa8ff", -5, -4);
  },
  libro(c) {
    vol(c, "M-22-64Q-29-64-29-57V-6Q-29 0-22 0H24V-10V-68H-16Z", "#8f2440", "#8f2440", 0, 0);
    ot(c, box(20, -63, 8, 58, 2), CREMA, 2.6); vol(c, "M-19-68H25V-3H-19Z", C.redD, C.red, -5, -4, (c) => { line(c, "M-13-61H19V-10H-13Z", 2.8, C.yel); });
    line(c, "M-29-50h9M-29-16h9", 3.4, C.yel); ot(c, "M8-3v14l5-5l5 5v-14Z", C.yel, 2.4);
  },
  nieve(c) {
    vol(c, el(0, -38, 26), "#7fc3ec", "#d9f3ff", -5, -4, (c) => { fill(c, "M-34-26Q0-32 34-26V0H-34Z", "#ffffff"); fill(c, "M-26-24V-34L-19-41L-12-34V-24ZM15-24L20-38L25-24Z", C.grnD); for (const [x, y] of [[-14, -54], [4, -58], [16, -48], [-22, -44], [21, -34]]) oval(c, x, y, 2.2, 2.2, "#fff"); });
    vol(c, "M-22-17H22L27-3Q28 0 24 0H-24Q-28 0-27-3Z", C.orgD, C.org, -4, -3); line(c, "M-16-54q4-6 9-7", 3.6, "#ffffff");
  },
  mundo(c) {
    ot(c, "M-20 0Q-18-9-5-9H5Q18-9 20 0Z", C.yel); wire(c, "M0-9V-16M-20-77C-40-60-38-24-8-17C8-13 20-18 27-26", C.yel, 5);
    vol(c, el(0, -50, 27), C.bluD, "#56a4ff", -5, -4, (c) => { fill(c, "M-28-64C-16-78 0-76-2-68C-10-66-6-58-14-56C-18-48-26-54-28-64ZM10-76C24-74 32-58 28-54C20-56 12-60 8-68ZM-26-38C-16-40-14-28-18-22C-24-24-28-30-26-38ZM14-34C22-40 30-36 26-30C20-22 14-24 14-34Z", C.grn); });
  },
  busto(c) {
    vol(c, box(-24, -12, 48, 12, 3), "#8d86ad", "#c9c3ee", -3, -3);
    vol(c, "M-30-12C-32-26-18-32-10-34V-40H10V-34C18-32 32-26 30-12Z", "#b8b2d6", "#f1eefc", -5, -3);
    vol(c, "M-20-60C-22-82-10-90 0-90C12-90 22-82 20-60C20-44 12-34 0-34C-12-34-20-44-20-60Z", "#b8b2d6", "#f1eefc", -5, -3);
    ot(c, "M-22-62C-28-84-14-94 0-93C16-94 28-84 22-62C18-70 16-76 8-76C0-72-6-78-12-74C-18-74-18-68-22-62Z", "#d9d4f0", 2.8);
    for (const [x, y, a] of [[-20, -74, -0.6], [-14, -83, -0.2], [14, -83, 0.2], [20, -74, 0.6]]) { c.save(); c.translate(x, y); c.rotate(a); ot(c, "M0 7C-6 2-5-6 0-9C5-6 6 2 0 7Z", C.yel, 2.2); c.restore(); }
  },
  arena(c) {
    vol(c, "M-20-76H20C20-54 6-50 5-43C6-36 20-32 20-10H-20C-20-32-6-36-5-43C-6-50-20-54-20-76Z", "#a7dbe6", "#e2f7f4", -4, 0, (c) => { fill(c, "M-20-60Q0-54 20-60C16-52 5-50 4-43H-4C-5-50-16-52-20-60Z", C.yel); fill(c, "M-22-10C-14-24-4-28 0-28C4-28 14-24 22-10Z", C.yel); });
    line(c, "M0-42V-26", 2.4, C.yelD); vol(c, box(-27, -84, 54, 10, 4), C.purD, C.pur, -3, -3); vol(c, box(-27, -10, 54, 10, 4), C.purD, C.pur, -3, -3);
    wire(c, "M-24-74V-10M24-74V-10", C.yel, 3, 5);
  },
};
const BOXED = [-60, -108, 120, 124];
const drawItem = (c, id) => stamp(c, id, ...BOXED, ART[id]);
/** Sin contorno de pegatina, para lo que va dentro de otro dibujo. */
const drawRaw = (c, id) => stamp(c, `crudo ${id}`, ...BOXED, ART[id], 0);
/** La silueta: lo que aún no has visto. */
function drawShade(c, id, color = INK) {
  stamp(c, `sombra ${id} ${color}`, ...BOXED, (k) => { ART[id](k); k.globalCompositeOperation = "source-in"; k.fillStyle = color; k.fillRect(-60, -108, 120, 124); }, 0);
}
