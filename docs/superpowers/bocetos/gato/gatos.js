/* ================================================================== Los gatos
   Cabezones. Cada postura son los mismos puntos en otro sitio, y cada raza cambia cabeza, orejas, cuerpo y manías. */
const flat = (o) => [...o.b, ...o.h, ...o.tail, o.tw, ...o.fh, ...o.ff, ...o.bh, ...o.bf, ...o.bib];
const AT = { b: 0, h: 16, tail: 18, tw: 26, fh: 27, ff: 31, bh: 35, bf: 39, bib: 43 };
const POSE = {
  sit: flat({ b: [-14, -62, -26, -48, -36, -26, -37, -3, 37, -3, 36, -26, 26, -48, 14, -62], h: [0, -84], tail: [-28, -9, -60, -2, -84, -20, -70, -46], tw: 17, fh: [-10, -36, 10, -36], ff: [-11, -5, 11, -5], bh: [-27, -13, 27, -13], bf: [-31, -5, 31, -5], bib: [0, -46, 14, 17] }),
  walk: flat({ b: [20, -56, -8, -50, -36, -54, -50, -36, -32, -20, 28, -20, 44, -34, 40, -54], h: [42, -76], tail: [-44, -44, -72, -48, -84, -84, -62, -104], tw: 16, fh: [26, -30, 33, -30], ff: [24, -5, 35, -5], bh: [-36, -32, -30, -32], bf: [-39, -5, -28, -5], bib: [42, -42, 9, 12] }),
  crouch: flat({ b: [24, -34, -2, -36, -30, -54, -50, -28, -38, -4, 30, -4, 48, -14, 42, -30], h: [40, -50], tail: [-46, -34, -74, -28, -92, -40, -110, -30], tw: 15, fh: [32, -18, 38, -18], ff: [48, -5, 60, -5], bh: [-34, -24, -28, -24], bf: [-30, -5, -18, -5], bib: [46, -18, 8, 8] }),
  leap: flat({ b: [20, -70, -8, -62, -36, -52, -54, -34, -38, -26, 20, -38, 42, -48, 38, -66], h: [44, -84], tail: [-48, -42, -78, -44, -102, -62, -118, -52], tw: 15, fh: [34, -48, 38, -50], ff: [72, -40, 78, -34], bh: [-40, -36, -34, -36], bf: [-76, -22, -68, -16], bib: [42, -52, 8, 11] }),
  loaf: flat({ b: [6, -42, -18, -45, -46, -36, -56, -9, -36, -2, 40, -2, 54, -14, 38, -34], h: [30, -44], tail: [-48, -10, -72, 0, -42, 3, -6, 1], tw: 16, fh: [30, -10, 40, -10], ff: [34, -4, 47, -4], bh: [-30, -12, -26, -12], bf: [-26, -5, -22, -5], bib: [46, -12, 6, 6] }),
  arch: flat({ b: [22, -66, -4, -92, -34, -76, -42, -46, -26, -36, 22, -34, 38, -44, 36, -60], h: [44, -72], tail: [-36, -64, -54, -84, -52, -112, -44, -136], tw: 28, fh: [20, -38, 28, -38], ff: [20, -5, 32, -5], bh: [-28, -44, -20, -44], bf: [-32, -5, -20, -5], bib: [36, -50, 7, 9] }),
};
const EAR = "M-15 9C-13-10-9-24-4-28C-2-30 1-29 3-26C10-14 14-2 15 10Z", INNER = "M-8 4C-6-8-4-16-1-20C3-14 6-4 8 5Z";
const BREED = {
  tizon: { coat: "#5a4580", dark: "#3c2b5e", pale: CREMA, eye: C.yel, ear: 1, wide: 1, inner: C.pnk, collar: C.red, paw: CREMA, head: "M-45 4C-47-24-27-37 0-37C27-37 47-24 45 4Q46 10 53 14Q47 17 42 17Q42 23 46 28Q36 30 30 27C22 32 10 34 0 34C-10 34-22 32-30 27Q-36 30-46 28Q-42 23-42 17Q-47 17-53 14Q-46 10-45 4Z" },
  croqueta: { coat: "#ff9d3f", dark: "#dd6c1c", pale: "#ffe9c2", eye: C.grn, ear: 0.76, wide: 1.34, inner: "#ffb9a0", collar: C.teal, paw: "#ffe9c2", stripes: true, head: "M-42-8C-41-29-22-36 0-36C22-36 41-29 42-8C58 2 57 32 32 36C16 40-16 40-32 36C-57 32-58 2-42-8Z" },
  duquesa: { coat: "#f8e6c8", dark: "#dcbf95", pale: "#fff8ea", eye: "#58bfff", ear: 1.32, wide: 0.84, inner: "#c98aa0", points: "#6b4560", collar: C.pnk, paw: "#6b4560", head: "M-42-8C-42-30-22-36 0-36C22-36 42-30 42-8C42 10 24 32 0 36C-24 32-42 10-42-8Z" },
  baron: { coat: "#bcc7de", dark: "#8d9bbb", pale: "#eef2fb", eye: "#ffb52e", ear: 0.62, wide: 1.2, inner: C.pnk, collar: C.purD, paw: "#eef2fb", monocle: true, fluffy: true, head: "M-40-12C-40-31-20-37 0-37C20-37 40-31 40-12L54-6L46 3L59 13L47 18L53 30L37 31L30 41L15 36L0 42L-15 36L-30 41L-37 31L-53 30L-47 18L-59 13L-46 3L-54-6Z" },
  pelusa: { coat: "#ffc7b3", dark: "#e79c8d", pale: "#ffdccf", eye: "#5fe0c8", ear: 1.75, wide: 0.8, inner: "#f08c94", collar: C.yel, paw: "#ffc7b3", sweater: C.teal, sweaterD: C.tealD, wrinkles: true, thin: 9, head: "M-38-10C-40-31-20-36 0-36C20-36 40-31 38-10C43 6 27 18 18 30C9 37-9 37-18 30C-27 18-43 6-38-10Z" },
};

function blob(q, f, wide) {
  const n = 8, cx = (q[6] + q[8]) / 2, X = (i) => (cx + (q[((i + n) % n) * 2] - cx) * wide) * f, Y = (i) => q[((i + n) % n) * 2 + 1], p = new Path2D();
  p.moveTo(X(0), Y(0));
  for (let i = 0; i < n; i++) p.bezierCurveTo(X(i) + (X(i + 1) - X(i - 1)) / 6, Y(i) + (Y(i + 1) - Y(i - 1)) / 6, X(i + 1) - (X(i + 2) - X(i)) / 6, Y(i + 1) - (Y(i + 2) - Y(i)) / 6, X(i + 1), Y(i + 1));
  p.closePath();
  return p;
}
const newLook = () => ({ p: [...POSE.sit], f: 1, lx: 0, ly: 0, lid: 0, pup: 0.5, ear: 0, eye: 1, tilt: 0, angry: 0, bob: 0, wag: 0, scare: 0, yawn: 0, grin: 0, twitch: 0, spread: 0, arm: [0, 0], to: [[0, 0], [0, 0]], jump: 0, step: 0, blink: 2, idle: 6, petted: 0, bat: 0, drip: 0 });

function drawPaw(c, k, x, y, a = 0, spread = 0) {
  c.save(); c.translate(x, y); c.rotate(a);
  c.beginPath(); c.ellipse(0, 0, 13 + spread, 9, 0, 0, 7); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(); c.fillStyle = k.paw; c.fill();
  line(c, `M${-4 - spread / 3} 1.500V7M${4 + spread / 3} 1.500V7`, 2.4); c.restore();
}

function drawCat(c, id, v, x, y, size = 1) {
  const k = BREED[id], q = v.p, f = v.f, X = (i) => q[i] * f, Y = (i) => q[i + 1], limb = k.thin ? 13 : 18;
  c.save(); c.translate(x, y); c.scale(size, size); c.lineCap = c.lineJoin = "round";
  const body = blob(q, f, k.wide), T = AT.tail, wag = v.wag, tw = q[AT.tw] * (k.thin ? 0.45 : k.fluffy ? 1.7 : 1) + v.scare * 8;
  const tail = new Path2D(); tail.moveTo(X(T), Y(T)); tail.bezierCurveTo(X(T + 2), Y(T + 2), X(T + 4) + wag * 0.4, Y(T + 4), X(T + 6) + wag, Y(T + 6) + Math.abs(wag) * 0.2);
  const side = (i) => (i % 4 === 0 ? 1 : 1), out = (x) => x * (k.wide > 1.1 ? 1.12 : k.wide < 0.9 ? 0.9 : 1);
  const leg = (h, b) => P2(`M${out(X(h))} ${Y(h)}Q${(out(X(h)) + out(X(b))) / 2 - 3 * f} ${(Y(h) + Y(b)) / 2} ${out(X(b))} ${Y(b) - 3}`);
  const back = [leg(AT.bh, AT.bf), leg(AT.bh + 2, AT.bf + 2)], front = [leg(AT.fh, AT.ff), leg(AT.fh + 2, AT.ff + 2)];

  // Borde de pegatina: se ve igual sobre una ventana clara que oscura
  const H = 11;
  line(c, tail, tw + H, CREMA); line(c, body, H, CREMA); for (const p of back) line(c, p, limb + H, CREMA); front.forEach((p, i) => v.arm[i] < 0.03 && line(c, p, limb + H, CREMA));
  if (v.scare > 0.05) for (const [p, w] of [[body, 24], [tail, tw + 16]]) { c.save(); c.lineCap = "butt"; c.setLineDash([3.4, 5]); line(c, p, w * v.scare); c.restore(); }

  line(c, tail, tw + 6); line(c, tail, tw, k.points ?? k.coat);
  if (k.stripes) { c.save(); c.lineCap = "butt"; c.setLineDash([7, 13]); line(c, tail, tw, k.dark); c.restore(); }
  back.forEach((p, i) => { line(c, p, limb + 6); line(c, p, limb, k.dark); drawPaw(c, k, out(X(AT.bf + i * 2)) + 3 * f, Y(AT.bf + i * 2)); });
  // Cuerpo: sombra dura y, encima, el color corrido hacia la luz
  fill(c, body, k.sweaterD ?? k.dark); c.save(); c.clip(body);
  c.save(); c.translate(-6, -4); fill(c, body, k.sweater ?? k.coat); c.restore();
  if (k.sweater) for (let i = -1; i < 5; i++) line(c, `M-90 ${-70 + i * 17}Q0 ${-58 + i * 17} 90 ${-70 + i * 17}`, 5, CREMA);
  else oval(c, X(AT.bib), Y(AT.bib), q[AT.bib + 2] * (k.wide > 1.1 ? 1.5 : 1.15), q[AT.bib + 3] * 1.15, k.pale);
  if (k.stripes) { const bx = (q[2] + q[4]) / 2, by = (q[3] + q[5]) / 2; for (const d of [-1, 0, 1]) line(c, `M${(bx * k.wide - 8) * f} ${by + d * 11}l${20 * f} 3`, 5, k.dark); }
  c.restore(); line(c, body, 3.2);
  front.forEach((p, i) => { if (v.arm[i] >= 0.03) return; line(c, p, limb + 6); line(c, p, limb, k.points ?? k.coat); drawPaw(c, k, out(X(AT.ff + i * 2)) + 2 * f, Y(AT.ff + i * 2)); });
  drawHead(c, k, v, X(AT.h), Y(AT.h) + v.bob);
  c.restore();
}
const P2 = (d) => new Path2D(d);

function drawHead(c, k, v, x, y) {
  const lx = v.lx, ly = v.ly;
  c.save(); c.translate(x, y); c.rotate(v.tilt); c.lineCap = c.lineJoin = "round";
  const skull = P(k.head);
  const ears = [-1, 1].map((s) => {
    const m = new DOMMatrix().translate(s * 25 - lx * 4, -22 + ly * 2).rotate(s * (10 + 48 * v.ear + (s < 0 ? v.twitch * 14 : 0))).scale(s * k.ear, k.ear * (1 - 0.25 * v.ear)), a = new Path2D(), b = new Path2D();
    a.addPath(P(EAR), m); b.addPath(P(INNER), m); return [a, b];
  });
  line(c, skull, 11, CREMA); for (const [e] of ears) line(c, e, 11, CREMA);
  // Collar: asoma por debajo
  if (!k.sweater) { line(c, "M-17 34Q0 42 17 34", 11); line(c, "M-17 34Q0 42 17 34", 5.4, k.collar); }
  for (const [e, inner] of ears) { line(c, e, 6.4); fill(c, e, k.points ?? k.coat); fill(c, inner, k.inner); }
  line(c, skull, 6.4); fill(c, skull, k.dark); c.save(); c.clip(skull); c.save(); c.translate(-4, -4); fill(c, skull, k.coat); c.restore();
  if (k.points) oval(c, lx * 9, 6 + ly * 6, 25, 25, k.points);
  if (k.stripes) line(c, `M${lx * 6} -40v13M${-12 + lx * 6} -38l2 10M${12 + lx * 6} -38l-2 10M-60 4l14 2M-58 14l13 0M60 4l-14 2M58 14l-13 0`, 5, k.dark);
  if (k.wrinkles) line(c, `M${-10 + lx * 6} -29q10 5 20 0M${-8 + lx * 6} -23q8 4 16 0`, 2.4, k.dark);
  c.restore();

  // Hocico
  const mx = lx * 13, my = 15 + ly * 6, open = Math.max(v.yawn, 0);
  oval(c, mx - 8, my + 1, 11, 8.6, k.pale); oval(c, mx + 8, my + 1, 11, 8.6, k.pale);
  if (v.grin > 0.4) { const d = `M${mx - 19} ${my - 1}Q${mx} ${my + 8} ${mx + 19} ${my - 1}Q${mx + 14} ${my + 15} ${mx} ${my + 15}Q${mx - 14} ${my + 15} ${mx - 19} ${my - 1}Z`; ot(c, P2(d), "#fff", 2.8); line(c, P2(`M${mx - 9} ${my + 3}v10M${mx} ${my + 4}v11M${mx + 9} ${my + 3}v10`), 2); }
  else if (open > 0.05) { oval(c, mx, my + 6 + 3 * open, 8 * open + 4.4, 11 * open + 2.4, INK); oval(c, mx, my + 6 + 3 * open, 8 * open + 1.6, 11 * open, "#a3213f"); oval(c, mx, my + 11 + 4 * open, 5.4 * open, 4 * open, C.pnk); }
  else line(c, P2(`M${mx} ${my - 1}V${my + 3}M${mx - 9} ${my + 4}Q${mx - 4} ${my + 9} ${mx} ${my + 3}Q${mx + 4} ${my + 9} ${mx + 9} ${my + 4}`), 2.8);
  ot(c, P2(`M${mx - 6} ${my - 8}Q${mx} ${my - 11} ${mx + 6} ${my - 8}Q${mx + 3} ${my - 1} ${mx} ${my - 1}Q${mx - 3} ${my - 1} ${mx - 6} ${my - 8}Z`), k.points ? "#ffb3c1" : C.pnk, 2.2);
  if (!k.wrinkles) line(c, P2([-1, 1].map((s) => [-2, 4].map((n, i) => `M${s * 27 + lx * 10} ${13 + ly * 5 + i * 4}L${s * 56 + lx * 6} ${8 + ly * 4 + n * 2.6}`).join("")).join("")), 2.2);

  // Ojos enormes, casi pegados
  for (const s of [-1, 1]) {
    const ex = s * 17.5 + lx * 9, ey = -7 + ly * 6, far = Math.max(0, -s * lx), rx = (16 - 3 * far) * v.eye, ry = 17 * v.eye;
    if (v.lid > 0.86) { line(c, P2(`M${ex - rx + 3} ${ey + 1}Q${ex} ${ey + 11} ${ex + rx - 3} ${ey + 1}`), 3.6, k.points || k.coat === "#5a4580" ? CREMA : INK); continue; }
    c.save(); c.beginPath(); c.ellipse(ex, ey, rx, ry, 0, 0, 7); c.fillStyle = k.eye; c.fill(); c.clip();
    oval(c, ex + lx * 5, ey + ly * 5, rx * (0.12 + 0.72 * v.pup), ry * (0.6 + 0.24 * v.pup), INK);
    oval(c, ex + lx * 5 - 4, ey + ly * 5 - 6, 3.8, 4.4, "#fff"); oval(c, ex + lx * 5 + 3.4, ey + ly * 5 + 5, 1.8, 2, "#fff");
    c.translate(ex, ey); c.rotate(-s * v.angry * 0.5); const h = 2 * ry * v.lid + v.angry * 7;
    if (h > 0.8) { c.fillStyle = k.points ?? k.coat; c.fillRect(-26, -ry - 22, 52, 22 + h); c.fillStyle = INK; c.fillRect(-26, -ry + h - 1.4, 52, 3.4); }
    c.restore(); ring(c, ex, ey, rx, ry, 3.2);
    if (k.monocle && s === 1) { ring(c, ex, ey, rx + 4.4, ry + 4.4, 7.6); ring(c, ex, ey, rx + 4.4, ry + 4.4, 3.6, C.yel); line(c, P2(`M${ex + rx + 3} ${ey + 8}Q${ex + 30} ${ey + 30} ${ex + 16} ${ey + 46}`), 2.4); }
  }
  c.restore();
}

/** La pata que sale por delante de las cosas. */
function drawArms(c, id, v, x, y) {
  const k = BREED[id], limb = k.thin ? 13 : 18;
  c.save(); c.translate(x, y); c.lineCap = "round";
  for (const i of [0, 1]) {
    if (v.arm[i] < 0.03) continue;
    const n = v.arm[i], h = AT.fh + i * 2, b = AT.ff + i * 2, hx = v.p[h] * v.f, hy = v.p[h + 1];
    const tx = v.p[b] * v.f + (v.to[i][0] - v.p[b] * v.f) * n, ty = v.p[b + 1] + (v.to[i][1] - v.p[b + 1]) * n;
    const p = P2(`M${hx} ${hy}Q${(hx + tx) / 2} ${Math.min(hy, ty) - 6 + 14 * (1 - n)} ${tx} ${ty}`);
    line(c, p, limb + 11, CREMA); line(c, p, limb + 6); line(c, p, limb, k.points ?? k.coat); drawPaw(c, k, tx, ty, Math.sign(tx - hx) * 0.35 * n, v.spread * 4);
  }
  c.restore();
}
POSE.dangle = flat({ b: [-13, -126, -20, -92, -26, -52, -20, -18, 20, -18, 26, -52, 20, -92, 13, -126], h: [0, -150], tail: [2, -20, 14, 6, 34, 18, 26, 44], tw: 16, fh: [-13, -112, 13, -112], ff: [-32, -84, 32, -84], bh: [-12, -26, 12, -26], bf: [-15, 2, 15, 2], bib: [0, -84, 12, 30] });
/** Un gato quieto en miniatura, para el rascador, el álbum y la mudanza. */
function drawStill(c, id, pose, x, y, size, look = {}) {
  drawCat(c, id, Object.assign(newLook(), { p: POSE[pose] }, look), x, y, size);
}
