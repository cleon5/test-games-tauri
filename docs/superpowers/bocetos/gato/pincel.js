/* ================================================================== Pincel
   Dibujo animado: color plano, una sombra dura y contorno de tinta. Nada de degradados ni vetas. */
const INK = "#2b1638", CREMA = "#fff6e0";
const C = { teal: "#1fb0a6", tealD: "#12827f", red: "#ff5a6e", redD: "#c22f4e", yel: "#ffd34d", yelD: "#e0a22e", org: "#ff8236", orgD: "#c94a18", grn: "#8ed04b", grnD: "#5d9a35", blu: "#3f86f0", bluD: "#2458a8", pur: "#8a5fd0", purD: "#5b3a9c", pnk: "#ff9db5", pnkD: "#e0708f", wood: "#f0a85e", woodD: "#c4763a" };
const FONT = 'Rotulo, "Trebuchet MS", sans-serif';
const paths = new Map();
const P = (d) => { if (typeof d !== "string") return d; let p = paths.get(d); if (!p) paths.set(d, (p = new Path2D(d))); return p; };
const el = (cx, cy, rx, ry = rx) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
const box = (x, y, w, h, r = 6) => `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${2 * r - w}q${-r} 0 ${-r} ${-r}v${2 * r - h}q0 ${-r} ${r} ${-r}Z`;
const fill = (c, d, color) => { c.fillStyle = color; c.fill(P(d)); };
const line = (c, d, w, color = INK) => { c.strokeStyle = color; c.lineWidth = w; c.stroke(P(d)); };
const oval = (c, x, y, rx, ry, color, a = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), a, 0, 7); c.fillStyle = color; c.fill(); };
const ring = (c, x, y, rx, ry, w, color = INK) => { c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, 7); c.strokeStyle = color; c.lineWidth = w; c.stroke(); };
/** Forma con contorno; `vol` le añade la sombra: `dark` es la sombra y `light`, el color corrido hacia la luz. */
const ot = (c, d, color, w = 3) => { fill(c, d, color); line(c, d, w); };
function vol(c, d, dark, light, dx = -5, dy = -4, extra, w = 3.2) {
  const p = P(d);
  fill(c, p, dark); c.save(); c.clip(p); c.save(); c.translate(dx, dy); fill(c, p, light); c.restore(); extra?.(c); c.restore(); line(c, p, w);
}
const wire = (c, d, color, w, edge = 6) => { line(c, d, w + edge); line(c, d, w, color); };
function text(c, s, x, y, size, color = INK, halo = 0, edge = CREMA, weight = 800) {
  c.font = `${weight} ${size}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
  if (halo) { c.strokeStyle = edge; c.lineWidth = halo; c.strokeText(s, x, y); }
  c.fillStyle = color; c.fillText(s, x, y);
}

/** Lo que no cambia se dibuja una vez y se pega como imagen, ya con su contorno grueso y su borde de pegatina. */
const stamps = new Map();
const canvasOf = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.ceil(w), height: Math.ceil(h) });
const density = () => Math.min(3, (devicePixelRatio || 1) * 1.5);
function sticker(w, h, q, draw, ink = 1.6, halo = 3) {
  const art = canvasOf(w, h), a = art.getContext("2d");
  a.lineCap = a.lineJoin = "round"; draw(a);
  if (!ink) return art;
  const tint = (color) => { const m = canvasOf(w, h), k = m.getContext("2d"); k.drawImage(art, 0, 0); k.globalCompositeOperation = "source-in"; k.fillStyle = color; k.fillRect(0, 0, w, h); return m; };
  const out = canvasOf(w, h), k = out.getContext("2d");
  for (const [mask, r] of [[tint(CREMA), ink + halo], [tint(INK), ink]]) for (let i = 0; i < 24; i++) k.drawImage(mask, r * q * Math.cos(i * 0.2618), r * q * Math.sin(i * 0.2618));
  k.drawImage(art, 0, 0);
  return out;
}
function stamp(c, key, x, y, w, h, draw, ink, halo) {
  const q = density();
  let s = stamps.get(key);
  if (!s || s.q !== q) {
    if (stamps.size > 320) stamps.clear();
    s = { q, img: sticker(w * q, h * q, q, (k) => { k.scale(q, q); k.translate(-x, -y); draw(k); }, ink, halo) };
    stamps.set(key, s);
  }
  c.drawImage(s.img, x, y, s.img.width / q, s.img.height / q);
}

/** La cara de las cosas. `mood`: calma, nervio, panico u oro. */
function drawFace(c, x, y, s, mood, lx = 0, ly = 0, now = 0, tone = INK) {
  c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = c.lineJoin = "round";
  if (mood === "panico") c.translate(Math.sin(now * 60) * 0.7, 0);
  if (mood === "oro") {
    line(c, "M-12 0q4.500-6 9 0M3 0q4.500-6 9 0", 3, tone);
    fill(c, "M-6 6Q0 8 6 6Q5 14 0 14Q-5 14-6 6Z", tone); oval(c, 0, 12, 3, 1.8, "#ff7d92");
    oval(c, -14, 6, 3.6, 2.4, "#ff7d9299"); oval(c, 14, 6, 3.6, 2.4, "#ff7d9299");
  } else if (mood === "calma") {
    const shut = now > 0 && Math.sin(now * 0.8 + x * 3 + y) > 0.985;
    if (shut) line(c, "M-10.500 0h5M5.500 0h5", 2.6, tone);
    else for (const k of [-1, 1]) { oval(c, k * 8 + lx, ly, 3.1, 4, tone); oval(c, k * 8 + lx - 1, ly - 1.4, 1.1, 1.3, "#fff"); }
    line(c, "M-4 7q4 4 8 0", 2.4, tone);
  } else {
    const big = mood === "panico" ? 1.25 : 1;
    for (const k of [-1, 1]) { oval(c, k * 8, 0, 7.2 * big, 8 * big, "#fff"); ring(c, k * 8, 0, 7.2 * big, 8 * big, 2.2); oval(c, k * 8 + lx * 3.4, ly * 3.6, 2.8 / big ** 2, 3.2 / big ** 2, INK); }
    if (mood === "panico") { fill(c, "M-7 13Q0 9 7 13Q8 24 0 24Q-8 24-7 13Z", INK); oval(c, 0, 21, 3.6, 2.2, "#ff7d92"); }
    else line(c, "M-7 14q2.300-4 4.600 0t4.600 0t4.600 0", 2.4, tone);
    const d = (now * 0.9 + x) % 1; c.globalAlpha = 1 - d; c.save(); c.translate(19, -6 + d * 12); fill(c, "M0-6C4 0 4 4 0 4C-4 4-4 0 0-6Z", "#7fd4ff"); line(c, "M0-6C4 0 4 4 0 4C-4 4-4 0 0-6Z", 1.8); c.restore();
  }
  c.restore();
}
