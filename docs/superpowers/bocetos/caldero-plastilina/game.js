// ---------- La escena: 1440 × 470. Todo lo que se ve se puede tocar.
const W = 1440, H = 470, FLOOR = 418;
const POT = { x: 700, y: 262, rx: 176, ry: 48 };
const MEASURE_CELLS = Math.round(SIZE * 0.17), BOTTLE_CELLS = Math.round(SIZE * 0.32), PURE = 0.6;
const G = 1500;
const rnd = (a, b) => a + Math.random() * (b - a), pick = (list) => list[Math.floor(Math.random() * list.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const slow = matchMedia("(prefers-reduced-motion: reduce)").matches;
const cv = document.getElementById("scene"), c = cv.getContext("2d");
const brew = new Brew(Math.random);
const NAMES = ["", "roja", "amarilla", "azul", "naranja", "verde", "morada", "un mejunje"];

let now = 0, frame = 0, boil = 0, coins = 0, heat = 0.15, wobble = 0, wobbleV = 0;
const ptr = { x: W / 2, y: 60, vx: 0, vy: 0, down: false, in: false };
let held = null, hover = null;
const items = [], bits = [], bubbles = [], money = [], plates = [];
const spoon = { x: POT.x - 60, y: POT.y - 6 };
const bowls = [1, 2, 3].map((hue, i) => ({ hue, x: 318 + i * 66, y: 332, full: 3, wait: 0 }));
const rack = [968, 1000, 1032].map((x) => ({ x, y: 366, full: true, wait: 0 }));
const bellows = { x: 902, y: 424, press: 0 };
const moon = { x: 560, y: 74, dy: 0, v: 0, wait: 0 };
const lamp = { on: true };
const shrooms = [[40, 440, 1], [592, 452, 0.75], [1186, 452, 0.85]].map(([x, y, k]) => ({ x, y, k, sq: 0, v: 0 }));
const hut = { sq: 0, v: 0 };
let bat = null, batIn = 24, nextIn = 1.2;

// ---------- La gente
const eyes = (y, dx, r = 1) => ({ eyes: [[-dx, y], [dx, y]], r });
const CAST = {
  retama: { perch: 62, body: "retama-body", head: "retama-head", neck: -122, top: "retama-hat", topY: -30, under: "shroom", tall: 232, wide: 78, ...eyes(-3, 14), nose: ["ball-peach", 11, 0.62], mouth: 24 },
  centella: { perch: 46, body: "centella-body", head: "centella-head", neck: -88, top: "centella-hat", topY: -30, under: "flame2", tall: 200, wide: 64, ...eyes(-1, 14, 1.1), nose: ["ball-pale", 13, 0.5], mouth: 23 },
  bruma: { perch: 58, body: "bruma-body", head: "bruma-head", neck: -178, top: "bruma-hat", topY: -30, under: "bat", tall: 290, wide: 58, ...eyes(-2, 13, 0.95), nose: ["ball-sage", 14, 0.75], mouth: 34 },
  knight: { body: "knight-body", head: "knight-head", neck: -106, top: "knight-top", topY: -36, half: 52, size: 0.95, under: "heart", tall: 186, wide: 56, ...eyes(0, 14, 0.8), nose: null, mouth: null },
  king: { body: "king-body", head: "king-head", neck: -108, top: "king-top", topY: -30, half: 66, size: 0.92, under: "food1", tall: 172, wide: 66, ...eyes(-6, 13), nose: ["ball-peach", 7, 0.62], mouth: 24 },
  ghost: { body: "ghost-body", neck: -104, top: "ghost-top", topY: -40, half: 54, size: 0.95, under: "star", tall: 178, wide: 56, ...eyes(-4, 17, 1.15), nose: null, mouth: 20 },
  snail: { size: 0.8, half: 72, body: "snail-body", neck: -92, faceX: -74, flip: true, top: "snail-top", topY: -14, topX: 74, under: "coin", tall: 130, wide: 84, ...eyes(-4, 11), stalks: true, nose: null, mouth: 42 },
  cat: { top: null, tall: 60, wide: 46, ...eyes(-2, 13, 0.75) },
};
const actor = (kind, x, y, more = {}) => ({ kind, x, y, sq: 0, vs: 0, hat: { x: 0, y: 0, vx: 0, vy: 0 }, blink: rnd(1, 4), fx: null, drink: 0, lift: 0, mood: "smile", ...more });
const witches = { retama: actor("retama", 384, 398), centella: actor("centella", 806, 262), bruma: actor("bruma", 1000, 398) };
const cat = actor("cat", 556, 432, { state: "nap", dir: 1, goal: null, vy: 0, t: 0 });
const guests = [];
/** Cada cliente ocupa su ancho en la cola. */
const slot = (i) => guests.slice(1, i + 1).reduce((x, g, j) => x + CAST[guests[j].kind].half + CAST[g.kind].half, 1058 + CAST[guests[0].kind].half);
let served = 0, came = 0;
const everyone = () => [...Object.values(witches), ...guests, cat];
const seen = new Set();

// ---------- Ruiditos de plastilina
let audio = null, sound = true;
function noise(kind) {
  if (!sound || !audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  const [type, from, to, len, vol] = { plop: ["sine", 420, 110, 0.16, 0.2], pop: ["sine", 700, 1300, 0.06, 0.1], squish: ["triangle", 170, 90, 0.12, 0.16], ding: ["sine", 1180, 1760, 0.18, 0.08], puff: ["sawtooth", 90, 50, 0.22, 0.05], glug: ["sine", 240, 520, 0.13, 0.16], boing: ["triangle", 180, 420, 0.2, 0.13] }[kind];
  o.type = type; o.frequency.setValueAtTime(from * rnd(0.92, 1.08), t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
}

// ---------- Trozos que saltan
const bit = (name, x, y, o = {}) => bits.length < 160 && bits.push({ name, x, y, vx: 0, vy: 0, g: G, r: 0, vr: 0, k: 1, t: 0, life: 0.9, ...o });
function splash(x, y, hue, n = 9) {
  for (let i = 0; i < n; i++) bit("drop", x + rnd(-14, 14), y, { hue, vx: rnd(-170, 170), vy: rnd(-460, -170), k: rnd(0.5, 1.1), life: 0.8 });
}
const smoke = (name, x, y, o = {}) => bit(name, x, y, { g: -120, vx: rnd(-20, 20), vy: -40, k: rnd(0.4, 0.8), life: 1.1, grow: 0.7, ...o });
function pay(x, y, n) {
  for (let i = 0; i < n; i++) money.push({ x, y, vx: rnd(-190, 60), vy: rnd(-520, -260), t: 0, worth: 1, floor: FLOOR + rnd(6, 26) });
}
const poke = (a, v = 7) => { a.vs += v; };

// ---------- Hablar: letras apretadas en una placa de plastilina
const plateCache = new Map();
function plate(text) {
  if (plateCache.has(text)) return plateCache.get(text);
  const lines = text.split("\n"), k = 2, can = document.createElement("canvas"), x = can.getContext("2d");
  x.font = "700 21px Rotulo"; const w = Math.max(...lines.map((l) => x.measureText(l).width)) + 58, h = lines.length * 25 + 36;
  can.width = w * k; can.height = (h + 24) * k; x.scale(k, k);
  x.filter = "url(#m)"; x.fillStyle = COL.cream; x.beginPath(); x.roundRect(9, 9, w - 18, h - 18, 17); x.moveTo(w / 2 + 14, h - 18); x.lineTo(w / 2 + 2, h + 13); x.lineTo(w / 2 - 14, h - 18); x.fill(); x.filter = "none";
  x.font = "700 21px Rotulo"; x.textAlign = "center";
  lines.forEach((l, i) => { const y = 38 + i * 25; x.fillStyle = "#fffdf6"; x.fillText(l, w / 2 + 0.8, y + 1.3); x.fillStyle = "#4a2a22"; x.fillText(l, w / 2, y); });
  plateCache.set(text, { can, w, h: h + 24 }); return plateCache.get(text);
}
let speech = null;
function say(who, text, seconds = 3.4) { speech = { who, text, until: now + seconds, born: now }; }

// ---------- El líquido: vetas de plastilina con su canto
const TW = 320, TH = 88, liq = document.createElement("canvas"); liq.width = TW; liq.height = TH;
const lx = liq.getContext("2d"), pix = lx.createImageData(TW, TH), top1 = new Float32Array(TW * TH), who1 = new Uint8Array(TW * TH), who2 = new Uint8Array(TW * TH), edge = new Float32Array(TW * TH);
const RGB = ["#43364e", ...HUE.slice(1)].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
const map = []; for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
  const u = ((x + 0.5) / TW) * 2 - 1, v = ((y + 0.5) / TH) * 2 - 1; if (u * u + v * v > 1) continue;
  const gx = clamp(u * RADIUS + MIDDLE, 0, N - 1.01), gy = clamp(v * RADIUS + MIDDLE, 0, N - 1.01), ix = Math.floor(gx), iy = Math.floor(gy); map.push([y * TW + x, iy * N + ix, gx - ix, gy - iy]);
}
const soft = Array.from({ length: 8 }, () => new Float32Array(N * N)), tmp = new Float32Array(N * N);
function blur(a) { for (let pass = 0; pass < 2; pass++) { for (let i = N; i < N * N - N; i++) tmp[i] = (a[i] * 2 + a[i - 1] + a[i + 1] + a[i - N] + a[i + N]) / 6; a.set(tmp); } }
let lastBrew = -1;
function paintLiquid() {
  const has = [...new Set(brew.cells)]; for (const h of has) { const s = soft[h]; for (let i = 0; i < N * N; i++) s[i] = brew.cells[i] === h ? 1 : 0; blur(s); }
  for (const [at, i, fx, fy] of map) {
    let a = -1, b = 0, w = 0, z = 0;
    for (const h of has) { const s = soft[h], v = (s[i] * (1 - fx) + s[i + 1] * fx) * (1 - fy) + (s[i + N] * (1 - fx) + s[i + N + 1] * fx) * fy; if (v > a) { b = Math.max(a, 0); z = w; a = v; w = h; } else if (v > b) { b = v; z = h; } }
    top1[at] = Math.min(1, (a - b) * 1.6) * (w ? 1 : 0.35); who1[at] = w; who2[at] = z; edge[at] = 0.5 * Math.max(0, 1 - (a - b) / 0.16);
  }
  const d = pix.data;
  for (const [at] of map) {
    const nx = top1[at] - (top1[at + 1] ?? 0), ny = top1[at] - (top1[at + TW] ?? 0), s = -(nx + ny), l = clamp(0.86 + s * 1.7 + top1[at] * 0.16, 0.6, 1.3), A = RGB[who1[at]], B = RGB[who2[at]], q = edge[at], r = A[0] + (B[0] - A[0]) * q, g = A[1] + (B[1] - A[1]) * q, b = A[2] + (B[2] - A[2]) * q, shine = Math.min(70, Math.max(0, s - 0.03) * 420);
    d[at * 4] = Math.min(255, r * l + shine); d[at * 4 + 1] = Math.min(255, g * l + shine); d[at * 4 + 2] = Math.min(255, b * l + shine); d[at * 4 + 3] = 255;
  }
  lx.putImageData(pix, 0, 0);
}
const toBrew = (x, y) => [((x - POT.x) / POT.rx) * RADIUS + MIDDLE, ((y - POT.y) / POT.ry) * RADIUS + MIDDLE];
const inPot = (x, y, m = 1) => ((x - POT.x) / (POT.rx * m)) ** 2 + ((y - POT.y) / (POT.ry * m)) ** 2 < 1;
/** El color que manda, o 7 si no manda ninguno. 0 si casi no hay nada. */
function potHue(min = 0.12) {
  if (brew.filled < min) return 0;
  const s = brew.shares(), top = s.indexOf(Math.max(...s)); return s[top] >= PURE ? top + 1 : 7;
}
const pours = [];

// ---------- Lo que hace cada poción a quien la bebe
const LINES = {
  1: ["¡PICA!", "¡Aguaaa!"], 2: ["¿A que brillo?", "Me veo hasta yo."], 3: ["B-b-buenas.", "¿Quién ha abierto?"], 4: ["¡Hala, qué barba!", "Me tapa los pies."], 5: ["Croac.", "¿Croac?"], 6: ["¡Uy, que subo!", "Desde aquí se ve mi casa."], 7: ["Me noto aplastado.", "Soy una tortita."],
};
function enchant(a, hue, seconds = 9) {
  a.fx = { hue, t: 0, dur: a.leaves ? 99 : seconds }; a.mood = hue === 1 ? "oh" : hue === 7 ? "flat" : "smile"; poke(a, 9); noise("boing");
  if (hue === 5) for (let i = 0; i < 6; i++) smoke("puff", a.x + rnd(-40, 40), a.y - 60);
  const key = `${a.kind}${hue}`, first = !seen.has(key); seen.add(key);
  if (first) { bit("star", a.x, a.y - CAST[a.kind].tall, { vy: -260, g: 420, vr: 3, k: 1.2, life: 1.4 }); pay(a.x, a.y - 90, 2); }
  document.getElementById("vistas").textContent = `${seen.size} de 56`;
  if (a.kind === "cat") say(a, hue === 5 ? "¿Miau?" : hue === 1 ? "¡MIAAAU!" : "Miau.", 2.4); else say(a, pick(LINES[hue]), 2.8);
}
function give(a, bottle) {
  if (a.drink > 0 || (guests.includes(a) && a.state !== "wait")) return false;
  a.drink = 0.75; a.with = bottle.hue; a.mood = "oh"; noise("glug"); remove(bottle); return true;
}
function swallowed(a) {
  const hue = a.with; if (!CAST[a.kind]) return;
  if (guests.includes(a)) {
    a.leaves = true; const right = hue === a.wants; served++;
    enchant(a, hue); pay(a.x, a.y - 90, right ? 6 + (now - a.since < 30 ? 3 : 0) : 2);
    if (right) for (let i = 0; i < 4; i++) bit("heart", a.x + rnd(-40, 40), a.y - 120, { vy: rnd(-200, -90), g: 60, k: 0.8, life: 1.3 }); else say(a, pick(["No era esta, pero oye.", "Yo pedí otra. ¡Me la quedo!"]), 3);
    noise("ding"); a.state = "show"; a.stay = 3.2;
  } else enchant(a, hue);
}
const remove = (it) => { const i = items.indexOf(it); if (i >= 0) items.splice(i, 1); };

// ---------- El caldero
function dropIn(it) {
  noise("plop"); wobbleV += 2.4;
  if (it === cat) {
    const hue = potHue() || 3; splash(cat.x, POT.y - 6, brew.filled > 0.12 ? hue : 0, 20); cat.state = "fly"; cat.vx = -330; cat.vy = -760; cat.out = true; enchant(cat, hue === 7 ? 6 : hue); return;
  }
  if (it.type === "food") { if (brew.filled > 0.9) { say(witches.retama, "¡No cabe más!\nMoja una botella."); splash(it.x, POT.y, it.hue, 8); hop(it, 470); return; } splash(it.x, POT.y - 4, it.hue, 10); pours.push({ x: it.x, y: clamp(it.y, POT.y - 30, POT.y + 30), hue: it.hue, left: MEASURE_CELLS }); remove(it); lesson("food"); return; }
  if (it.hue) { splash(it.x, POT.y, it.hue, 14); if (it.hue < 4) pours.push({ x: it.x, y: POT.y, hue: it.hue, left: MEASURE_CELLS }); else for (let k = 0, b = toBrew(it.x, POT.y); k < 1; k++) fillWith(b, it.hue); remove(it); return; }
  const hue = potHue(0.28);
  if (!hue) { say(witches.retama, brew.filled < 0.05 ? "Está vacío, mi alma.\nTira comida." : "Con eso no llena.\nEcha más.", 3); hop(it, 850); return; }
  const [bx, by] = toBrew(it.x, POT.y), near = INSIDE.filter((i) => brew.cells[i]).map((i) => [Math.hypot((i % N) - bx, Math.floor(i / N) - by), i]).sort((a, b) => a[0] - b[0]).slice(0, BOTTLE_CELLS);
  for (const [, i] of near) brew.cells[i] = 0; brew.tally = null;
  it.hue = hue; it.sq = 0.4; splash(it.x, POT.y, hue, 7); noise("glug"); it.filledAt = now; lesson("bottle", hue);
  if (held !== it) hop(it, 838 + rnd(-24, 24));
}
/** Sale del caldero de un salto y cae delante, sin darle a nadie. */
function hop(it, x) { it.y = POT.y - 60; it.vy = -560; it.vx = (x - it.x) / 1.05; it.tame = it.front = true; }
function fillWith([x, y], hue) { const free = INSIDE.filter((i) => !brew.cells[i]).map((i) => [Math.hypot((i % N) - x, Math.floor(i / N) - y), i]).sort((a, b) => a[0] - b[0]).slice(0, MEASURE_CELLS * 2); for (const [, i] of free) brew.cells[i] = hue; brew.tally = null; }
/** Al remover, dos tintas cercanas se funden aunque no se toquen. Con fuego, mucho más deprisa. */
function melt(dt) {
  for (let k = (3000 + 70000 * heat ** 1.5) * dt; k > 0; k--) {
    const i = INSIDE[Math.floor(Math.random() * SIZE)], a = brew.cells[i]; if (!a) continue;
    const j = i + Math.round(rnd(-13, 13)) + N * Math.round(rnd(-13, 13)); if (!IS_INSIDE[j]) continue;
    const to = brew.made[a * 8 + brew.cells[j]]; if (to) { brew.cells[i] = brew.cells[j] = to; brew.tally = null; }
  }
}
function boilOver() {
  const hue = potHue(0.05) || 0; heat = 0.45; wobbleV += 9; noise("puff");
  for (let i = 0; i < 26; i++) splash(POT.x + rnd(-160, 160), POT.y - 20, hue, 1); for (let i = 0; i < 10; i++) smoke("soot", POT.x + rnd(-150, 150), POT.y - 40, { k: rnd(0.8, 1.5) });
  const w = witches.centella; w.hat.vy = -900; w.hat.vx = 160; w.mood = "oh"; w.moodAt = now + 2; poke(w, 12); say(w, "¡Que se saaale!", 2.6);
}
function blow() { bellows.press = 1; heat = Math.min(1.25, heat + 0.27); noise("puff"); for (let i = 0; i < 5; i++) bit("spark", 790 + rnd(-40, 20), 420, { vx: rnd(-190, -20), vy: rnd(-360, -150), g: 300, k: rnd(0.25, 0.45), life: 0.6 }); if (heat >= 1.2) boilOver(); lesson("blow"); }

// ---------- Aprender sin leer: una mano hace el gesto
const guide = { step: 0, idle: 0 };
function lesson(what, hue) {
  guide.idle = 0;
  if (guide.step === 0 && what === "food" && pours.length + brew.filled > 1 / 9) { guide.fed = (guide.fed ?? 0) + 1; if (guide.fed >= 2) { guide.step = 1; say(witches.bruma, "Ahora moja una botella."); } }
  else if (guide.step === 1 && what === "bottle") { guide.step = 2; say(witches.bruma, "Dásela a quien la pide."); }
  else if (guide.step === 3 && what === "stir" && brew.filled > 0.2) guide.stirred = true;
  if (what === "stir" && guide.step > 3 && !guide.fire && heat < 0.3 && brew.filled > 0.3 && !speech) { guide.fire = true; say(witches.centella, "Con fuego se mezcla antes.\nDale al fuelle.", 4); }
}
function demo() {
  if (held || guide.idle < 1.6) return null;
  const g = guests[0], full = items.find((i) => i.type === "bottle" && i.hue), at = guide.step === 2 && !full ? (brew.filled > 0.28 ? 1 : 0) : guide.step, t = (now % 2.2) / 2.2, go = (a, b, up) => { const k = clamp((t - 0.2) / 0.55, 0, 1), s = k * k * (3 - 2 * k); return { x: a[0] + (b[0] - a[0]) * s, y: a[1] + (b[1] - a[1]) * s - Math.sin(s * Math.PI) * up, a: t > 0.9 ? (1 - t) * 10 : Math.min(1, t * 8) }; };
  if (at === 0) return go([318, 318], [640, 240], 120);
  if (at === 1) return go([968, 326], [770, 256], 90);
  if (at === 2 && g) return go([full.x, full.y - 10], [g.x, g.y - 90], 60);
  if (guide.step === 3) { const h = potHue(0.28); if (h && h < 7) return null; if (brew.filled > 0.28) return { x: POT.x + Math.cos(now * 4) * 100, y: POT.y + Math.sin(now * 4) * 26, a: 1 }; }
  return null;
}

// ---------- Clientes
const KINDS = ["king", "knight", "snail", "ghost"];
function arrive() {
  const n = came++, kind = KINDS.filter((k) => !guests.some((g) => g.kind === k))[n % 2] ?? "ghost";
  const wants = [1, 4, 3, 5, 6][n] ?? 1 + Math.floor(Math.random() * 6);
  guests.push(actor(kind, W + 90, 416, { state: "in", wants, since: now }));
}

// ---------- Tocar: qué hay bajo la mano, de delante a atrás
const near = (x, y, r) => Math.hypot(ptr.x - x, ptr.y - y) < r;
function under() {
  for (let i = items.length - 1; i >= 0; i--) if (near(items[i].x, items[i].y - (items[i].type === "bottle" ? 26 : 0), 34)) return { type: "item", it: items[i] };
  if (bat && near(bat.x, bat.y, 58)) return { type: "bat" };
  if (cat.state !== "fly" && near(cat.x, cat.y - 28, 48)) return { type: "cat" };
  for (const s of shrooms) if (near(s.x, s.y - 20 * s.k, 24 * s.k)) return { type: "shroom", it: s };
  if (near(bellows.x + 4, bellows.y - 38, 48)) return { type: "bellows" };
  for (const b of bowls) if (Math.abs(ptr.x - b.x) < 33 && ptr.y > b.y - 52 && ptr.y < b.y + 36) return { type: "bowl", it: b };
  for (const b of rack) if (b.full && Math.abs(ptr.x - b.x) < 17 && ptr.y > b.y - 72 && ptr.y < b.y + 6) return { type: "rack", it: b };
  if (inPot(ptr.x, ptr.y, 1.02) || (Math.abs(ptr.x - spoon.x - 16) < 26 && ptr.y > spoon.y - 180 && ptr.y < spoon.y)) return { type: "spoon" };
  for (const a of [...guests].reverse().concat(witches.bruma, witches.retama, witches.centella)) {
    const k = CAST[a.kind], y = a.y + (a.lifted ?? 0); if (Math.abs(ptr.x - a.x) > k.wide || ptr.y > y || ptr.y < y - k.tall) continue;
    if (k.top && ptr.y < y + k.neck + k.topY + 6) return { type: "hat", it: a }; return { type: "actor", it: a };
  }
  if (near(moon.x, moon.y + moon.dy, 46)) return { type: "moon" };
  if (near(1396 - 36, 262, 34)) return { type: "lamp" };
  if (ptr.x > 80 && ptr.x < 305 && ptr.y > 190 && ptr.y < 412) return { type: "hut" };
  return null;
}
const grabItem = (it) => { held = it; it.held = true; it.tame = it.front = false; it.rest = 0; it.vx = it.vy = 0; it.skip = everyone().find((a) => over(a, it)) ?? null; if (!items.includes(it)) items.push(it); };
const over = (a, it) => { const k = CAST[a.kind], y = a.y + (a.lifted ?? 0); return Math.abs(it.x - a.x) < k.wide && it.y < y + 6 && it.y > y - k.tall; };
const POKES = {
  retama: ["¡Ay, que me hundes!", "Come algo, que te veo flaco.", "La mano, fuera de la masa."], centella: ["Je, je. Otra vez.", "¡Dale al fuelle!", "¿Y si la probamos en el gato?"], bruma: ["No.", "Tienes el dedo frío.", "Me has dejado la huella."],
  king: ["¡Soy el rey!", "Con cuidado, que destiño."], knight: ["Clonc.", "¿Quién va?"], ghost: ["Uuuh. ¿Cuela?", "Eso ha sido raro."], snail: ["Voy, voy.", "Llevo aquí desde ayer."],
};
function press() {
  audio ??= new AudioContext(); const h = under(); if (!h) return; const a = h.it;
  guide.idle = 0;
  if (h.type === "item") return grabItem(a);
  if (h.type === "bowl") { if (!a.full) return say(witches.retama, "Espera, que la modelo."); a.full--; a.wait = 1.1; noise("squish"); return grabItem({ type: "food", hue: a.hue, x: ptr.x, y: ptr.y, r: 0, sq: 0.25, vs: 0 }); }
  if (h.type === "rack") { a.full = false; a.wait = 1.6; noise("squish"); return grabItem({ type: "bottle", hue: 0, x: ptr.x, y: ptr.y + 20, r: 0, sq: 0.2, vs: 0 }); }
  if (h.type === "cat") { cat.press = now; cat.from = { x: ptr.x, y: ptr.y }; held = cat; cat.pet = true; return; }
  if (h.type === "bellows") return blow();
  if (h.type === "spoon") { held = spoon; return; }
  if (h.type === "bat") { noise("squish"); pay(bat.x, bat.y, 5); if (bat.food) items.push({ type: "food", hue: bat.food, x: bat.x, y: bat.y, vx: 40, vy: -100, r: 0, sq: 0, vs: 0 }); for (let i = 0; i < 5; i++) smoke("puff", bat.x, bat.y); bat.hit = true; bat.vy = -200; return; }
  if (h.type === "moon") { held = moon; moon.from = ptr.y - moon.dy; return; }
  if (h.type === "lamp") { lamp.on = !lamp.on; return noise("pop"); }
  if (h.type === "hut") { hut.v += 6; noise("squish"); for (let i = 0; i < 4; i++) smoke("puff", 254, 186, { k: rnd(0.6, 1) }); if (!speech) say(witches.retama, "En casa no hay nadie.\nEstamos todas aquí.", 2.6); return; }
  if (h.type === "shroom") { a.v += 9; noise("boing"); for (let i = 0; i < 3; i++) smoke("puff", a.x + rnd(-10, 10), a.y - 40 * a.k, { k: 0.35 }); return; }
  if (h.type === "hat") { held = a.hat; a.hat.held = true; a.hat.of = a; a.hat.from = { x: ptr.x - a.hat.x, y: ptr.y - a.hat.y }; a.mood = "oh"; noise("pop"); return; }
  if (h.type === "actor") { poke(a, 8); noise("squish"); a.dent = { x: ptr.x - a.x, y: ptr.y - a.y, t: 0 }; if (a.drink <= 0 && !a.fx) say(a, pick(POKES[a.kind]), 2.4); }
}
function release() {
  const it = held; held = null; if (!it) return;
  if (it === moon) { moon.v = -moon.dy * 9; if (moon.dy > 34 && moon.wait <= 0) { moon.wait = 18; noise("ding"); for (let i = 0; i < 6; i++) money.push({ x: moon.x + rnd(-30, 30), y: moon.y + 40, vx: rnd(-240, 300), vy: rnd(-160, 60), t: 0, worth: 1, star: true, floor: FLOOR + rnd(6, 26) }); } return; }
  if (it.of) { it.held = false; it.of.moodAt = now + 0.8; return noise("boing"); }
  if (it === cat) { if (cat.state !== "held") { cat.pet = false; for (let i = 0; i < 3; i++) bit("heart", cat.x + rnd(-20, 20), cat.y - 60, { vy: rnd(-170, -90), g: 30, k: 0.7, life: 1.2 }); noise("squish"); poke(cat, 5); say(cat, "Rrrrr.", 1.4); return; } cat.state = "fly"; cat.vx = clamp(ptr.vx, -900, 900); cat.vy = clamp(ptr.vy, -1000, 500); cat.out = false; return; }
  if (it === spoon) return;
  it.held = false; it.vx = clamp(ptr.vx, -1300, 1300); it.vy = clamp(ptr.vy, -1200, 900); it.free = now;
  // Recién mojada, o soltada sobre la boca: cae delante. Si no, se la bebería Centella, que está detrás.
  if (it.type === "bottle" && it.hue && (inPot(it.x, it.y, 1.12) || now - (it.filledAt ?? -9) < 0.5)) return hop(it, 838);
  const who = everyone().filter((a) => a !== it.skip && over(a, { x: it.x, y: it.y - 10 })).pop();
  if (who && it.type === "bottle" && it.hue) { if (give(who, it)) return; }
  // Un poco de puntería prestada: lo que va hacia el caldero, entra.
  const up = it.y - POT.y, t = (-it.vy + Math.sqrt(Math.max(0, it.vy ** 2 - 2 * G * up))) / G, lands = it.x + it.vx * t;
  if (t > 0 && it.y < POT.y + 20 && Math.abs(lands - POT.x) < 270 && (it.type === "food" || !it.hue)) { it.vx = (clamp(lands, POT.x - 118, POT.x + 118) - it.x) / Math.max(0.05, t); it.tame = true; } // Y nadie la para con la cabeza.
}

// ---------- El paso del tiempo
function spring(o, key, v, dt, k = 260, d = 13) { o[v] += (-k * o[key] - d * o[v]) * dt; o[key] += o[v] * dt; }
let tickAt = 0, bubbleAt = 0, smokeAt = 0;
function step(dt) {
  now += dt; guide.idle += dt; heat = Math.max(0.12, heat - dt * 0.05); bellows.press = Math.max(0, bellows.press - dt * 3.2);
  wobbleV += (-190 * wobble - 9 * wobbleV) * dt; wobble += wobbleV * dt;
  // Remover
  if (held === spoon) { const out = Math.max(1, Math.hypot((ptr.x - POT.x) / (POT.rx * 0.82), (ptr.y - POT.y) / (POT.ry * 0.74))), x = POT.x + (ptr.x - POT.x) / out, y = POT.y + (ptr.y - POT.y) / out, far = Math.hypot(x - spoon.x, y - spoon.y);
    if (far > 1) { const [ax, ay] = toBrew(spoon.x, spoon.y), [bx, by] = toBrew(x, y); brew.stir(bx, by, bx - ax, by - ay); melt(dt); lastBrew = -1; lesson("stir"); if (far > 14 && Math.random() < 0.16 && brew.filled > 0.1) splash(x, y - 6, pick([...brew.cells].filter(Boolean)), 1); spoon.x = x; spoon.y = y; } }
  brew.body = { drift: 1.5, calm: 1 + heat * 7, mix: 2.2 };
  for (const q of [...pours]) { const [x, y] = toBrew(q.x, q.y); brew.pour(x, y, q.hue, Math.min(26, q.left)); lastBrew = -1; if ((q.left -= 26) <= 0) pours.splice(pours.indexOf(q), 1); }
  if ((tickAt -= dt) <= 0) { tickAt = held === spoon ? 0.05 : 0.1; brew.tick(); lastBrew = -1; }
  if (brew.filled > 0.1 && (bubbleAt -= dt) <= 0) { bubbleAt = rnd(0.5, 1.1) / (0.25 + heat * 1.9); if (bubbles.length < 14) bubbles.push({ x: POT.x + rnd(-130, 130), y: POT.y - 4, k: 0.1, big: rnd(0.45, 1), t: 0, w: rnd(0, 6), hue: potHue() }); }
  for (const b of [...bubbles]) { b.t += dt; b.k = Math.min(b.big, b.k + dt * 0.9); if (b.k >= b.big * 0.8) { b.y -= (34 + 40 * b.big) * dt; b.x += Math.sin(b.t * 2.2 + b.w) * 22 * dt; } if (b.y < 8 || b.t > 9) bubbles.splice(bubbles.indexOf(b), 1); else if (!held && b.y < POT.y - 36 && near(b.x, b.y, 34 * b.k + 5)) { bubbles.splice(bubbles.indexOf(b), 1); noise("pop"); splash(b.x, b.y, b.hue, 5); coins++; bit("n+", b.x - 9, b.y, { vy: -90, g: 0, k: 0.5, life: 0.8 }); bit("n1", b.x + 9, b.y, { vy: -90, g: 0, k: 0.5, life: 0.8 }); } }
  if ((smokeAt -= dt) <= 0) { smokeAt = 1.1; smoke("puff", 254, 184, { k: 0.45, vx: 12, life: 2, g: -20 }); }
  // Lo que se lleva en la mano, lo que vuela y lo que cae
  for (const it of [...items]) {
    spring(it, "sq", "vs", dt);
    if (it.held) { const bx = it.x; it.x += (ptr.x - it.x) * Math.min(1, dt * 26); it.y += (ptr.y + (it.type === "bottle" ? 26 : 0) - it.y) * Math.min(1, dt * 26); it.r += (clamp((it.x - bx) / dt / 1500, -0.6, 0.6) - it.r) * Math.min(1, dt * 10);
      if (it.type === "bottle" && !it.hue && inPot(it.x, it.y, 0.94) && it.y > POT.y - 24) { if (potHue(0.28)) dropIn(it); else if (!speech) say(witches.retama, brew.filled < 0.05 ? "Está vacío, mi alma.\nTira comida." : "Con eso no llena.\nEcha más.", 2.4); } continue; }
    if (it.rest) { it.rest += dt; if (it.type === "food" && it.rest > 1 && cat.state === "nap" && !cat.fx) { cat.state = "chase"; cat.goal = it; } if (it.rest > 40) remove(it); continue; }
    const was = it.y; it.vy += G * dt; it.x += it.vx * dt; it.y += it.vy * dt; it.r += it.vx * dt * 0.012;
    if (it.vy > 0 && was <= POT.y + 6 && it.y > POT.y - 8 && inPot(it.x, POT.y, 0.98) && !it.front) { dropIn(it); continue; }
    if (it.y > POT.y + 20 && !it.front) { it.front = true; }
    const who = !it.tame && now - it.free > 0.08 && Math.hypot(it.vx, it.vy) > 200 && everyone().find((a) => a !== it.skip && a.state !== "in" && over(a, it));
    if (who && it.type === "bottle" && it.hue && give(who, it)) continue;
    if (who && it.type === "food" && who !== cat && Math.abs(it.vx) > 260) { poke(who, 10); noise("squish"); splash(it.x, it.y, it.hue, 8); who.mood = "oh"; who.moodAt = now + 1; who.hat.vy -= 420; it.vx *= -0.35; it.vy = -260; it.skip = who; say(who, pick(["¡Oye!", "¡Con la comida no se juega!", "¡Me has dado!"]), 1.8); }
    if (it.x < 20 || it.x > W - 20) { it.vx *= -0.5; it.x = clamp(it.x, 20, W - 20); }
    const floor = FLOOR + 20; if (it.y > floor - (it.type === "food" ? 16 : 0)) { it.y = floor - (it.type === "food" ? 16 : 0); if (Math.abs(it.vy) > 160) { it.vs += 5; it.vy *= -0.42; it.vx *= 0.6; noise("squish"); } else { it.vx *= 0.86; it.vy = 0; if (Math.abs(it.vx) < 12) { it.rest = 0.01; it.r = it.type === "bottle" ? 0 : it.r; } } }
  }
  for (const m of [...money]) { m.t += dt; if (m.go) { m.x += (72 - m.x) * Math.min(1, dt * 9); m.y += (396 - m.y) * Math.min(1, dt * 9); if (near2(m, 72, 396, 26)) { money.splice(money.indexOf(m), 1); coins += m.worth; signV += 3; if (Math.random() < 0.5) noise("ding"); } continue; }
    m.vy += (m.star ? 500 : G) * dt; m.x += m.vx * dt; m.y += m.vy * dt; if (m.y > m.floor) { m.y = m.floor; m.vy *= -0.45; m.vx *= 0.6; } m.x = clamp(m.x, 14, W - 14); if (m.t > 0.5 && (m.t > 3.4 || near(m.x, m.y, 44))) m.go = true; }
  spring(sign, "sq", "v", dt); signV && (sign.v += signV, signV = 0);
  for (const b of [...bits]) { b.t += dt; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; if (b.t > b.life || (b.name === "drop" && b.y > FLOOR + 24)) bits.splice(bits.indexOf(b), 1); }
  // La gente
  for (const a of everyone()) {
    spring(a, "sq", "vs", dt, 300, 11); a.blink -= dt; if (a.blink < -0.13) a.blink = rnd(1.6, 5); if (a.moodAt && now > a.moodAt) { a.mood = "smile"; a.moodAt = 0; }
    const t = a.hat; if (t.held) { t.x = ptr.x - t.from.x; t.y = ptr.y - t.from.y; t.vx = t.vy = 0; } else { t.vx += (-80 * t.x - 6 * t.vx) * dt; t.vy += (-80 * t.y - 6 * t.vy) * dt; t.x += t.vx * dt; t.y += t.vy * dt; if (t.y > 0) { if (t.vy > 160) poke(a, 3); t.y = 0; t.vy *= -0.3; } }
    if (a.dent && (a.dent.t += dt) > 1.6) a.dent = null;
    if (a.drink > 0 && (a.drink -= dt) <= 0) swallowed(a);
    const f = a.fx; a.lifted = 0; if (f) { f.t += dt; const h = f.hue;
      if (h === 1 && Math.random() < dt * 5) { smoke("soot", a.x + pick([-30, 30]), a.y + (CAST[a.kind].neck ?? -40), { k: 0.5 }); if (Math.random() < 0.6) bit("spark", a.x - 14, a.y + (CAST[a.kind].neck ?? -34) + 24, { vx: rnd(-300, -160), vy: rnd(-60, 40), g: -60, k: 0.5, life: 0.5, r: -1.4 }); if (a.sq > -0.05 && Math.random() < 0.3) poke(a, 4); }
      if (h === 3 && Math.random() < dt * 5) bit("flake", a.x + rnd(-40, 40), a.y - CAST[a.kind].tall, { vy: 40, g: 40, vx: rnd(-14, 14), k: rnd(0.5, 1), life: 1.4 });
      if (h === 6) a.lifted = -Math.min(1, f.t / 1.2) * (a.leaves && a.state === "out" ? 60 + f.t * 46 : 54) + Math.sin(now * 2.1) * 6;
      if (f.t > f.dur) { a.fx = null; a.mood = "smile"; if (h === 5 || h === 7) for (let i = 0; i < 5; i++) smoke("puff", a.x + rnd(-30, 30), a.y - 50); poke(a, 6); } }
  }
  if ((nextIn -= dt) <= 0 && guests.length < (guide.step < 3 ? 1 : 3)) { arrive(); nextIn = guide.step < 3 ? 1.4 : rnd(4, 8); }
  guests.forEach((g, i) => { const to = slot(i);
    if (g.state === "show") { if ((g.stay -= dt) <= 0) { g.state = "out"; if (guide.step === 2) { guide.step = 3; nextIn = 0.6; } } }
    else if (g.state === "out") { g.x += 130 * dt; if (guests.length) g.walk = true; if (g.x > W + 130) { guests.splice(guests.indexOf(g), 1); } }
    else { const d = to - g.x; g.walk = Math.abs(d) > 4; if (g.walk) g.x += Math.sign(d) * Math.min(Math.abs(d), 150 * dt); else if (g.state === "in") { g.state = "wait"; g.since = now; poke(g, 4); if (guide.step === 0) say(witches.retama, "Quiere la roja.\nÉchame dos tomates."); else if (guide.step === 3 && g.wants === 4 && !guide.told) { guide.told = true; say(witches.retama, "Naranja: tomate, limón\ny remover.", 5); } } } });
  if (guide.step === 3 && served >= 2) { guide.step = 4; say(witches.centella, "¿Y si se la damos al gato?", 4); }
  stepCat(dt);
  // El murciélago
  if (!bat && guide.step >= 3 && (batIn -= dt) <= 0) { const b = pick(bowls.filter((q) => q.full)) ?? bowls[0]; bat = { x: -60, y: 120, b, food: 0, t: 0, vy: 0 }; batIn = rnd(28, 44); }
  if (bat) { bat.t += dt; if (bat.hit) { bat.vy += G * dt; bat.y += bat.vy * dt; if (bat.y > H + 60) bat = null; } else { const [tx, ty] = bat.food ? [W + 90, 90] : [bat.b.x, bat.b.y - 44], d = Math.hypot(tx - bat.x, ty - bat.y); bat.x += ((tx - bat.x) / d) * 210 * dt; bat.y += ((ty - bat.y) / d) * 210 * dt + Math.sin(bat.t * 7) * 1.4; if (!bat.food && d < 16) { bat.food = bat.b.hue; bat.b.full = Math.max(0, bat.b.full - 1); bat.b.wait = 1.4; if (!speech) say(witches.retama, "¡Que me roba! ¡Dale!", 2.6); } if (bat.x > W + 70) bat = null; } }
  for (const b of bowls) if (b.full < 3 && (b.wait -= dt) <= 0) { b.full++; b.wait = 1.1; } for (const b of rack) if (!b.full && (b.wait -= dt) <= 0) b.full = true;
  for (const s of [...shrooms, hut]) spring(s, "sq", "v", dt, 260, 9);
  if (held === moon) moon.dy = clamp(ptr.y - moon.from, -10, 90); else { moon.v += (-150 * moon.dy - 5 * moon.v) * dt; moon.dy += moon.v * dt; } moon.wait -= dt;
  if (speech && now > speech.until) speech = null; ptr.vx *= 0.86; ptr.vy *= 0.86;
}
const near2 = (m, x, y, r) => Math.hypot(m.x - x, m.y - y) < r; const sign = { sq: 0, v: 0 }; let signV = 0;
function stepCat(dt) {
  cat.t += dt;
  if (held === cat) { if (cat.state !== "held" && Math.hypot(ptr.x - cat.from.x, ptr.y - cat.from.y) > 16) { cat.state = "held"; cat.pet = false; say(cat, "¿Miau?", 1.2); } if (cat.state === "held") { cat.x += (ptr.x - cat.x) * Math.min(1, dt * 22); cat.y += (ptr.y + 44 - cat.y) * Math.min(1, dt * 22); cat.swing = clamp(ptr.vx / 1600, -0.5, 0.5); } return; }
  if (cat.state === "fly") { const was = cat.y; cat.vy += G * dt; cat.x = clamp(cat.x + cat.vx * dt, 40, W - 40); cat.y += cat.vy * dt; if (!cat.out && cat.vy > 0 && was < POT.y && cat.y > POT.y - 10 && inPot(cat.x, POT.y, 0.95)) return dropIn(cat); if (cat.y > 432) { cat.y = 432; poke(cat, 9); noise("squish"); cat.state = "walk"; } return; }
  const go = (x, speed) => { const d = x - cat.x; cat.dir = d < 0 ? -1 : 1; cat.x += Math.sign(d) * Math.min(Math.abs(d), speed * dt); return Math.abs(d) < 5; };
  if (cat.state === "chase") { if (!items.includes(cat.goal) || cat.goal.held) { cat.state = "walk"; return; } if (go(cat.goal.x, 260)) { const { hue } = cat.goal; remove(cat.goal); noise("glug"); cat.state = "walk"; enchant(cat, hue, 7); } }
  else if (cat.state === "walk") { if (go(556, 110)) { cat.state = "nap"; cat.dir = 1; } }
}

// ---------- Dibujar
const put = (name, x, y, { r = 0, k = 1, sx = 1, sy = 1, a = 1 } = {}, to = c) => { const s = SPR[name]; to.save(); to.translate(x, y); if (r) to.rotate(r); to.scale(k * sx, k * sy); to.globalAlpha *= a; to.drawImage(s.img[boil % s.img.length], -s.ax, -s.ay, s.w, s.h); to.restore(); };
const shade = (x, y, rx, a = 0.26) => { c.fillStyle = `rgba(30,20,40,${a})`; c.beginPath(); c.ellipse(x, y, rx, rx * 0.17, 0, 0, 7); c.fill(); };
const step12 = (t) => Math.floor(t * 12) / 12;
function face(k, a, x, y, to) {
  const e = k, r = k.r, shut = a.blink < 0 || (a.kind === "cat" && a.state === "nap" && !a.pet && !near(a.x, a.y - 30, 170));
  for (const [dx, dy] of e.eyes) {
    if (k.stalks) { to.strokeStyle = COL.hay; to.lineWidth = 8; to.lineCap = "round"; to.beginPath(); to.moveTo(x + dx * 0.5, y + 34); to.lineTo(x + dx, y + dy); to.stroke(); }
    if (shut) { to.strokeStyle = a.kind === "cat" ? "#d9cfe6" : "rgba(40,20,20,.8)"; to.lineWidth = 2.6; to.lineCap = "round"; to.beginPath(); to.arc(x + dx, y + dy - 2, 6 * r, 0.3, 2.85); to.stroke(); continue; }
    put("eye", x + dx, y + dy, { k: r * 0.86 }, to);
    const ang = Math.atan2(ptr.y - (a.y + y), ptr.x - (a.x + x + dx)), far = Math.min(1, Math.hypot(ptr.x - a.x, ptr.y - a.y - y) / 90) * 4 * r;
    to.fillStyle = "#231a24"; to.beginPath(); to.arc(x + dx + Math.cos(ang) * far, y + dy + Math.sin(ang) * far, (a.mood === "oh" ? 3.2 : 4.6) * r, 0, 7); to.fill(); to.fillStyle = "#fff"; to.beginPath(); to.arc(x + dx + Math.cos(ang) * far - 1.5 * r, y + dy + Math.sin(ang) * far - 1.6 * r, 1.4 * r, 0, 7); to.fill();
  }
  if (k.mouth) { to.strokeStyle = "rgba(70,24,24,.85)"; to.lineWidth = 3; to.lineCap = "round"; to.beginPath(); if (a.mood === "oh") { to.fillStyle = "#4a1c22"; to.ellipse(x, y + k.mouth, 6.5, 8, 0, 0, 7); to.fill(); } else if (a.mood === "flat") { to.moveTo(x - 9, y + k.mouth); to.lineTo(x + 9, y + k.mouth); to.stroke(); } else { to.arc(x, y + k.mouth - 7, 10, 0.5, 2.64); to.stroke(); } }
  if (k.nose) put(k.nose[0], x, y + k.nose[1], { k: k.nose[2] }, to);
}
const off = document.createElement("canvas"); off.width = 560; off.height = 760; const ox = off.getContext("2d");
function drawActor(a) {
  const k = CAST[a.kind], f = a.fx, hue = f?.hue ?? 0, p = f ? Math.min(1, f.t / 0.7) : 0, t = step12(now), isCat = a.kind === "cat";
  let x = a.x, y = a.y + (a.lifted ?? 0), sx = (1 + a.sq * 0.5) * (k.size ?? 1), sy = (1 - a.sq * 0.5) * (k.size ?? 1), r = 0;
  if (hue === 5 || hue === 7) y -= (k.perch ?? 0) * p; // Las de detrás de algo se suben para que se vea.
  if (!slow) sy *= 1 + Math.sin(t * 2.2 + a.x) * 0.012;
  if (a.walk) { y -= Math.abs(Math.sin(t * 9)) * 9; r = Math.sin(t * 9) * 0.05; }
  if (hue === 3) x += Math.sin(now * 60) * 1.6; if (hue === 7) { sy *= 1 - 0.66 * p; sx *= 1 + 0.42 * p; } if (hue === 6) r = Math.sin(now * 1.7) * 0.09;
  const flat = a.kind === "centella" ? 0 : 1; if (flat) shade(a.x, isCat ? 434 : a.y + 2, k.wide * (a.lifted ? 0.7 : 1), a.lifted ? 0.14 : 0.26);
  if (hue === 2) put("rays", x, y + (k.neck ?? -34), { r: t * 0.7, k: (isCat ? 0.6 : 1) * p });
  const tint = ["", "grayscale(.85) sepia(1) hue-rotate(-42deg) saturate(5)", "grayscale(.85) sepia(1) saturate(4.5) brightness(1.2)", "grayscale(.85) sepia(1) hue-rotate(165deg) saturate(2.6) brightness(1.2)"][hue]; const to = tint ? ox : c;
  if (tint) { ox.setTransform(1, 0, 0, 1, 0, 0); ox.clearRect(0, 0, 560, 760); ox.setTransform(1.6, 0, 0, 1.6, 280, 700); }
  c.save(); c.translate(x, y); c.rotate(r); c.scale(sx, sy);
  if (hue === 5) { put("frog", 0, 0, { k: isCat ? 0.66 : 1 }, to); for (const s of [-1, 1]) { const q = isCat ? 0.66 : 1, fake = { ...a, blink: a.blink }; face({ eyes: [[s * 24 * q, -66 * q]], r: 1.15 * q }, fake, 0, 0, to); } if (k.top) put(k.top, a.hat.x, -88 + a.hat.y, { k: 0.72 }, to); }
  else if (isCat) drawCat(a, to, t);
  else {
    if (k.body) put(k.body, 0, 0, { sx: k.flip ? -1 : 1 }, to); if (k.head) put(k.head, 0, k.neck, {}, to);
    const fx = k.faceX ?? 0, lifted = Math.hypot(a.hat.x, a.hat.y) > 26, tx = k.topX ?? 0; if (k.top && lifted) put(k.under, fx + tx, k.neck + k.topY + 2, { k: k.under === "bat" ? 0.42 : k.under === "flame2" ? 0.55 : 0.8 }, to);
    if (k.top && a.kind !== "knight") { face(k, a, fx, k.neck, to); if (hue === 4) put("beard", fx, k.neck + (k.mouth ?? 20) - 8, { k: 0.86, sy: Math.min(1, f.t / 1.4) }, to); put(k.top, fx + tx + a.hat.x, k.neck + k.topY + a.hat.y, { r: a.hat.x * 0.004 }, to); }
    else { face(k, a, fx, k.neck, to); if (hue === 4) put("beard", fx, k.neck + 14, { k: 0.86, sy: Math.min(1, f.t / 1.4) }, to); put(k.top, fx + a.hat.x, k.neck + k.topY + a.hat.y, { r: a.hat.x * 0.004 }, to); }
    if (hue === 3) put("snowcap", fx + tx + a.hat.x, k.neck + k.topY - 12 + a.hat.y, { k: p }, to);
  }
  if (a.dent) { to.fillStyle = `rgba(40,16,30,${0.2 * (1 - a.dent.t / 1.6)})`; to.beginPath(); to.ellipse(a.dent.x, a.dent.y, 11, 13, 0.3, 0, 7); to.fill(); }
  if (tint) { if (p < 1) c.drawImage(off, -175, -437.5, 350, 475); c.save(); c.globalAlpha = p; c.filter = tint; c.drawImage(off, -175, -437.5, 350, 475); c.restore(); }
  if (a.drink > 0) put(`bottle${a.with}`, (k.faceX ?? 0) - 26, (k.neck ?? -34) + 16, { r: 1.9, k: 0.72 });
  c.restore();
}
function drawCat(a, to, t) {
  const d = a.dir, run = a.state === "chase" || a.state === "walk", hang = a.state === "held" || a.state === "fly", legs = run ? Math.sin(t * 16) * 0.6 : 0;
  if (hang) { to.save(); to.rotate((a.swing ?? 0) + (a.state === "fly" ? Math.sin(t * 14) * 0.3 : 0)); put("cat-tail", 0, -2, { r: 2.9 + Math.sin(t * 5) * 0.3 }, to); put("cat-body", 0, -24, { r: 1.57, k: 0.92 }, to); for (const [x, q] of [[-15, 0.5], [15, -0.5]]) { put("cat-leg", x, -46, { r: q + Math.sin(t * 9) * 0.2 }, to); put("cat-leg", x * 0.8, 2, { r: q * 0.5 }, to); } put("cat-head", 0, -66, {}, to); face({ eyes: [[-13, -2], [13, -2]], r: 0.8 }, { ...a, blink: 1, mood: "oh" }, 0, -66, to); to.restore(); return; }
  if (a.state === "nap" && !near(a.x, a.y - 30, 170) && !a.fx) { put("cat-tail", -34, -6, { r: -1.2 + Math.sin(t * 1.5) * 0.12 }, to); put("cat-body", 0, -20, {}, to); put("cat-head", 30, -20, { r: 0.16 }, to); face({ eyes: [[-13, -2], [13, -2]], r: 0.75 }, a, 30, -20, to); return; }
  put("cat-tail", -36 * d, -26, { sx: d, r: Math.sin(t * 3) * 0.2 }, to); for (const [x, q] of [[-24, 1], [-12, -1], [12, 1], [24, -1]]) put("cat-leg", x, -20, { r: q * legs }, to); put("cat-body", 0, -30, {}, to); put("cat-head", 32 * d, -50 + (a.pet ? 4 : 0), { r: a.pet ? 0.2 * d : 0 }, to); face({ eyes: [[-13, -2], [13, -2]], r: 0.75 }, a.pet ? { ...a, blink: -1 } : a, 32 * d, -50, to);
}
const big = (type, it) => (!held && hover?.type === type && (!it || hover.it === it) ? 1.07 : 1);
function draw() {
  const t = step12(now); c.clearRect(-40, -200, W + 80, H + 240);
  if (moon.dy !== undefined) { c.strokeStyle = "#f6e7c8"; c.lineWidth = 2; c.beginPath(); c.moveTo(moon.x, -4); c.lineTo(moon.x, moon.y + moon.dy - 40); c.stroke(); put("moon", moon.x, moon.y + moon.dy, { r: Math.sin(t * 0.9) * 0.06, k: big("moon"), a: moon.wait > 0 ? 0.75 : 1 }); }
  if (lamp.on) { const g = c.createRadialGradient(1360, 262, 6, 1360, 262, 150); g.addColorStop(0, "rgba(255,220,120,.6)"); g.addColorStop(1, "rgba(255,210,110,0)"); c.fillStyle = g; c.fillRect(1200, 100, 320, 330); }
  drawActor(witches.centella);
  put("ground", 20, 370); shade(186, 414, 96); put("hut", 194, 414, { sx: 1 + hut.sq * 0.3, sy: 1 - hut.sq * 0.3, k: 0.94 * (big("hut") === 1 ? 1 : 1.015) }); put("lamp", 1396, 418, { k: 0.8 * big("lamp"), a: 1 });
  // Caldero
  const wob = wobble * 0.012; shade(POT.x, 420, 236, 0.3); c.save(); c.translate(POT.x, 412); c.rotate(wob); c.translate(-POT.x, -412);
  c.fillStyle = "#241c2b"; c.beginPath(); c.ellipse(POT.x, POT.y - 2, 188, 56, 0, 0, 7); c.fill();
  if (lastBrew < 0) { paintLiquid(); lastBrew = 1; } c.imageSmoothingQuality = "high"; c.drawImage(liq, POT.x - POT.rx - 5, POT.y + 3 - POT.ry, POT.rx * 2 + 10, POT.ry * 2 + 4);
  c.lineCap = "round"; c.strokeStyle = "rgba(255,255,255,.16)"; c.lineWidth = 5; for (const [q, a, b] of [[0.86, 3.5, 4.3], [0.62, 3.7, 4.2], [0.9, 0.5, 1]]) { c.beginPath(); c.ellipse(POT.x, POT.y + 2, POT.rx * q, POT.ry * q, 0, a + Math.sin(t * 0.4) * 0.1, b); c.stroke(); }
  c.strokeStyle = "rgba(255,255,255,.5)"; c.lineWidth = 2.4; c.beginPath(); c.ellipse(spoon.x, spoon.y, 19, 7, 0, 0.4, 5); c.stroke();
  c.save(); c.beginPath(); c.rect(0, -200, W, spoon.y + 201); c.clip(); put("spoon", spoon.x, spoon.y + 6, { r: (spoon.x - POT.x) * 0.0016 + 0.02, k: big("spoon") === 1 ? 1 : 1.03 }); c.restore();
  for (const b of bubbles) if (b.y > POT.y - 34) drawBubble(b);
  put("pot", POT.x, POT.y); c.restore();
  put("logs", POT.x, 436, { k: 1.1 }); [-96, -58, -20, 18, 56, 94].forEach((x, i) => { const h = 0.5 + heat * 0.62 + Math.sin(t * 9 + i * 2.1) * 0.06; put(i % 2 ? "flame2" : "flame", POT.x + x, 432, { k: h, sx: 1.15, r: Math.sin(t * 6 + i) * 0.08 }); if (i % 2 === 0) put("spark", POT.x + x + 10, 432, { k: h * 0.8 }); });
  // Retama y la mesa
  drawActor(witches.retama); shade(384, 420, 130); put("log", 384, 414, { k: 0.86 }); for (const b of bowls) { const q = big("bowl", b); for (let i = 0; i < b.full; i++) put(`food${b.hue}`, b.x + [-13, 13, 0][i] * 0.9, b.y - [6, 6, 22][i], { k: 0.82 * q }); put("bowl", b.x, b.y, { k: 0.76 }); }
  drawActor(witches.bruma); shade(1000, 418, 62); put("stump", 1000, 412, { k: 1.25 }); for (const b of rack) if (b.full) put("bottle0", b.x, b.y, { k: 0.62 * big("rack", b) });
  for (const g of [...guests].reverse()) drawActor(g);
  guests.forEach((g, i) => { if (g.state !== "wait" || g.drink > 0) return; const k = CAST[g.kind], x = clamp(g.x + (k.faceX ? -30 : 0), 60, W - 58), y = g.y - k.tall - 34 + Math.sin(t * 2 + i) * 3; if (speech?.who === g) return; put("thought", x, y, { k: i ? 0.5 : 0.68 }); put(`bottle${g.wants}`, x, y - (i ? 24 : 32), { k: i ? 0.42 : 0.58 }); });
  shade(bellows.x + 4, 426, 48); put("bellows", bellows.x, bellows.y, { sx: -1 * big("bellows"), sy: (1 - bellows.press * 0.38) * big("bellows") });
  for (const s of shrooms) put("shroom", s.x, s.y, { k: s.k * big("shroom", s), sx: 1 + s.sq * 0.4, sy: 1 - s.sq * 0.4 });
  put("sign", 72, 452, { k: 0.84, sy: 1 - sign.sq * 0.12 }); const text = String(coins); [...text].forEach((d, i) => put(`n${d}`, 72 + (i - (text.length - 1) / 2) * 21, 399 + sign.sq * 4, { k: 0.64 }));
  if (held !== cat || cat.state !== "held") drawActor(cat);
  for (const m of money) put(m.star ? "star" : "coin", m.x, m.y, { sx: m.star ? 1 : Math.cos(step12(m.t) * 7) * 0.35 + 0.65, k: m.star ? 0.8 : 1 });
  for (const it of items) { if (!it.held && it.y < 420) shade(it.x, 440, 14, 0.12); const s = it.sq * 0.6, k = (it.type === "food" ? 1 : 0.78) * big("item", it); put(it.type === "food" ? `food${it.hue}` : `bottle${it.hue}`, it.x, it.y, { r: it.r, k, sx: 1 + s, sy: 1 - s }); if (it.filledAt && now - it.filledAt < 1.2) put("star", it.x + 24, it.y - 60, { k: 0.7 * (1 - (now - it.filledAt) / 1.2), r: now * 3 }); }
  for (const b of bubbles) if (b.y <= POT.y - 34) drawBubble(b);
  for (const b of bits) { const k = b.k * (b.grow ? 1 + b.t * b.grow : 1), a = Math.min(1, (b.life - b.t) * 4); if (b.name === "drop") { c.fillStyle = b.hue ? HUE[b.hue] : RGB0; c.beginPath(); c.arc(b.x, b.y, 6 * b.k, 0, 7); c.fill(); c.fillStyle = "rgba(255,255,255,.45)"; c.beginPath(); c.arc(b.x - 1.8 * b.k, b.y - 2 * b.k, 1.8 * b.k, 0, 7); c.fill(); } else if (b.name === "flake") { c.fillStyle = "#fff"; c.beginPath(); c.arc(b.x, b.y, 4 * b.k, 0, 7); c.fill(); } else put(b.name, b.x, b.y, { r: b.r, k, a }); }
  if (bat) { const f = Math.sin(t * 22); put("bat", bat.x, bat.y, { sy: 0.8 + f * 0.35, r: bat.hit ? bat.t * 5 : 0, k: big("bat") }); for (const s of [-1, 1]) { c.fillStyle = "#fff"; c.beginPath(); c.arc(bat.x + s * 5, bat.y - 3, 4, 0, 7); c.fill(); c.fillStyle = "#221"; c.beginPath(); c.arc(bat.x + s * 5 + 1, bat.y - 2, 2, 0, 7); c.fill(); } if (bat.food && !bat.hit) put(`food${bat.food}`, bat.x, bat.y + 30, { k: 0.8 }); }
  if (held === cat && cat.state === "held") drawActor(cat);
  if (speech) { const a = speech.who, k = CAST[a.kind], q = plate(speech.text), pop = Math.min(1, (now - speech.born) * 8), high = a.y + (a.lifted ?? 0) - k.tall - 6; const x = clamp(a.x + (k.faceX ?? 0), q.w / 2 + 4, W - q.w / 2 - 4), y = Math.max(q.h - 2, high); c.save(); c.translate(x, y); c.scale(0.7 + 0.3 * pop, 0.7 + 0.3 * pop); c.drawImage(q.can, -q.w / 2, -q.h, q.w, q.h); c.restore(); }
  const d = demo(); if (d) put("hand", d.x, d.y, { a: d.a * 0.95, k: 0.95 });
}
const RGB0 = "#5b4a68";
function drawBubble(b) { if (b.hue) { c.globalAlpha = 0.34; c.fillStyle = HUE[b.hue]; c.beginPath(); c.arc(b.x, b.y, 30 * b.k, 0, 7); c.fill(); c.globalAlpha = 1; } put("bubble", b.x, b.y, { k: b.k }); }

// ---------- La ventana: grande si estás, pequeña si trabajas
let size = 1, fit = 1, away = 0, always = false;
function resize() { const d = devicePixelRatio; fit = Math.min(1, innerWidth / W); cv.width = innerWidth * d; cv.height = Math.min(innerHeight, 640) * d; cv.style.width = innerWidth + "px"; cv.style.height = Math.min(innerHeight, 640) + "px"; }
const place = () => { const s = fit * size; return [s, innerWidth / 2 - (W / 2) * s, cv.height / devicePixelRatio - H * s]; };
function locate(e) { const [s, x, y] = place(), r = cv.getBoundingClientRect(), nx = (e.clientX - r.left - x) / s, ny = (e.clientY - r.top - y) / s; return [nx, ny]; }
function onMove(e) { const [x, y] = locate(e), dt = Math.max(0.008, (e.timeStamp - (ptr.at ?? 0)) / 1000); if (dt < 0.2) { ptr.vx = ptr.vx * 0.55 + ((x - ptr.x) / dt) * 0.45; ptr.vy = ptr.vy * 0.55 + ((y - ptr.y) / dt) * 0.45; } ptr.at = e.timeStamp; ptr.x = x; ptr.y = y; ptr.in = y > 0 && x > -20 && x < W + 20; if (ptr.in) away = 0; aim(); }
/** Lo que no se puede tocar deja pasar el clic a la ventana de detrás. Se mira al moverse, sin esperar al dibujo. */
function aim() { hover = ptr.in ? under() : null; cv.style.cursor = held ? "grabbing" : hover ? "grab" : "default"; cv.style.pointerEvents = held || hover ? "auto" : "none"; }
addEventListener("pointermove", onMove);
addEventListener("pointerdown", (e) => { if (e.target.closest("#mandos")) return; onMove(e); if (!hover) return; cv.setPointerCapture(e.pointerId); ptr.down = true; e.preventDefault(); press(); });
addEventListener("pointerup", () => { ptr.down = false; release(); }); addEventListener("pointercancel", () => { ptr.down = false; release(); });
let last = 0, lazy = 0;
function loop(ms) {
  requestAnimationFrame(loop); const dt = Math.min(0.05, (ms - last) / 1000); if (ptr.in) away = 0; else away += dt; const rest = !always && !held && away > 6; if (ms - last < (rest && size < 0.63 ? 110 : held || items.some((i) => !i.rest) ? 0 : 30)) return; last = ms;
  const want = rest ? 0.62 : 1; size += (want - size) * Math.min(1, dt * 9); if (Math.abs(want - size) < 0.004) size = want;
  for (let left = dt; left > 0; left -= 1 / 60) step(Math.min(left, 1 / 60)); frame++; boil = slow ? 0 : Math.floor(now * 5); aim();
  const [s, x, y] = place(), d = devicePixelRatio; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(s * d, 0, 0, s * d, x * d, y * d); draw();
}
addEventListener("resize", resize); resize();
document.getElementById("filtros").innerHTML = `<defs>${filters(9)}</defs>`;
document.getElementById("ruido").addEventListener("click", (e) => { sound = !sound; e.target.setAttribute("aria-pressed", sound); });
document.getElementById("fijo").addEventListener("click", (e) => { always = !always; e.target.setAttribute("aria-pressed", always); });
Promise.all([bake(), document.fonts.load("700 21px Rotulo")]).then(() => { window.listo = true; requestAnimationFrame(loop); }).catch((e) => { document.title = "ERROR " + e.message; });
