/* ================================================================== Lo que vuela
   Física a mano: caer, rebotar y rodar por un suelo plano no necesita Matter.js. */
const G = 1700, R0 = Math.random;
let bits = [], falling = [], floats = [], queue = [];
const CELL = 120, cutUps = {};
/** Corta la cosa en trozos una sola vez y los guarda en fila, ya con su contorno. */
function cutUp(id) {
  const n = 7, h = ITEMS[id].h, cy = -h * 0.45, a0 = R0() * 6, mid = h * 0.3, q = 2, pieces = [];
  const at = (i, r) => { const a = a0 + ((i + 0.35 * Math.sin(i * 5 + a0)) * 6.283) / n; return [r * Math.cos(a), cy + r * Math.sin(a)]; };
  const img = canvasOf(CELL * q * n * 2, CELL * q), k = img.getContext("2d");
  for (let i = 0; i < n; i++) for (const ring of [0, 1]) {
    const j = (i + 1) % n, pts = ring ? [at(i, mid), at(i, 90), at(j, 90), at(j, mid)] : [[0, cy], at(i, mid), at(j, mid)];
    const near = ring ? [at(i, mid), at(j, mid), at(i, mid * 1.8), at(j, mid * 1.8)] : pts;
    const cx = near.reduce((t, p) => t + p[0], 0) / near.length, my = near.reduce((t, p) => t + p[1], 0) / near.length;
    const path = P2("M" + pts.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L") + "Z"), sx = pieces.length * CELL * q;
    const piece = sticker(CELL * q, CELL * q, q, (k) => { k.scale(q, q); k.translate(CELL / 2 - cx, CELL / 2 - my); k.save(); k.clip(path); ART[id](k); k.restore(); k.globalCompositeOperation = "source-atop"; line(k, path, 3); }, 1.2, 0.01);
    k.drawImage(piece, sx, 0); pieces.push({ sx, x: cx, y: my, a: Math.atan2(my - cy, cx) });
  }
  return { img, pieces, q };
}
const cutsOf = (id) => (cutUps[id] ??= cutUp(id));
const between0 = (a, b) => between(R0, a, b);
function shatter(id, x, size = 1) {
  const { img, pieces, q } = cutsOf(id);
  for (const p of pieces) bits.push({ kind: "shard", img, q, size, sx: p.sx, x: x + p.x, y: Math.min(-6, p.y), vx: Math.cos(p.a) * between0(90, 320), vy: Math.sin(p.a) * 170 - between0(130, 440), r: 0, vr: between0(-9, 9), life: between0(4.5, 7), bounce: 0.34, rad: 7 });
}
const spray = (n, x, make) => { for (let i = 0; i < n; i++) bits.push({ x: x + between0(-12, 12), y: -10, vx: between0(-260, 260), vy: between0(-540, -170), r: R0() * 6, vr: between0(-10, 10), life: between0(4, 6.5), bounce: 0.35, rad: 4, ...make(i) }); };
const pickOne = (list) => list[Math.floor(R0() * list.length)];
const drops = (n, x, color, a = 3, b = 7) => spray(n, x, () => ({ kind: "drop", color, size: Math.round(between0(a, b)), bounce: 0, life: between0(2.5, 4) }));
const puddle = (x, w, color, light) => bits.unshift({ kind: "puddle", x, y: 0, w, color, light, t: 0, vx: 0, vy: 0, r: 0, vr: 0, life: 6, bounce: 0, rad: 0, still: true });
const one = (kind, x, o = {}) => bits.push({ kind, x, y: -20, vx: between0(-120, 120), vy: -420, r: 0, vr: between0(-6, 6), life: 6.5, bounce: 0.5, rad: 10, ...o });

/** Cada cosa se rompe a su manera. */
const BREAK = {
  copa(x) { shatter("copa", x); drops(9, x, C.red); puddle(x, 34, C.redD, C.red); },
  taza(x) { shatter("taza", x); drops(6, x, "#7a4526"); puddle(x, 26, "#5c3118", "#7a4526"); },
  cactus(x) { spray(13, x, () => ({ kind: "clod", color: pickOne([C.org, C.orgD, "#6b3b22", "#6b3b22"]), size: Math.round(between0(4, 9)) })); one("cactus", x, { bounce: 0.45, rad: 24, vy: -460 }); },
  reloj(x) { shatter("reloj", x); spray(7, x, (i) => ({ kind: "gear", size: Math.round(between0(6, 11)), color: i % 2 ? C.yel : "#c9d6e6", bounce: 0.6, rad: 8 })); spray(3, x, () => ({ kind: "spring", bounce: 0.78, rad: 9, vy: -680 })); },
  jarron(x) { shatter("jarron", x); shatter("jarron", x, 0.6); spray(14, x, () => ({ kind: "clod", color: pickOne(["#fff", C.blu]), size: Math.round(between0(3, 6)) })); },
  joya(x) { shatter("joya", x); spray(12, x, () => ({ kind: "gem", color: pickOne([C.red, C.teal, C.yel, "#a87bf0"]), size: Math.round(between0(5, 9)), bounce: 0.6 })); bits.push({ kind: "chick", x, y: -6, vx: x > 640 ? -46 : 46, vy: -260, r: 0, vr: 0, life: 16, bounce: 0.3, rad: 0, walks: true }); },
  huevo(x) { spray(6, x, () => ({ kind: "clod", color: "#fff0dc", size: Math.round(between0(4, 8)) })); puddle(x, 36, "#dfe6ee", "#ffffff"); one("yolk", x, { vx: 0, vr: 0, vy: -160, bounce: 0.2, rad: 4 }); spray(3, x, () => ({ kind: "clod", color: C.teal, size: 7 })); },
  leche(x) { shatter("leche", x); drops(18, x, "#ffffff", 3, 8); puddle(x, 74, "#cfe0ec", "#ffffff"); },
  platos(x) { for (let i = 0; i < 4; i++) queue.push({ t: 0.13 * i, run() { shatter("platos", x + (i - 1.5) * 16, 0.62); sound.plate(i); if (!calm) shake = Math.max(shake, 0.4); } }); },
  mermelada(x) { shatter("mermelada", x, 0.9); drops(14, x, "#f0344f", 4, 9); puddle(x, 56, "#a5142f", "#f0344f"); one("lid", x, { vx: 190, vr: 12, bounce: 0.4, rad: 14 }); },
  sopera(x) { shatter("sopera", x); drops(12, x, C.org, 3, 7); puddle(x, 66, C.orgD, "#ffa94d"); spray(8, x, () => ({ kind: "noodle", bounce: 0.1, rad: 3, letter: pickOne([..."ABCMIAU"]) })); },
  tarta(x) { drops(20, x, "#fff6e0", 5, 11); drops(8, x, "#f2b98a", 5, 9); puddle(x, 70, "#e3c9a0", "#fff6e0"); spray(7, x, () => ({ kind: "cherry", bounce: 0.55, rad: 6 })); one("groom", x - 14, { vx: -90, vy: -620 }); one("bride", x + 14, { vx: 90, vy: -660 }); },
  tintero(x) { shatter("tintero", x, 0.8); drops(16, x, "#2458a8", 3, 9); puddle(x, 60, "#1b3f80", "#2458a8"); one("page", x, { feather: true, size: 1, phase: 0, life: 7, bounce: 0, rad: 3, vy: -420 }); },
  libro(x) { one("book", x, { vx: 30, vy: -150, r: 1.4, vr: 0, bounce: 0.12, rad: 22 }); spray(14, x, () => ({ kind: "page", vy: between0(-600, -280), vx: between0(-200, 200), size: between0(0.8, 1.2), phase: R0() * 6, life: 7, bounce: 0, rad: 3 })); },
  nieve(x) { shatter("nieve", x); puddle(x, 48, "#bfe4f5", "#eaf8ff"); spray(26, x, () => ({ kind: "flake", vy: between0(-760, -300), size: Math.round(between0(3, 6)), phase: R0() * 6, life: between0(6, 9), bounce: 0, rad: 2 })); },
  mundo(x) { one("globe", x, { vx: x > 640 ? -210 : 210, vy: -240, bounce: 0.5, rad: 27, rolls: true, life: 9 }); one("stand", x, { rad: 8, vy: -200, bounce: 0.3 }); },
  busto(x) { shatter("busto", x); shatter("busto", x, 0.55); spray(5, x, () => ({ kind: "leaf", bounce: 0.2, rad: 4 })); one("nose", x, { vx: 170, vy: -520, bounce: 0.6, rad: 8 }); },
  arena(x) { shatter("arena", x); puddle(x, 70, C.yelD, C.yel); drops(24, x, C.yel, 2, 5); },
};
const DRAW = {
  shard(c, b) { c.scale(b.size, b.size); c.drawImage(b.img, b.sx, 0, CELL * b.q, CELL * b.q, -CELL / 2, -CELL / 2, CELL, CELL); },
  drop(c, b) { const down = b.y > -5, x = down ? b.size * 1.9 : b.size, y = down ? b.size * 0.55 : b.size; if (down) c.rotate(-b.r); oval(c, 0, 0, x + 1.8, y + 1.8, INK); oval(c, 0, 0, x, y, b.color); },
  puddle(c, b) { const w = b.w * (1 - Math.exp(-7 * b.t)); fill2(c, w + 3, INK); fill2(c, w, b.color); c.translate(-w * 0.06, -2); fill2(c, w * 0.86, b.light); },
  clod(c, b) { const s = b.size; ot(c, `M${-s} ${-s * 0.4}L${s * 0.2} ${-s}L${s} ${-s * 0.1}L${s * 0.4} ${s * 0.9}L${-s * 0.7} ${s * 0.7}Z`, b.color, 2.6); },
  cactus(c) { c.translate(0, 54); c.save(); c.beginPath(); c.rect(-50, -110, 100, 84); c.clip(); drawItem(c, "cactus"); c.restore(); drawFace(c, 0, -56, 0.8, "panico"); },
  book(c) { c.translate(0, 32); drawItem(c, "libro"); },
  page(c, b) { if (b.feather) return vol(c, "M-22 4C-10-14 14-14 26-4C12 8-8 10-22 4Z", C.tealD, "#4fd6cc", -2, -3); ot(c, "M-11-8H11V8H-11Z", "#fff", 2.6); line(c, "M-7-3H7M-7 1H7M-7 5H2", 1.8, "#8a7f96"); },
  gear(c, b) { c.save(); c.setLineDash([b.size * 0.55, b.size * 0.5]); ring(c, 0, 0, b.size, b.size, 8); ring(c, 0, 0, b.size, b.size, 4.6, b.color); c.restore(); oval(c, 0, 0, b.size + 1.500, b.size + 1.500, INK); oval(c, 0, 0, b.size - 1, b.size - 1, b.color); oval(c, 0, 0, b.size * 0.35, b.size * 0.35, INK); },
  spring(c) { wire(c, "M-14 0C-14-10-8-10-8 0S-2 10-2 0S4-10 4 0S10 10 10 0S16-6 18 0", "#c9d6e6", 2.6, 4.4); },
  gem(c, b) { const s = b.size; ot(c, `M${-s} ${-s * 0.3}L${-s * 0.5} ${-s}H${s * 0.5}L${s} ${-s * 0.3}L0 ${s}Z`, b.color, 2.6); line(c, `M${-s * 0.4} ${-s * 0.55}h${s * 0.4}`, 2, "#fff"); },
  yolk(c) { vol(c, "M-17 4C-17-14 17-14 17 4Z", C.yelD, C.yel, -3, -2); oval(c, -6, -5, 3.6, 2, "#fff"); },
  lid(c) { ot(c, el(0, 0, 21, 17), "#fff"); fill(c, "M-8-14h8v9h-8ZM4-3h9v8h-9ZM-14 0h9v8h-9Z", C.red); },
  noodle(c, b) { text(c, b.letter, 0, 0, 20, C.yel, 7, INK, 900); },
  cherry(c) { line(c, "M0-4Q2-14 9-15", 2.6); ot(c, el(0, 2, 7), C.red, 2.6); oval(c, -2.4, 0, 2, 2, "#fff"); },
  groom(c) { ot(c, box(-7, -6, 14, 18, 3), C.purD, 2.6); ot(c, el(0, -13, 8), "#ffc9a3", 2.6); line(c, "M-3-14v1M3-14v1M-3-8q3-3 6 0", 2.2); ot(c, box(-6, -26, 12, 7, 1), INK, 2); },
  bride(c) { ot(c, "M-11 13L-4-6H4L11 13Z", "#fff", 2.6); ot(c, el(0, -13, 8), "#ffc9a3", 2.6); line(c, "M-3-14v1M3-14v1", 2.2); oval(c, 0, -8, 2.4, 3, INK); ot(c, "M-9-15Q0-28 9-15L15 2Q10-14 0-18Q-10-14-15 2Z", "#fff", 2.2); },
  flake(c, b) { oval(c, 0, 0, b.size + 1.6, b.size + 1.6, "#7fc3ec"); oval(c, 0, 0, b.size, b.size, "#fff"); },
  globe(c) { c.save(); c.beginPath(); c.arc(0, 0, 29, 0, 7); c.clip(); c.translate(0, 50); drawItem(c, "mundo"); c.restore(); ring(c, 0, 0, 28, 28, 4.6); drawFace(c, 0, 0, 1.1, "panico"); },
  stand(c) { ot(c, "M-20 8Q-18-1-5-1H5Q18-1 20 8Z", C.yel); },
  leaf(c) { ot(c, "M0 8C-7 2-6-6 0-10C6-6 7 2 0 8Z", C.yel, 2.4); },
  nose(c) { vol(c, "M-3-11C2-4 10 2 9 8C6 12-6 12-9 8C-9 2-4-2-3-11Z", "#b8b2d6", "#f1eefc", -2, -2); },
  chick(c, b) { const s = Math.sign(b.vx) || 1, k = Math.sin(b.x * 0.35); c.scale(s, 1); c.rotate(k * 0.12); line(c, `M-4-6v6h4M5-6v6h4`, 2.6, C.org); vol(c, el(0, -16, 13, 12), C.yelD, C.yel, -3, -3); ot(c, "M11-19l9 3l-9 4Z", C.org, 2.2); oval(c, 5, -20, 2.2, 2.8, INK); line(c, "M-2-28q-2-6 3-6", 2.6); },
  water(c, b) { const a = Math.atan2(b.vy, b.vx); c.rotate(a); oval(c, 0, 0, b.size * 1.7 + 1.8, b.size + 1.8, INK); oval(c, 0, 0, b.size * 1.7, b.size, "#7fd4ff"); },
  spark(c, b) { ot(c, "M0-9L2.500-2.500L9 0L2.500 2.500L0 9L-2.500 2.500L-9 0L-2.500-2.500Z", b.color, 2.2); },
  coin(c, b) { const k = Math.max(0.18, Math.abs(Math.cos(b.spin ?? b.r))); c.rotate(-b.r); oval(c, 0, 0, 10 * k + 4.500, 14.500, CREMA); oval(c, 0, 0, 10 * k + 2.8, 12.800, INK); oval(c, 0, 0, 10 * k, 10, C.yelD); oval(c, -1.2 * k, -1, 8 * k, 8.4, C.yel); if (k > 0.5) line(c, `M${-2 * k}-4V4`, 2.6, C.yelD); },
};
const fill2 = (c, w, color) => { c.beginPath(); c.ellipse(0, 0, w, Math.max(2, w * 0.14), 0, 0, 7); c.fillStyle = color; c.fill(); };
/** Los restos menudos también se pegan como imagen. */
const STILL = { clod: 14, gear: 20, spring: 24, gem: 14, yolk: 24, lid: 28, noodle: 20, cherry: 20, groom: 34, bride: 34, flake: 10, stand: 28, leaf: 16, nose: 18, page: 32, globe: 40, cactus: 80, book: 80 };
function drawBit(c, b) {
  const r = STILL[b.kind];
  if (b.kind === "page" && !b.feather) c.scale(b.size, b.size * (0.35 + 0.65 * Math.abs(Math.cos(b.phase))));
  if (!r) return DRAW[b.kind](c, b);
  stamp(c, `${b.kind} ${b.kind === "page" ? !!b.feather : b.size} ${b.color} ${b.letter}`, -r, -r, 2 * r, 2 * r, (k) => DRAW[b.kind](k, b), ["cactus", "book", "globe"].includes(b.kind) ? 0 : 0.8, 1.6);
}

function coins(x, won) {
  const n = clamp(Math.round(1 + Math.log2(won) * 0.9), 1, 11), each = Math.floor(won / n);
  for (let i = 0; i < n; i++) bits.push({ kind: "coin", x: x + between0(-8, 8), y: -14, vx: between0(-190, 190), vy: between0(-640, -340), r: 0, spin: R0() * 3, vr: 0, life: 9e9, bounce: 0.5, rad: 12, age: 0, worth: i === n - 1 ? won - each * (n - 1) : each });
  const lying = bits.filter((b) => b.kind === "coin" && !b.fly);
  for (const b of lying.slice(0, Math.max(0, lying.length - 60))) { lying[lying.length - 1].worth += b.worth; b.life = 0; }
}
/** Recoger una moneda: cuenta ya, y vuela a la hucha. */
function grab(b) {
  if (b.fly) return;
  b.fly = { x: b.x, y: b.y, t: 0 }; g.money += b.worth; g.floor = Math.max(0, g.floor - b.worth); flying += b.worth;
}
let flying = 0;
function moveBits(dt) {
  for (const b of bits) {
    b.life -= dt;
    if (b.still) { b.t += dt; continue; }
    if (b.kind === "coin") {
      b.age += dt;
      if (b.fly) {
        const k = Math.min(1, (b.fly.t += dt / 0.5)), e = k * k;
        b.x = b.fly.x + (PIG - b.fly.x) * e; b.y = b.fly.y + (-104 - b.fly.y) * e - 130 * Math.sin(Math.PI * k); b.spin += 14 * dt;
        if (k >= 1) { b.life = 0; flying = Math.max(0, flying - b.worth); bump = 1; sound.coin(); }
        continue;
      }
      if (b.y < -b.rad - 2) b.spin += 9 * dt; else b.spin += (Math.round(b.spin / Math.PI) * Math.PI - b.spin) * Math.min(1, 8 * dt);
    }
    if (b.kind === "page" || b.kind === "flake") { b.phase += 5 * dt; b.vy = Math.min(b.vy + G * 0.55 * dt, b.kind === "flake" ? 70 : 95); if (b.y < -b.rad) { b.x += Math.sin(b.phase) * 60 * dt; if (b.kind === "page") b.r = Math.sin(b.phase) * 0.5; } }
    else if (b.float) b.vy += 160 * dt;
    else b.vy += (b.kind === "water" ? 420 : G) * dt;
    b.x += b.vx * dt; b.y += b.vy * dt; if (b.kind !== "page") b.r += b.vr * dt;
    if (b.y > -b.rad) {
      b.y = -b.rad;
      if (b.walks) b.vy = Math.sin(b.life * 5) > 0.9 ? -140 : 0;
      else if (b.vy > 70 && b.bounce) { b.vy *= -b.bounce; b.vr *= 0.55; b.vx *= b.rolls ? 0.95 : 0.7; }
      else { b.vy = 0; if (b.rolls) { b.vr = b.vx / b.rad; b.vx *= Math.exp(-0.25 * dt); } else { b.vx *= Math.exp(-9 * dt); b.vr *= Math.exp(-14 * dt); } }
    }
    if (b.kind === "coin" && (b.x < 330 || b.x > 975)) { b.x = clamp(b.x, 330, 975); b.vx *= -0.7; }
  }
  const rest = bits.filter((b) => b.life > 0 && b.kind !== "coin").slice(-150), keep = new Set(rest);
  bits = bits.filter((b) => b.life > 0 && (b.kind === "coin" || keep.has(b)));
  for (const q of queue) if ((q.t -= dt) <= 0) q.run();
  queue = queue.filter((q) => q.t > 0);
}
function land(o) {
  settle(g, o.ev, o.paid); o.first = o.ev.first;
  BREAK[o.id](o.x); coins(o.x, o.worth); (sound[o.id] ?? sound.jarron)();
  floats.push({ x: o.x, y: -84, t: 0, text: `+${short(o.won)}`, sub: o.chain > 1 ? `¡${o.chain} seguidas!` : o.first ? "¡Nueva en el álbum!" : "", gold: o.gold });
  floats.push({ x: o.x, y: -40, t: 0, ghost: true, sway: R0() * 6 });
  if (o.first) bookBump = 1.2;
  if (!calm) shake = Math.max(shake, ITEMS[o.id].heavy ? 1 : 0.4);
}
/** El alma en pena de la cosa, camino del cielo. */
function drawGhost(c, f) {
  const k = f.t / 2.4; c.save(); c.globalAlpha = Math.min(1, (1 - k) * 2.2) * 0.95; c.translate(f.x + 14 * Math.sin(f.t * 4 + f.sway), f.y - 190 * k); const w = Math.sin(f.t * 16) * 0.3;
  for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.translate(13, 0); c.rotate(-0.4 + w); ot(c, "M0 4C6-14 24-16 26-10C28-2 14 8 0 4Z", "#fff", 2.6); c.restore(); }
  ot(c, "M-15 16C-18-22 18-22 15 16Q10 10 6 16Q0 10-6 16Q-10 10-15 16Z", "#fff", 2.8); drawFace(c, 0, -2, 0.72, "oro"); ring(c, 0, -25, 10, 3.4, 5.4); ring(c, 0, -25, 10, 3.4, 2.6, C.yel); c.restore();
}

/* ================================================================== Sonido */
let audio, loud = true, hissing, lastCoin = 0;
const tone = (freq, dur, vol, type = "sine", when = 0, to = freq) => {
  if (!loud || !audio) return;
  const t = audio.currentTime + when, o = audio.createOscillator(), a = audio.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(a).connect(audio.destination); o.start(t); o.stop(t + dur);
};
const hiss = (freq, q, dur, vol, when = 0) => {
  if (!loud || !audio) return;
  if (!hissing) { hissing = audio.createBuffer(1, audio.sampleRate, audio.sampleRate); const d = hissing.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R0() * 2 - 1; }
  const t = audio.currentTime + when, s = audio.createBufferSource(), f = audio.createBiquadFilter(), a = audio.createGain();
  s.buffer = hissing; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q; a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(a).connect(audio.destination); s.start(t, R0() * 0.5); s.stop(t + dur);
};
const clink = (n, lo, hi, vol, span) => { for (let i = 0; i < n; i++) tone(between0(lo, hi), between0(0.06, 0.25), vol, "sine", R0() * span); };
const splat = () => { hiss(500, 0.7, 0.18, 0.7); tone(210, 0.16, 0.25, "sine", 0, 60); hiss(1400, 1.5, 0.1, 0.3, 0.07); };
const thud = () => { tone(95, 0.3, 0.5, "sine", 0, 45); hiss(300, 0.6, 0.18, 0.7); };
const sound = {
  copa() { hiss(6500, 0.8, 0.18, 0.3); clink(12, 2600, 6500, 0.05, 0.3); }, taza() { hiss(3000, 0.9, 0.14, 0.4); clink(8, 1100, 2800, 0.07, 0.22); },
  cactus() { hiss(700, 0.7, 0.2, 0.7); clink(4, 600, 1300, 0.07, 0.15); tone(420, 0.25, 0.1, "sine", 0.35, 180); },
  reloj() { hiss(2200, 1, 0.12, 0.4); for (let i = 0; i < 22; i++) tone(i % 2 ? 2100 : 2350, 0.07, 0.05, "square", i * 0.055); tone(300, 0.6, 0.12, "triangle", 0.2, 900); },
  jarron() { hiss(2400, 0.6, 0.35, 0.6); clink(20, 900, 4200, 0.07, 0.55); tone(140, 0.25, 0.3, "sine", 0, 60); },
  joya() { sound.copa(); [880, 1175, 1568].forEach((f, i) => tone(f, 0.3, 0.07, "triangle", 0.25 + i * 0.09)); },
  huevo: splat, tarta() { splat(); thud(); }, mermelada() { splat(); clink(8, 1200, 3200, 0.06, 0.25); }, leche() { sound.copa(); splat(); }, platos() {}, plate(i) { hiss(2600 + i * 500, 0.8, 0.16, 0.45); clink(6, 1000 + i * 300, 3400, 0.07, 0.14); },
  sopera() { sound.jarron(); splat(); }, tintero() { sound.copa(); splat(); }, libro() { thud(); hiss(4000, 0.5, 0.5, 0.05, 0.1); }, nieve() { sound.copa(); clink(10, 3000, 7000, 0.03, 1.2); },
  mundo() { thud(); tone(300, 0.4, 0.12, "triangle", 0.05, 180); }, busto() { thud(); sound.jarron(); }, arena() { sound.copa(); hiss(5000, 0.4, 0.9, 0.12, 0.1); },
  boing() { tone(160, 0.35, 0.25, "triangle", 0, 420); }, tap() { tone(230, 0.07, 0.16, "triangle", 0, 130); }, place() { tone(180, 0.09, 0.2, "triangle", 0, 110); }, ouch() { tone(620, 0.22, 0.08, "sawtooth", 0, 980); },
  coin() { if (audio && audio.currentTime - lastCoin > 0.035) { lastCoin = audio.currentTime; tone(1760, 0.09, 0.045, "triangle"); tone(2640, 0.12, 0.03, "sine", 0.03); } },
  purr() { for (let i = 0; i < 26; i++) hiss(130, 1.4, 0.05, 0.5, i * 0.042); }, mew() { tone(620, 0.16, 0.09, "triangle", 0, 1050); tone(1050, 0.3, 0.08, "triangle", 0.15, 560); },
  hiss() { hiss(4200, 0.8, 0.5, 0.22); }, achoo() { hiss(1500, 0.9, 0.22, 0.4); tone(500, 0.18, 0.15, "triangle", 0, 220); }, oink() { tone(170, 0.09, 0.2, "sawtooth", 0, 250); tone(210, 0.12, 0.2, "sawtooth", 0.11, 140); }, meow() { tone(520, 0.22, 0.1, "triangle", 0, 860); tone(860, 0.4, 0.09, "triangle", 0.2, 420); },
  buy() { [523, 659, 784].forEach((f, i) => tone(f, 0.18, 0.08, "triangle", i * 0.07)); },
};
