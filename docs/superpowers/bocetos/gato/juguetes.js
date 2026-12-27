/* ================================================================== Baúl, juguetes y bichos */
/** El mundo mide de W0 a W1; el suelo está en y = 0. */
const W0 = -168, W1 = 1406, CHEST = { x: -154, w: 162, top: -62 };
const TOYS = {
  ovillo: { x: -128, h: 38, name: "Ovillo", rule: "Lánzalo. Tira lo que golpea. El gato te lo devuelve; púlsalo para seguir el peloteo.", wait: 1 },
  agua: { x: -92, h: 58, name: "Pulverizador", rule: "Aparta al gato al momento, pero se ofende. También riega.", wait: 4 },
  atun: { x: -54, h: 34, name: "Lata de atún", rule: "Déjala en la repisa: va, come y se queda ronroneando ahí.", wait: 40 },
  hierba: { x: -18, h: 50, name: "Hierba gatera", rule: "Suéltala sobre el gato y verás.", wait: 50 },
};
/** Cuánto le falta a cada juguete para volver a asomar, y el agua que queda. */
let ready = {}, water = 1;
const TOY_ART = {
  ovillo(c) { vol(c, el(0, -18, 19), C.redD, C.red, -4, -4, (c) => line(c, "M-20-26Q-2-34 16-22M-20-16Q0-28 20-12M-16-6Q-2-18 14-2M-8-38Q-16-18-4 0M4-38Q14-20 8 0", 2.6, C.redD)); },
  agua(c) { vol(c, "M-9-36H9C10-26 15-24 15-14V-4Q15 0 11 0H-11Q-15 0-15-4V-14C-15-24-10-26-9-36Z", C.bluD, "#6fc3ff", -4, -1); ot(c, box(-9, -44, 18, 10, 3), "#fff", 2.6); ot(c, "M-24-56H8Q13-56 13-50V-43H-10L-13-48H-24Z", C.red, 2.6); ot(c, "M-11-43Q-18-38-15-30L-10-32Q-10-38-6-43Z", C.yel, 2.4); },
  atun(c) { vol(c, "M-22-22V-6Q-22 0 0 0T22-6V-22Z", C.yelD, C.yel, -4, 0); ot(c, el(0, -23, 22, 6), "#d5dcea"); ot(c, "M-11-10Q-3-17 6-10L12-14V-5L6-8Q-3-2-11-10Z", C.blu, 2.2); oval(c, -5, -10.500, 1.5, 1.5, "#fff"); line(c, "M-6-24h10", 2.4); },
  hierba(c) { for (const [x, a] of [[-7, -0.5], [0, 0], [7, 0.5]]) { c.save(); c.translate(x, -24); c.rotate(a); vol(c, "M0 4C-10-6-7-22 0-28C7-22 10-6 0 4Z", C.grnD, C.grn, -2, -2, null, 2.8); line(c, "M0 0V-18", 2, C.grnD); c.restore(); } vol(c, "M-16-26H16L13 0H-13Z", C.purD, "#c9a6ff", -4, -2); line(c, "M-15-19H15", 3, C.purD); },
};
const drawToy = (c, id) => stamp(c, `juguete ${id}`, -34, -66, 68, 76, TOY_ART[id]);
function drawChest(c, held, hover) {
  stamp(c, "baúl detrás", CHEST.x - 12, -132, CHEST.w + 24, 140, (c) => { vol(c, `M${CHEST.x + 2} ${CHEST.top}V-104Q${CHEST.x + 4}-122 ${CHEST.x + 24}-122H${CHEST.x + CHEST.w - 24}Q${CHEST.x + CHEST.w - 4}-122 ${CHEST.x + CHEST.w - 2}-104V${CHEST.top}Z`, C.tealD, C.teal, -5, -5); fill(c, box(CHEST.x + 14, -108, CHEST.w - 28, 50, 6), "#0c5a58"); });
  c.save(); c.beginPath(); c.rect(CHEST.x - 20, -300, CHEST.w + 40, 300 + CHEST.top + 10); c.clip();
  for (const [id, k] of Object.entries(TOYS)) {
    if (held === id || (id === "ovillo" && ball)) continue;
    const away = clamp((ready[id] ?? 0) / k.wait, 0, 1), up = hover === id && !away ? 12 : 0;
    c.save(); c.translate(k.x, CHEST.top + k.h * 0.42 - up + away * (k.h + 6)); drawToy(c, id); c.restore();
  }
  c.restore();
  stamp(c, "baúl delante", CHEST.x - 12, CHEST.top - 10, CHEST.w + 24, 80, (c) => {
    vol(c, box(CHEST.x, CHEST.top, CHEST.w, 62, 8), C.tealD, "#3fc4b8", -7, -5); for (const x of [CHEST.x + 22, CHEST.x + CHEST.w - 34]) ot(c, box(x, CHEST.top, 12, 62, 2), C.yel, 2.6);
    ot(c, box(CHEST.x + CHEST.w / 2 - 12, CHEST.top - 3, 24, 22, 5), C.yel, 2.8); oval(c, CHEST.x + CHEST.w / 2, CHEST.top + 7, 3, 4, INK); text(c, "JUGUETES", CHEST.x + CHEST.w / 2, -18, 17, "#fff", 6, INK, 900);
  });
}

/* ---- Ovillo: pelota con hilo que rebota en repisas, cosas y gato */
let ball = null, rally = { n: 0, t: 0 };
/** Premios del peloteo por toques seguidos. Cada toque va un poco más deprisa. */
const RALLY = { 3: 5, 6: 15, 10: 50, 20: 150, 40: 400 };
const flight = (t) => Math.max(0.55, t - rally.n * 0.03);
function throwBall(x, y, vx, vy) { ball = { x, y, vx, vy, r: 0, rest: 0, hit: {}, bat: 0, tail: [] }; rally.n = 0; g.ball = { x, y, lying: false, still: 0 }; }
function dropBall() { ball = null; g.ball = null; ready.ovillo = TOYS.ovillo.wait; }
function moveBall(dt, ev) {
  if (!ball) return;
  const b = ball, was = b.y, R = 18; b.vy += 1150 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += (b.vx / R) * dt; b.bat -= dt;
  let lying = false;
  if (b.x < W0 + R || b.x > W1 - R) { b.x = clamp(b.x, W0 + R, W1 - R); b.vx *= -0.7; }
  if (b.y < -575) { b.y = -575; b.vy = Math.abs(b.vy) * 0.5; }
  const stop = (y) => { b.y = y; if (b.vy > 90) b.vy *= -0.55; else { b.vy = 0; lying = true; } b.vx *= Math.exp(-1.2 * dt); if (Math.abs(b.vx) < 14) b.vx = 0; };
  BOARDS.forEach((s, i) => { if ((i === 0 || g.up.alta) && b.x > s.x0 && b.x < s.x1 && b.vy >= 0 && was <= s.y - R - 3 + 6 && b.y >= s.y - R - 6) { stop(s.y - R - 6); lying &&= "repisa"; } });
  if (b.y > -R) { stop(-R); lying &&= "suelo"; }
  // Contra las cosas
  if (Math.hypot(b.vx, b.vy) > 170) g.shelf.forEach((o, i) => {
    if (!o || b.hit[o.uid] > g.time) return; const y = BOARDS[levelOf(i)].y;
    if (Math.abs(b.x - slotX(i)) < 44 && b.y < y && b.y > y - tall(o) - 14) { b.hit[o.uid] = g.time + 0.5; o.depth = Math.min(o.depth, 1) - (Math.hypot(b.vx, b.vy) > 520 ? 1 : 0); push(g, i, "ball", ev); b.vx *= -0.45; b.vy = -Math.abs(b.vy) * 0.4 - 90; if (!g.shelf[i]) learn("ovillo", b.x, b.y); }
  });
  // Contra el gato: te lo devuelve
  const c = g.cat, cy = footing(c) - 62;
  if (b.bat <= 0 && Math.hypot(b.x - c.x, b.y - cy) < 74 && !c.hop && !["held", "boxed", "unbox", "startle", "sleep", "purr", "leap", "wet", "zoom", "eat"].includes(c.state)) batBall(ev);
  rally.t -= dt; if (rally.t <= 0) rally.n = 0;
  g.ball.x = b.x; g.ball.y = b.y; g.ball.lying = lying === "repisa" && !b.vx;
  b.rest = lying === "suelo" && !b.vx ? b.rest + dt : 0; if (b.rest > 5) dropBall();
  b.tail.push([b.x, b.y]); if (b.tail.length > 26) b.tail.shift();
}
function batBall() {
  const b = ball; if (!b) return;
  // Te lo manda a ti si tienes el ratón cerca; si no, hacia arriba y se entretiene solo
  const you = pointer.inside && pointer.y > -540 && pointer.y < -120 && Math.abs(pointer.x - b.x) < 700, fly = flight(1.05);
  b.vx = you ? (pointer.x - b.x) / fly : between0(-70, 70) + (g.cat.x < 630 ? 45 : -45); b.vy = you ? (pointer.y - b.y) / fly - 0.5 * 1150 * fly : -between0(520, 640);
  b.bat = 0.55; look.bat = 0.28; g.cat.side = Math.sign(b.vx) || 1; sound.boing(); touch(b);
}
/** Tu toque: un clic en el ovillo se lo manda al gato. */
function hitBall() {
  const b = ball; if (!b) return; const c = g.cat, fly = flight(0.95);
  b.vx = clamp((c.x - b.x) / fly, -700, 700); b.vy = clamp((footing(c) - 70 - b.y) / fly - 0.5 * 1150 * fly, -900, -200); b.bat = 0.2; b.rest = 0; sound.boing(); touch(b);
}
function touch(b) {
  rally.n++; rally.t = 4;
  if (rally.n > 1) { shout(b.x, b.y - 40, `×${rally.n}`); const prize = RALLY[rally.n]; if (prize) { learn("peloteo"); const won = cost(g, prize); g.floor += won; coins(clamp(b.x, 420, 860), won); } }
}
function drawBall(c) {
  const b = ball; if (!b) return;
  if (b.tail.length > 3) { const d = "M" + b.tail.map(([x, y], i) => `${(x + 5 * Math.sin(i * 0.9)).toFixed(1)} ${(y + 8).toFixed(1)}`).join("L"); line(c, P2(d), 7, CREMA); line(c, P2(d), 5); line(c, P2(d), 2.4, C.red); }
  c.save(); c.translate(b.x, b.y); c.rotate(b.r); c.translate(0, 18); drawToy(c, "ovillo"); c.restore();
}

/* ---- Agua */
let squirt = 0;
function spray0(dt, ev) {
  if (held?.kind !== "toy" || held.id !== "agua") { water = Math.min(1, water + dt / 14); return; }
  held.side = g.cat.x > held.x ? 1 : -1;
  if (water <= 0.02 || held.y > -120) return;
  water = Math.max(0, water - dt / 3.2);
  if ((squirt -= dt) <= 0) { squirt = 0.07; hiss(3800, 1, 0.09, 0.09); for (let i = 0; i < 2; i++) bits.push({ kind: "water", x: held.x + held.side * 30, y: held.y - 26, vx: held.side * between0(380, 560), vy: between0(-150, 40), r: 0, vr: 0, life: 0.75, bounce: 0, rad: 3, size: Math.round(between0(4, 7)) }); }
  for (const b of bits) {
    if (b.kind !== "water" || b.life < 0.05) continue;
    const c = g.cat;
    if (Math.abs(b.x - c.x) < 40 && Math.abs(b.y - footing(c) + 66) < 62) { b.life = 0.01; if (soak(g, held.x, ev)) { look.drip = 3; sound.hiss(); learn("ducha", c.x, footing(c) - 150); } continue; }
    if (g.fly && Math.hypot(b.x - g.fly.x, b.y - g.fly.y) < 34) { b.life = 0; swatFly(); continue; }
    g.shelf.forEach((o, i) => { if (!o || Math.abs(b.x - slotX(i)) > 30 || b.y > BOARDS[levelOf(i)].y || b.y < BOARDS[levelOf(i)].y - tall(o)) return; b.life = 0.01; for (const q of stackOf(o)) { if (q.id === "cactus") { q.age += 2.2; learn("regar", slotX(i), BOARDS[levelOf(i)].y - 120); } else q.age += 0.25; } sparkle(b.x, b.y, "#7fd4ff"); });
  }
}
const sparkle = (x, y, color = C.yel) => bits.push({ kind: "spark", x, y, vx: between0(-50, 50), vy: between0(-120, -30), r: R0() * 3, vr: 5, life: 0.5, bounce: 0, rad: -900, float: true, color });

/* ---- Mosca y ratón */
function drawFly(c, now) {
  const f = g.fly; if (!f) return; const buzz = f.sat > 0 ? 0 : 1;
  c.save(); c.translate(f.x + buzz * 7 * Math.sin(now * 13), f.y + buzz * 7 * Math.cos(now * 17)); c.scale(1.25, 1.25);
  if (buzz) { c.setLineDash([3, 6]); line(c, P2(`M${8 * Math.sin(now * 9)} 0q16 14 30 ${10 * Math.sin(now * 6)}t26 6`), 2.4, "#8a7f96"); c.setLineDash([]); }
  for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.rotate(-0.5 + (buzz ? 0.5 * Math.sin(now * 90) : 0.25)); ot(c, el(12, -7, 11, 6), "#e2f7ff", 2.2); c.restore(); }
  line(c, el(0, 0, 9, 10), 5, CREMA); ot(c, el(0, 0, 9, 10), "#5a4580", 2.6); for (const s of [-1, 1]) { ot(c, el(s * 6, -7, 5.500), C.red, 2.2); oval(c, s * 6 - 1.500, -9, 1.5, 1.5, "#fff"); }
  c.restore();
}
function swatFly() {
  const f = g.fly; if (!f) return; const won = flyPrize(g); g.fly = null; g.nextFly = between0(45, 80);
  tone(900, 0.12, 0.08, "square", 0, 200); spray(5, f.x, () => ({ kind: "spark", y: f.y, float: true, rad: -900, life: 0.5, color: C.red })); g.floor += won; coins(clamp(f.x, 420, 860), won); floats.push({ x: f.x, y: f.y, t: 0, text: "¡Zas!", sub: `+${short(won)}` }); learn("mosca", f.x, f.y - 60);
}
let rat = null, nextRat = 18;
function ratStep(dt) {
  if (!rat) {
    const old = bits.filter((b) => b.kind === "coin" && !b.fly && b.age > 6);
    if ((nextRat -= dt) <= 0 && old.length >= 3 && !g.up.vacuum) { rat = { x: 985, dir: -1, loot: 0, scared: false, stop: 0.5 }; nextRat = 35; hiss(5000, 4, 0.05, 0.1); } return;
  }
  const q = rat; if ((q.stop -= dt) > 0 && !q.scared) return;
  const near = q.loot || q.scared ? null : bits.filter((b) => b.kind === "coin" && !b.fly).sort((a, b) => Math.abs(a.x - q.x) - Math.abs(b.x - q.x))[0];
  const to = near ? near.x : 1040, d = to - q.x; q.dir = Math.sign(d) || q.dir; const v = q.scared ? 420 : q.loot ? 105 : 150; q.x += clamp(d, -v * dt, v * dt);
  if (near && Math.abs(near.x - q.x) < 14) { q.loot = near.worth; g.floor = Math.max(0, g.floor - near.worth); near.life = 0; q.stop = 0.7; }
  if (!near && Math.abs(to - q.x) < 8) rat = null;
}
function catchRat() {
  if (!rat || rat.scared) return; rat.scared = true; tone(1900, 0.14, 0.09, "square", 0, 2600); const won = rat.loot * 2 + cost(g, 10); g.floor += won; coins(rat.x, won); rat.loot = 0; floats.push({ x: rat.x, y: -60, t: 0, text: "¡Ladrón!", sub: `+${short(won)}` }); learn("raton", rat.x, -130);
}
function drawRat(c, now) {
  if (!rat) return; const hop = Math.abs(Math.sin(now * 18)) * 4; c.save(); c.translate(rat.x, -hop); c.scale(rat.dir * 1.15, 1.15);
  line(c, P2(`M-20-8Q-34-${6 + hop} -42-16`), 7); line(c, P2(`M-20-8Q-34-${6 + hop} -42-16`), 3, C.pnk);
  stamp(c, "ratón", -32, -40, 72, 46, (c) => { vol(c, "M-22-2C-28-22-4-32 10-26C22-22 32-12 34-6Q30 0 22 0H-18Z", "#7f86a8", "#b4bbd8", -4, -4); ot(c, el(4, -27, 9), "#ffb3c1", 2.8); fill(c, "M12-23C20-22 28-16 30-11L14-10Z", INK); oval(c, 21, -15, 3.6, 3.6, "#fff"); oval(c, 22, -15, 1.7, 1.7, INK); ot(c, el(34, -6, 3.4), C.pnk, 2); });
  if (rat.loot) { c.translate(36, -4); DRAW.coin(c, { r: 0, spin: 0 }); } c.restore();
}

/* ---- Pompones del rascador: se balancean y el gato de al lado les da */
const POMS = PERCH.slice(0, 3).map(([x, y]) => ({ x: x + (x > 94 ? 34 : -34), y: y + 13, len: 22, a: 0, v: 0, color: x > 94 ? C.yel : C.red }));
function movePoms(dt) { for (const p of POMS) { p.v += (-46 * Math.sin(p.a) - 1.1 * p.v) * dt; p.a += p.v * dt; } }
function drawPoms(c) { for (const p of POMS) { const x = p.x + p.len * Math.sin(p.a), y = p.y + p.len * Math.cos(p.a); line(c, P2(`M${p.x} ${p.y}L${x} ${y}`), 6, CREMA); line(c, P2(`M${p.x} ${p.y}L${x} ${y}`), 2.6); c.save(); c.translate(x, y + 4); stamp(c, "pompón " + p.color, -14, -14, 28, 28, (c) => ot(c, el(0, 0, 7.500), p.color, 2.6)); c.restore(); } }

/* ================================================================== Trucos: lo que vas descubriendo que se puede hacer */
const TRICKS = {
  mimo: ["Mimo", "¿Y si le acaricias la cabeza?"], nariz: ["Achís", "¿Y si le tocas la nariz?"], barriga: ["Trampa mortal", "¿Y si le tocas la barriga?"], cola: ["Fuuu", "¿Y si le tocas la cola?"],
  aupa: ["Aúpa", "Arrastra al gato."], aterriza: ["Aterrizaje forzoso", "Suelta al gato encima de algo."], caja: ["Si quepo, me siento", "A los gatos les gustan las cajas."],
  vuelo: ["Al vuelo", "Atrapa algo antes de que toque el suelo."], torre: ["Torre", "Pon tres cosas una encima de otra."], brillo: ["Brillo", "Frota una cosa sin pulsar."],
  ovillo: ["Buena puntería", "Tira algo con el ovillo."], peloteo: ["Peloteo", "Que el gato devuelva el ovillo tres veces."], ducha: ["Ducha", "Moja al gato."], regar: ["Jardinero", "¿Qué se puede regar?"],
  atun: ["A comer", "Deja la lata de atún en la repisa."], hierba: ["Hierba gatera", "Dale lo que hay en la bolsa morada."], mosca: ["Matamoscas", "Alguna mosca acabará viniendo."], raton: ["Al ladrón", "Deja monedas en el suelo un rato."],
  hipo: ["Hipo", "Toca la hucha cinco veces seguidas."], embiste: ["Embestida", "Pulsa la aspiradora."],
};
function learn(id) {
  if (g.tricks[id]) return;
  g.tricks[id] = true; const won = Math.round(cost(g, 15) + g.here * 0.015); g.money += won; bump = 1; bookBump = 1.2; sound.buy();
  // Siempre en el mismo sitio, sobre la caja: así no tapa lo que acabas de hacer
  const wait = floats.filter((f) => f.trick).length; floats.push({ x: 1140, y: -215, t: -0.15 - wait * 1.3, text: TRICKS[id][0], sub: `Truco nuevo: +${short(won)}`, trick: true });
}
