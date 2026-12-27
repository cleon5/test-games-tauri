/* ================================================================== Los gatos, según lo que hacen */
const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ctx = $("lienzo").getContext("2d");
let pointer = { x: 700, y: -500, inside: false };
const COUNTER = -86;

/** Dónde pisa: en la repisa, en el aire entre dos o subiendo por la caja. */
function footing(c) {
  if (c.hop) return catY(c.hop.from) + (catY(c.hop.to) - catY(c.hop.from)) * c.hop.t - 74 * Math.sin(Math.PI * Math.min(1, c.hop.t));
  if (c.state === "held") return pointer.y + 168;
  if (c.state === "boxed") return -64;
  if (["in", "out", "unbox"].includes(c.state)) { const k = clamp(c.at / 0.9, 0, 1), t = c.state === "out" ? 1 - k : k; return COUNTER + (catY(0) - COUNTER) * t - 70 * Math.sin(Math.PI * t); }
  return catY(c.level);
}

function animate(c, v, dt, now, other) {
  const s = c.hop ? "hop" : c.state, o = g.shelf[c.slot], X = STALK.includes(s) && o ? slotX(c.slot) : c.x, foot = catY(c.level);
  let pose = "sit", w = { lx: 0, ly: 0.05, lid: 0.12, pup: 0.45, ear: 0, eye: 1, tilt: 0, angry: 0, bob: 0, scare: 0, yawn: 0, grin: 0, spread: 0, arm: [0, 0] }, speed = 11, wagV = 1.6, wagA = 8;
  const see = (x, y) => { w.lx = clamp((x - c.x) / 170, -1, 1); w.ly = clamp((y - (foot - 90)) / 130, -0.7, 1); };
  const hand = c.side > 0 ? 1 : 0, hx = X - c.x - c.side * 20, hy = o ? -ITEMS[o.id].h * 0.62 + 12 : -46;
  const rage = () => { w.angry = 1; w.ear = 0.9; w.pup = 0.2; w.lid = 0.14; };

  switch (s) {
    case "rest": case "look": {
      if (other && !other.hop) { see(other.x, catY(other.level) - 80); w.angry = 0.6; w.ear = 0.5; w.pup = 0.3; wagV = 7; }
      else if (pointer.inside) see(pointer.x, pointer.y);
      else { w.lx = 0.7 * Math.sin(now * 0.7); w.ly = 0.1; }
      if (c.t < 1.6 && g.shelf.some(Boolean)) { const best = richest(g); see(slotX(best), catY(levelOf(best)) - 30); w.pup = 0.8; w.angry = 0; w.ear = 0; wagV = 6; }
      if (v.petted > 0) { w.lid = 1; w.tilt = 0.14; w.ly = -0.3; w.angry = w.ear = 0; }
      break;
    }
    case "hop": pose = "leap"; w.pup = 0.8; w.lid = 0; w.ly = c.hop.to ? -0.5 : 0.6; speed = 24; break;
    case "held": pose = "dangle"; w.pup = 0.25; w.eye = 1.08; w.lid = 0; w.ear = 0.35; w.ly = 0.35; w.lx = clamp(-vel.x / 900, -0.7, 0.7); w.tilt = clamp(vel.x / 2600, -0.25, 0.25); wagV = 7; wagA = 12; speed = 20; break;
    case "boxed": w.lid = 0.45; w.pup = 0.6; if (c.at > 1.2 && c.at < 3) w.grin = 1; else if (pointer.inside) see(pointer.x, pointer.y); w.tilt = 0.06 * Math.sin(now * 1.5); break;
    case "wet": pose = "walk"; v.step += dt * 24; w.eye = 1.15; w.pup = 0.15; w.lid = 0; w.ear = 1; w.yawn = 0.7; speed = 26; break;
    case "feast": pose = "walk"; v.step += dt * 16; w.pup = 0.9; w.lid = 0; w.lx = 0.7 * c.side; w.bob = Math.sin(v.step * 2) * 1.8; break;
    case "eat": pose = "crouch"; w.lid = 0.75; w.lx = 0.7 * c.side; w.ly = 0.9; w.bob = 5 * Math.sin(now * 12); w.yawn = 0.3 + 0.3 * Math.sin(now * 12); break;
    case "play": if (ball) { const far = Math.abs(ball.x - c.x) > 40; pose = far ? "walk" : "sit"; if (far) v.step += dt * 22; see(ball.x, ball.y); w.pup = 1; w.lid = 0; w.eye = 1.08; w.bob = -4; wagV = 9; wagA = 14; } speed = 18; break;
    case "bite": rage(); w.lid = 0; w.pup = 0.9; w.yawn = 1; w.arm = [1, 1]; w.spread = 1; speed = 26; wagV = 12; break;
    case "glare0": rage(); w.yawn = 0.8; w.arm[hand] = 1; w.spread = 1; speed = 26; break;
    case "sneeze": if (c.at < 0.75) { w.lid = 0.7; w.ly = -0.6; w.yawn = c.at * 0.9; w.bob = -6 * c.at; } else { w.lid = 1; w.ly = 1; w.bob = 14; w.yawn = 1; speed = 40; } break;
    case "unbox": case "in": case "out": pose = "leap"; w.pup = 0.6; speed = 24; break;
    case "walk": case "leave": pose = "walk"; w.lx = 0.75 * c.side; w.ly = 0.25; v.step += dt * (c.revenge ? 18 : 10); w.bob = Math.sin(v.step * 2) * 1.8; if (c.revenge) rage(); break;
    case "stare": see(X, foot - 20); w.pup = 0.7; w.tilt = 0.08 * c.side; break;
    case "you": w.pup = 0.95; w.eye = 1.06; w.lid = 0; w.tilt = -0.12 * c.side; wagV = 0.8; if (c.revenge) rage(); break;
    case "glare": rage(); w.lid = 0.22; w.arm[hand] = 0.35; wagV = 11; wagA = 13; break;
    case "lift": w.pup = 0.95; w.eye = 1.06; w.lid = 0; w.tilt = -0.12 * c.side; w.arm[hand] = 0.78; w.spread = 1; if (c.revenge) rage(); break;
    case "hold": see(X, foot - 40); w.lx *= c.at > 0.35 ? 1 : 0; w.pup = 0.95; w.lid = 0; w.arm[hand] = 0.82 + 0.04 * Math.sin(now * 26); w.spread = 1; wagV = 0; break;
    case "tap": see(X, foot - 30); w.pup = 0.95; w.arm[hand] = 1.25; speed = 28; break;
    case "ouch": w.eye = 1.15; w.pup = 0.1; w.ear = 0.7; w.lid = 0; w.lx = 0.8 * c.side; w.ly = 0.5; w.yawn = 0.6; w.arm[hand] = 0.45 + 0.1 * Math.sin(now * 40); speed = 20; break;
    case "gloat": see(slotX(c.slot), 0); if (c.at < 0.95) { w.ly = 1; w.bob = 8; w.pup = 0.8; } else { w.lx = w.ly = 0; w.lid = 0.45; w.pup = 0.45; w.grin = 1; } break;
    case "stay": w.lid = 1; w.grin = 1; w.tilt = 0.15 * Math.sin(now * 6); break;
    case "groom": w.lid = 1; w.ly = 0.5; w.lx = 0.35 * c.side; w.arm[hand] = 1; w.tilt = 0.12 * Math.sin(now * 7); w.bob = 3 * Math.sin(now * 7); break;
    case "wiggle": pose = "crouch"; w.pup = 1; w.eye = 1.12; w.lid = 0; w.lx = 0.5 * c.side; w.ear = 0.4 + 0.4 * Math.sin(now * 14); wagV = 15; wagA = 16; break;
    case "zoom": pose = Math.sin(now * 26) > 0 ? "leap" : "crouch"; w.pup = 1; w.eye = 1.2; w.lid = 0; w.ear = 1; w.lx = 0.7 * c.side; w.yawn = 0.75; speed = 32; wagV = 20; break;
    case "chase": {
      const L = lureOf(g) ?? g.laser, level = lightLevel(g, L), far = level !== c.level || Math.abs(besideDot(c, L, level) - c.x) > 26;
      pose = far ? "walk" : c.low ? "sit" : "crouch"; if (far) v.step += dt * 26;
      see(L.x, L.y); w.pup = 1; w.eye = 1.1; w.lid = 0; wagV = 9; wagA = 13; speed = 16;
      if (!far && c.low) { const a = L.x > c.x ? 1 : 0; w.arm[a] = 0.75 + 0.35 * Math.sin(now * 13); w.bob = 8; w.spread = 1; }
      break;
    }
    case "leap": pose = "leap"; w.arm = [1, 1]; w.pup = 1; w.lid = 0; w.lx = 0.5 * c.side; w.ly = 0.5; speed = 30; break;
    case "check": pose = "crouch"; w.arm = [1, 1]; see(c.fx, foot); w.ly = 1; w.pup = 0.6; if (c.at > 0.6) { w.lx = 0; w.ly = 0; w.tilt = 0.2; } speed = 18; break;
    case "lost": w.lx = Math.sin(c.at * 7); w.ly = 0.6; w.pup = 0.8; if (c.revenge) { w.lx = w.ly = 0; rage(); } break;
    case "startle": pose = "arch"; w.scare = 1; w.eye = 1.2; w.pup = 0.08; w.lid = 0; w.ear = 0.8; w.lx = 0.2 * c.side; w.yawn = 0.5; speed = 26; wagV = 0; break;
    case "sleep": case "purr": pose = "loaf"; w.lid = 1; w.tilt = 0.1 * c.side; w.ly = 0.35; w.lx = 0.2 * c.side; wagV = 0.8; wagA = 4; speed = 5; w.bob = 1.6 * Math.sin(now * 1.9); break;
  }
  if (v.bat > 0) { v.bat -= dt; w.arm[hand] = 1.1; w.spread = 1; w.pup = 1; w.lid = 0; w.yawn = 0.5; speed = 30; }
  else if (ball && !other && ["rest", "gloat", "groom"].includes(s) && Math.hypot(ball.vx, ball.vy) > 60) { see(ball.x, ball.y); w.lid = 0; w.pup = 0.95; w.arm = [0, 0]; }
  v.to[hand] = s === "groom" ? [c.side * 8, -74 + 5 * Math.sin(now * 14)] : [hx, hy];
  if (s === "chase" && c.low) v.to[g.laser.x > c.x ? 1 : 0] = [clamp(g.laser.x - c.x, -52, 52), 58];
  if (v.bat > 0 && ball) v.to[hand] = [clamp(ball.x - c.x, -62, 62), clamp(ball.y - foot, -130, -20)];
  if (s === "bite" || s === "glare0") { const px = clamp(pointer.x - c.x, -60, 60), py = clamp(pointer.y - foot, -110, -20); v.to[0] = [px - 14, py + 4]; v.to[1] = [px + 14, py + 4]; }
  if (s === "leap" || s === "check") { const d = c.fx - c.x; v.to[0] = [d - 16, -14]; v.to[1] = [d + 16, -14]; }

  // Parpadeo, bostezo y oreja: solo descansando
  if ((v.blink -= dt) < 0) v.blink = between0(2, 6);
  if (v.blink < 0.13 && w.lid < 0.6 && !["you", "hold", "zoom"].includes(s)) w.lid = 1;
  if (s === "rest" && !other && !ball) { if ((v.idle -= dt) < -1.3) v.idle = between0(9, 22); if (v.idle < 0 && c.t > 2.5 && v.petted <= 0) { w.yawn = Math.sin(clamp(-v.idle / 1.3, 0, 1) * Math.PI); w.lid = Math.max(w.lid, w.yawn); w.bob = -3 * w.yawn; } }
  v.twitch = Math.sin(now * 0.9) > 0.985 ? Math.sin(now * 50) : 0;

  const k = 1 - Math.exp(-speed * dt), goal = [...POSE[pose]];
  if (pose === "walk") [[AT.ff, 0], [AT.ff + 2, Math.PI], [AT.bf, 2], [AT.bf + 2, 2 + Math.PI]].forEach(([i, a]) => { goal[i] += 15 * Math.cos(v.step + a); goal[i + 1] -= 11 * Math.max(0, -Math.sin(v.step + a)); });
  if (s === "wiggle" || (pose === "crouch" && s === "chase")) for (const i of [2, 4, 6]) goal[i] += (s === "wiggle" ? 7 : 4) * Math.sin(now * 24);
  if (pose === "sit" || pose === "loaf") for (const i of [3, 5, 11, 13]) goal[i] -= 1.4 * Math.sin(now * (pose === "loaf" ? 1.9 : 2.6));
  for (let i = 0; i < goal.length; i++) v.p[i] += (goal[i] - v.p[i]) * (pose === "walk" && i >= AT.ff ? Math.max(k, 0.4) : k);
  v.f += (c.side - v.f) * Math.min(1, 16 * dt);
  for (const n of ["lx", "ly", "pup", "ear", "eye", "tilt", "angry", "bob", "scare", "yawn", "grin", "spread"]) v[n] += (w[n] - v[n]) * k;
  v.lid += (w.lid - v.lid) * Math.min(1, 28 * dt);
  for (const i of [0, 1]) v.arm[i] += (w.arm[i] - v.arm[i]) * k;
  v.wag = wagA * Math.sin(now * wagV);
  v.jump = s === "leap" ? 46 * Math.sin(Math.PI * clamp(c.at / 0.3, 0, 1)) : s === "zoom" ? 14 * Math.abs(Math.sin(now * 13)) : s === "startle" && c.at < 0.45 && !calm ? 58 * Math.sin((Math.PI * c.at) / 0.45) : 0;
  v.petted -= dt; v.drip -= dt;
}

/* ================================================================== Partida y bucle */
let g, look = newLook(), guestLook = newLook(), bump = 0, shake = 0, bookBump = 0, hover = null, held = null, sticky = false, awake = 20, zoom = 1, shrink = true, pops = Array(SLOTS).fill(0), penA = 0, slide = new Map();
let S = 1, ox = 0, H = 0, sink = 0, sinking = null, parcelY = 0, robot = { x: DOCK, busy: 0, turbo: 0 }, vel = { x: 0, y: 0 }, flash = null, pigTaps = 0, pigT = 0, rubbed = 0;

function start() {
  g = newGame(); g.seen = 20; bits = []; falling = []; floats = []; queue = []; flying = 0; slide.clear(); told = {}; note = null; held = null; hover = null; look = newLook(); toysAway(); lights(false);
}
function toysAway() { robot = { x: DOCK, busy: 0, turbo: 0 }; ball = null; rat = null; ready = {}; water = 1; rally.n = 0; }

const NOTES = [
  ["venganza", () => g.cat.revenge, () => false, 7, "Lo has mareado demasiado. Ahora va a por lo más caro y el láser le da igual."],
  ["locura", () => g.cat.state === "wiggle", () => g.cat.state === "groom", 7, "¡Locura! Va a correr de punta a punta. Lo que esté al borde, cae."],
  ["visita", () => g.guest?.state === "look", () => !g.guest, 9, "Un gato de fuera viene a por lo más caro. Acarícialo tres veces y se queda contigo."],
  ["laser", () => ["stare", "you", "lift", "hold"].includes(g.cat.state) && g.stats.laser < 0.6, () => g.stats.laser > 0.6, 25, "¿Todavía vale poco? Coge el láser rojo y llévatelo a otro sitio."],
  ["vuelo", () => g.stats.falls > 1 && falling.length > 0, () => g.tricks.vuelo, 7, "¡Al vuelo! Si lo atrapas antes de que toque el suelo, vale más."],
  ["monedas", () => g.floor > 0 && !g.up.vacuum, () => g.floor === 0, 30, "Pasa el ratón por encima de las monedas para recogerlas."],
  ["valor", () => g.time > 1, () => false, 8, "Cada cosa vale más cuanto más aguanta arriba. La etiqueta dice cuánto."],
  ["comprar", () => g.stats.bought === 0 && g.stats.falls > 0 && g.money >= 5, () => g.stats.bought > 0, 60, "Arrastra algo de la caja a la repisa. Al borde cae al primer empujón; al fondo, al tercero."],
  ["paquete", () => g.parcel, () => !g.parcel, 14, "¡Un paquete! Dentro hay algo que no se vende. Ábrelo con un clic."],
  ["dorada", () => g.stats.laser > 0.6 && g.shelf.some((o) => o && ripe(o) >= 1), () => g.stats.hits > 0, 20, "Etiqueta llena: ya no sube más. Apunta justo ahí con el láser y deja que salte."],
  ["aupa", () => g.stats.falls > 3, () => g.tricks.aupa, 14, "Puedes coger al gato y ponerlo donde quieras. Hasta que se harte."],
  ["baul", () => g.stats.falls > 4, () => g.tricks.ovillo || g.tricks.peloteo || g.tricks.ducha || g.tricks.atun || g.tricks.hierba, 14, "En el baúl hay juguetes. Lanza el ovillo al gato: te lo devuelve, y con un clic se lo mandas otra vez."],
  ["torre", () => g.stats.falls > 6, () => g.shelf.some((o) => o?.up), 14, "Las cosas se pueden mover y apilar. Una torre cae entera y paga más."],
  ["trucos", () => Object.keys(g.tricks).length > 2, () => false, 8, "En el álbum tienes los trucos que te faltan por descubrir."],
  ["gatos", () => g.stats.falls > 5, () => g.cat.id !== "tizon", 14, "Pulsa otro gato del rascador y sale a jugar él. Cada uno tiene su manía."],
  ["ronroneo", () => g.cat.state === "purr", () => g.cat.state !== "purr", 10, "Mientras ronronea, lo que tiene al lado se dora el triple de rápido."],
  ["mano", () => g.stats.falls > 8 && ["you", "lift", "hold"].includes(g.cat.state) && g.shelf[g.cat.slot]?.depth < 2, () => g.stats.shoves > 0, 12, "Con un clic empujas la cosa hacia dentro. Pierde algo de valor y el gato se pica."],
  ["mudanza", () => canMove(g), () => !canMove(g), 20, "Ha llegado la furgoneta. En la casa nueva hay cosas nuevas y todo paga el doble."],
];
const URGENT = ["locura", "visita", "laser", "monedas", "vuelo"];
let told = {}, note = null, hush = 0;
function tellNotes(dt) {
  hush -= dt;
  if (note) { note.left -= dt; if (note.left <= 0 || note.until()) { told[note.id] = true; note = null; hush = 3; } }
  if (!note || note.id === "valor") {
    const n = NOTES.find(([id, when]) => !told[id] && id !== note?.id && when());
    if (n && ((!note && hush <= 0) || URGENT.includes(n[0]))) { if (note) told[note.id] = true; note = { id: n[0], until: n[2], left: n[3], text: n[4] }; }
  }
  const e = $("nota"), show = note && zoom > 0.9 && !sinking ? note.text : "";
  if (e.dataset.text !== show) { e.dataset.text = show; e.textContent = show; e.hidden = !show; }
}
const shout = (x, y, s, sub = "") => floats.push({ x, y, t: 0, text: s, sub, gold: true });

function onEvents(ev) {
  for (const e of ev) {
    if (e.type === "tap") sound.tap();
    if (e.type === "fall") {
      if (e.slot < 0) continue;
      const x = slotX(e.slot), level = levelOf(e.slot), d = slide.get(e.item.uid) ?? 0; slide.delete(e.item.uid);
      const above = falling.filter((o) => o.slot === e.slot && o.born === g.time).reduce((t, o) => t + ITEMS[o.id].h * 0.92, 0);
      const dir = e.by === "zoom" ? g.cat.side : R0() < 0.5 ? -1 : 1;
      falling.push({ ev: e, slot: e.slot, born: g.time, paid: 0, id: e.item.id, x: x + above * 0.18 * dir, y: baseY(d, level) - above, vx: e.by === "zoom" ? 130 * dir : between0(-36, 36), vy: e.by === "leap" || e.by === "zoom" ? -210 : -40, r: 0, vr: between0(1.2, 3) * dir, won: e.won, worth: e.won, chain: e.chain, gold: e.gold, rug: g.up.rug });
      if (e.by !== "paw") sound.tap();
    }
    if (e.type === "bonk") { sound.tap(); shake = Math.max(shake, 0.25); }
    if (e.type === "ouch") { sound.ouch(); shout(g.cat.x, catY(g.cat.level) - 150, "¡Ay!"); }
    if (e.type === "revenge") shout(g.cat.x, catY(g.cat.level) - 150, "¡Venganza!");
    if (e.type === "wiggle") shout(g.cat.x, catY(g.cat.level) - 150, "¡Locura!");
    if (e.type === "guest") sound.mew();
    if (e.type === "purr") { bump = 0.4; floats.push({ x: g.cat.x + 40, y: catY(0) - 70, t: 0, text: `+${2 ** g.moves}`, sub: "", small: true }); }
    if (e.type === "scratch") { sound.hiss(); flash = { t: 0, x: pointer.x, y: pointer.y }; shout(g.cat.x, footing(g.cat) - 150, "¡Ya vale!"); }
    if (e.type === "achoo") { sound.achoo(); shout(g.cat.x + 40 * g.cat.side, catY(g.cat.level) - 120, "¡Achís!"); for (let i = 0; i < 9; i++) bits.push({ kind: "water", x: g.cat.x + 34 * g.cat.side, y: catY(g.cat.level) - 72, vx: g.cat.side * between0(180, 520), vy: between0(-140, 60), r: 0, vr: 0, life: 0.5, bounce: 0, rad: 3, size: 4 }); }
    if (e.type === "burp") { tone(140, 0.3, 0.2, "sawtooth", 0, 90); shout(g.cat.x, catY(g.cat.level) - 120, "¡Burp!"); }
    if (e.type === "kick" && ball) { ball.y -= 6; ball.bat = 0; batBall(); }
    if (e.type === "gulp") { coins(clamp(e.x, 340, 960), e.won); g.floor += e.won; floats.push({ x: e.x, y: e.y, t: 0, text: "¡Ñam!", sub: `+${short(e.won)}` }); }
    if (e.type === "flat") lights(false);
    if (e.type === "parcel") parcelY = -700;
  }
}

function runRobot(dt, ev) {
  if (!g.up.vacuum) return;
  robot.wait = Math.max(0, (robot.wait ?? 0) - dt);
  if (robot.turbo) { // Embiste la pata de la otra punta y todo tiembla
    robot.busy = 0.5; robot.x -= 760 * dt;
    if (robot.x < 388) { robot.x = 388; robot.turbo = 0; robot.wait = 9; shake = calm ? 0 : 2.4; thud(); shout(388, -70, "¡Pumba!"); learn("embiste", 420, -230); [0, 1, 2].forEach((i) => g.shelf[i] && push(g, i, "robot", ev)); if (g.cat.level === 0 && g.cat.x < 640 && !g.cat.hop && !LOOSE.includes(g.cat.state) && g.cat.state !== "boxed") go(g.cat, "startle", 1.6); }
  } else {
  const lying = bits.filter((b) => b.kind === "coin" && !b.fly && b.age > 1.1), near = lying.sort((a, b) => Math.abs(a.x - robot.x) - Math.abs(b.x - robot.x))[0], to = near ? near.x : DOCK;
  const d = to - robot.x; robot.x += clamp(d, -170 * dt, 170 * dt); robot.busy = Math.abs(d) > 4 ? 0.4 : robot.busy - dt;
  }
  for (const b of bits) if (Math.abs(b.x - robot.x) < 26 && b.y > -30) { if (b.kind === "coin") { if (b.age > 0.9) grab(b); } else if (robot.busy > 0 && !b.still && !b.walks && !b.rolls) b.life = Math.min(b.life, 0.25); }
}

function frame(t) { if (!frame.paused) advance(t / 1000); requestAnimationFrame(frame); }
function advance(now) {
  const dt = clamp(now - (frame.last ?? now), 0, 0.05); frame.last = now;
  const open = $("album").open || $("mudanza").open;
  if (!open && !sinking) {
    const ev = step(g, dt); moveBall(dt, ev); spray0(dt, ev); runRobot(dt, ev); ratStep(dt); onEvents(ev);
    for (const id in ready) ready[id] = Math.max(0, ready[id] - dt);
  }
  if (held) aimHeld();
  movePoms(dt); vel.x *= Math.exp(-10 * dt); vel.y *= Math.exp(-10 * dt); pigT -= dt; if (pigT <= 0) pigTaps = 0; if (flash && (flash.t += dt) > 0.7) flash = null;
  g.seen = Math.max(g.seen, g.money);

  for (const o of falling) {
    // Con el ratón cerca, cae a cámara lenta: da tiempo a atraparla
    o.slow = pointer.inside && !held && Math.hypot(pointer.x - o.x, pointer.y - o.y + 30) < 190; const dt0 = dt * (o.slow ? 0.3 : 1);
    o.vy += G * dt0; o.y += o.vy * dt0; o.x += o.vx * dt0; o.r += o.vr * dt0;
    if (o.y < -2) continue;
    if (o.rug) { o.rug = false; o.y = -3; o.vy = -560; o.vr *= -1; const part = Math.round(o.won * 0.28); if (part) { coins(o.x, part); g.floor += part; o.paid += part; o.worth -= part; } sound.boing(); } else { o.done = true; land(o); }
  }
  falling = falling.filter((o) => !o.done);
  moveBits(dt); tellNotes(dt);
  animate(g.cat, look, dt, now, g.guest && !["in", "out"].includes(g.guest.state) ? g.guest : null);
  if (g.guest) animate(g.guest, guestLook, dt, now, null);
  for (const f of floats) f.t += dt; floats = floats.filter((f) => f.t < (f.ghost ? 2.4 : 1.8));
  bump *= Math.exp(-9 * dt); shake *= Math.exp(-7 * dt); bookBump = Math.max(0, bookBump - dt); parcelY = Math.min(0, parcelY + 900 * dt);

  // Mudanza: la casa baja, cambia y sube
  if (sinking) {
    sinking.t += dt / 0.55; sink = sinking.t < 1 ? sinking.t ** 2 : Math.max(0, 1 - (sinking.t - 1)) ** 2;
    if (sinking.t >= 1 && !sinking.done) { sinking.done = true; sinking.run(); }
    if (sinking.t >= 2) { sinking = null; sink = 0; shout(630, -420, houseOf(g).name, `Todo paga por ${2 ** g.moves}`); }
  }
  // Tamaño: crece con el ratón cerca
  awake -= dt;
  if (!shrink || g.laser.on || held || open || sinking || (pointer.inside && pointer.y > -470 * (zoom < 0.9 ? 0.75 : 1) && pointer.x > W0 && pointer.x < W1)) awake = Math.max(awake, 1.6);
  const big = awake > 0 ? 1 : 0.6; zoom += (big - zoom) * (calm ? 1 : 1 - Math.exp(-9 * dt)); if (Math.abs(big - zoom) < 0.002) zoom = big;
  layout(); render(now); hits();
}

function layout() {
  const base = Math.min(1, innerWidth / (W1 - W0)), cv = $("lienzo"), dpr = devicePixelRatio || 1;
  S = base * zoom; H = Math.ceil(590 * base); ox = innerWidth / 2 - ((W0 + W1) / 2) * S;
  const w = Math.round(innerWidth * dpr), h = Math.round(H * dpr);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; cv.style.width = innerWidth + "px"; cv.style.height = H + "px"; }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, h);
  ctx.setTransform(dpr * S, 0, 0, dpr * S, dpr * ox, dpr * (H + sink * 560 * S));
  $("mundo").style.transform = `translate(${ox}px, ${innerHeight}px) scale(${S})`;
}
const world = (e) => ({ x: (e.clientX - ox) / S, y: (e.clientY - innerHeight) / S });

/** Las cosas saben lo que viene. */
function moodOf(o, i) {
  for (const c of [g.cat, g.guest]) {
    if (!c) continue;
    if (c.slot === i && ["lift", "hold", "tap", "glare"].includes(c.state)) return "panico";
    if (c.slot === i && ["stare", "you", "ouch"].includes(c.state)) return c.state === "you" ? "panico" : "nervio";
    if (c.state === "zoom" && c.level === levelOf(i)) return "panico";
    if (c.state === "wiggle" && c.level === levelOf(i)) return "nervio";
  }
  if (g.laser.on && Math.abs(g.laser.x - slotX(i)) < 60 && lightLevel(g, g.laser) === levelOf(i)) return g.cat.state === "leap" ? "panico" : "nervio";
  return ripe(o) >= 1 ? "oro" : "calma";
}
const idleCats = () => g.crowd.filter((id) => id !== g.cat.id && id !== g.guest?.id);

function render(now) {
  const c = ctx, l = g.laser, dy = calm ? 0 : shake * 4 * Math.sin(now * 70);
  c.lineCap = c.lineJoin = "round";
  drawChest(c, held?.kind === "toy" ? held.id : null, hover); drawTree(c); drawPoms(c);
  const rider = g.up.vacuum && robot.busy > 0 ? idleCats()[0] : null;
  idleCats().forEach((id, i) => {
    const [x, y] = PERCH[i], up = hover === id || Math.abs(POMS[i]?.a ?? 0) > 0.25; if (id === rider || (held?.kind === "cat" && held.id === id)) return;
    drawStill(c, id, up ? "sit" : "loaf", x - (up ? 0 : 6), y + 2, 0.56, up ? { lid: 0, pup: 0.9, lx: clamp((pointer.x - x) / 100, -1, 1), wag: 8 * Math.sin(now * 5) } : { lid: 1, ly: 0.3, bob: 1.6 * Math.sin(now * 1.7 + i * 2), wag: 3 * Math.sin(now + i) });
  });
  drawPig(c, g.money - flying, bump);
  if (g.up.rug) drawRug(c);
  drawShelf(c, g, dy);
  const goal = l.on ? Math.atan2(l.x - PEN.x, -(l.y - PEN.y)) - Math.PI : 0;
  penA += Math.atan2(Math.sin(goal - penA), Math.cos(goal - penA)) * 0.35;
  if (l.on) { c.save(); c.globalAlpha = 0.55; line(c, P2(`M${PEN.x - 57 * Math.sin(penA)} ${PEN.y + 57 * Math.cos(penA)}L${l.x} ${l.y}`), 3, "#ff3a26"); c.restore(); }
  drawPen(c, l, penA); drawBookIcon(c, Object.keys(g.album).length, bookBump);

  const cy = footing(g.cat) + dy - look.jump, v = g.guest;
  if (v && !["in", "out"].includes(v.state)) { drawCat(c, v.id, guestLook, v.x, footing(v) + dy); }
  if (g.cat.state === "zoom") for (let i = 0; i < 4; i++) line(c, P2(`M${g.cat.x - g.cat.side * (70 + i * 14)} ${cy - 20 - i * 24}h${-g.cat.side * (60 + 30 * Math.sin(now * 30 + i))}`), 5, i % 2 ? CREMA : INK);
  const inBox = g.cat.state === "boxed", inHand = g.cat.state === "held";
  if (inBox) drawCat(c, g.cat.id, look, BOX.x + BOX.w / 2, cy); else if (!inHand) drawCat(c, g.cat.id, look, g.cat.x, cy);
  if (look.drip > 0) for (let i = 0; i < 5; i++) { const k = (now * 1.6 + i * 0.2) % 1; c.save(); c.translate(g.cat.x - 40 + i * 20, cy - 100 + 100 * k * k); oval(c, 0, 0, 4.4, 6, INK); oval(c, 0, 0, 2.8, 4.2, "#7fd4ff"); c.restore(); }
  if (g.can) { c.save(); c.translate(g.can.x, BOARDS[g.can.level].y - 4); drawToy(c, "atun"); c.restore(); }
  if (["purr", "sleep", "boxed"].includes(g.cat.state)) for (let i = 0; i < 3; i++) { const k = (now * 0.5 + i / 3) % 1; c.save(); c.globalAlpha = 1 - k; text(c, g.cat.state !== "sleep" ? "rrr" : "z", (inBox ? BOX.x + BOX.w / 2 : g.cat.x) + g.cat.side * (52 + 26 * k) + 6 * Math.sin(now * 5 + i), cy - 74 - 54 * k, 15 + 9 * k, g.cat.state !== "sleep" ? C.pnkD : INK, 6); c.restore(); }

  g.shelf.map((o, i) => ({ o, i })).filter((q) => q.o).sort((a, b) => b.o.depth - a.o.depth).forEach(({ o, i }) => {
    const was = slide.get(o.uid) ?? o.depth, d = was + (o.depth - was) * 0.22; slide.set(o.uid, d);
    const mood = moodOf(o, i), who = v?.slot === i && STALK.includes(v.state) ? v : g.cat, near = who.slot === i && ["lift", "hold", "tap"].includes(who.state);
    const lean = near ? 0.09 * who.side * (who.state === "tap" ? 1.6 : 1) : 0, k = 1.06 - 0.05 * d, y = baseY(d, levelOf(i)) + dy;
    drawPile(c, o, slotX(i), y, k, lean + (d - o.depth) * 0.12, mood, clamp((who.x - slotX(i)) / 90, -1, 1), -0.4, now);
  });
  g.shelf.forEach((o, i) => { if (o) { if (ripe(o) >= 1 && !o.rang) { o.rang = true; pops[i] = 1; } pops[i] *= 0.9; drawTag(c, g, i, o, dy, pops[i]); } });
  if (v && !["in", "out"].includes(v.state)) drawArms(c, v.id, guestLook, v.x, footing(v) + dy);
  if (!inBox && !inHand) drawArms(c, g.cat.id, look, g.cat.x, cy);
  drawFly(c, now);
  drawBox(c, g, hover, held?.id);
  if (canMove(g)) drawVan(c, g, now);
  for (const id of Object.keys(UPGRADES)) if (!g.up[id] && offered(id)) drawOffer(c, g, id, now);
  if (v && ["in", "out"].includes(v.state)) drawCat(c, v.id, guestLook, v.x, footing(v));
  if (g.parcel) drawParcel(c, g.parcel.x, parcelY, now);
  drawRat(c, now);
  if (g.up.vacuum) { if (rider) drawStill(c, rider, "loaf", robot.x - 6, -26, 0.56, { lid: 0.3, pup: 0.5, bob: Math.sin(now * 20) }); drawVacuum(c, robot.x, robot.busy > 0, now); }

  drawBall(c);
  for (const b of bits) if (b.still) { c.save(); c.globalAlpha = Math.min(1, b.life); c.translate(b.x, -3); drawBit(c, b); c.restore(); }
  for (const b of bits) { if (b.still || b.x < -60 || b.x > 1460) continue; c.save(); c.globalAlpha = clamp(b.life * 2, 0, 1); c.translate(b.x, b.y); if (b.kind !== "chick") c.rotate(b.r); drawBit(c, b); c.restore(); }
  for (const o of falling) { const h = ITEMS[o.id].h / 2, f = FACE[o.id]; c.save(); c.translate(o.x, o.y - h); c.rotate(o.r); c.translate(0, h); c.scale(1.06, 1.06); drawItem(c, o.id); drawFace(c, f[0], f[1], f[2] * 1.1, "panico", 0, 0.6, now); c.restore();
    if (o.slow) { const q = 46 + 5 * Math.sin(now * 14); c.save(); c.setLineDash([10, 8]); c.lineDashOffset = now * 40; ring(c, o.x, o.y - h, q, q, 8, INK); ring(c, o.x, o.y - h, q, q, 4, C.yel); c.restore(); } }
  drawHeld(c, now);
  for (const f of floats) {
    if (f.ghost) { drawGhost(c, f); continue; }
    if (f.t < 0) continue;
    const up = 56 * (1 - Math.exp(-3 * f.t)), pop = 1 + 0.5 * Math.exp(-9 * f.t); c.save(); c.globalAlpha = Math.min(1, (1.8 - f.t) * 3); c.translate(f.x, f.y - up); c.scale(pop, pop); c.rotate(-0.04);
    text(c, f.text, 0, 0, f.small ? 20 : f.gold ? 42 : 31, f.gold ? C.yel : "#fff", f.small ? 7 : 11, INK, 900); if (f.sub) text(c, f.sub, 0, 32, 20, "#fff", 8, INK); c.restore();
  }
  if (flash) { c.save(); c.globalAlpha = 1 - flash.t / 0.7; for (const i of [-1, 0, 1]) { const d = `M${flash.x + i * 20 + 16} ${flash.y - 44}Q${flash.x + i * 20 + 4} ${flash.y} ${flash.x + i * 20 - 14} ${flash.y + 44}`; line(c, P2(d), 13, INK); line(c, P2(d), 7, C.red); } c.restore(); }
  if (l.on) { oval(c, l.x, l.y, 15, 15, "#ff3a2644"); oval(c, l.x, l.y, 8, 8, "#fff"); oval(c, l.x, l.y, 6, 6, "#ff1f0a"); }
}

/** Lo que llevas en la mano: una cosa, un gato o un juguete. */
function drawHeld(c, now) {
  if (!held) return; const w = held.spot, swing = clamp(vel.x / 2400, -0.4, 0.4);
  if (held.kind === "item") {
    if (w) {
      const level = levelOf(w.slot), under = w.pile ? g.shelf[w.slot] : null, k = 1.06 - 0.05 * w.depth, y = baseY(w.depth, level) - (under ? tall(under) * k : 0);
      c.save(); c.globalAlpha = 0.65; c.translate(slotX(w.slot), y); c.scale(k, k); drawItem(c, held.id); c.restore();
      text(c, under ? `Torre de ${stackOf(under).length + 1}` : ["Al borde: 1 empujón", "En medio: 2 empujones", "Al fondo: 3 empujones"][w.depth], slotX(w.slot), BOARDS[level].y + 56, 20, "#fff", 8, INK);
    } else { const f = FACE[held.id]; c.save(); c.translate(held.x, held.y); c.rotate(swing + 0.05 * Math.sin(now * 8)); c.translate(0, ITEMS[held.id].h * 0.5); drawItem(c, held.id); drawFace(c, f[0], f[1], f[2], held.caught ? "oro" : "nervio", 0, 0.5, now); c.restore(); }
  }
  if (held.kind === "cat") {
    const id = held.id ?? g.cat.id, v = held.id ? held.look : look;
    if (held.id) { animate({ ...newCat(id), state: "held", side: 1 }, v, 1 / 60, now, null); }
    c.save(); c.translate(held.x, held.y); c.rotate(-swing); drawCat(c, id, v, 0, 168); drawArms(c, id, v, 0, 168); c.restore();
    if (w) text(c, w.level === "box" ? "¿Cabrá?" : w.hits ? "¡Encima de algo!" : "Aquí", w.level === "box" ? BOX.x + BOX.w / 2 : w.x, (w.level === "box" ? -190 : BOARDS[w.level].y + 56), 20, "#fff", 8, INK);
  }
  if (held.kind === "toy") { c.save(); c.translate(held.x, held.y); if (held.id === "agua") c.scale(-(held.side ?? 1), 1); c.rotate(swing); c.translate(0, TOYS[held.id].h * 0.5); drawToy(c, held.id); c.restore(); if (held.id === "agua") { c.fillStyle = INK; c.fillRect(held.x - 24, held.y + 34, 48, 10); c.fillStyle = "#7fd4ff"; c.fillRect(held.x - 21, held.y + 36, 42 * water, 6); } }
}

/* ================================================================== Manos */
const button = (cls, more = {}) => { const b = Object.assign(document.createElement("button"), { className: cls, type: "button", hidden: true, ...more }); $("mundo").insertBefore(b, $("nota")); return b; };
/** Todo se coge igual: si mueves, lo llevas; si solo pulsas, `tap`. */
function handle(b, start, tap) {
  b.addEventListener("pointerdown", (e) => { if (e.button) return; e.preventDefault(); wakeAudio(); press = { t: performance.now(), x: e.clientX, y: e.clientY, start }; });
  b.addEventListener("click", (e) => tap?.(e));
}
const cosas = Array.from({ length: SLOTS }, (_, i) => {
  const b = button("cosa");
  handle(b, () => { const ev = [], o = g.shelf[i] && lift(g, i, ev); onEvents(ev); if (o) { hold({ kind: "item", id: o.id, o }); sound.tap(); } }, () => { if (shove(g, i)) sound.tap(); });
  return b;
});
const caidas = Array.from({ length: 5 }, (_, i) => { const b = button("caida", { ariaLabel: "Atrapar al vuelo" }); b.addEventListener("pointerdown", (e) => { e.preventDefault(); wakeAudio(); snatch(falling[i], e); }); return b; });
const juguetes = Object.keys(TOYS).map((id) => { const b = button("juguete"); handle(b, () => pickToy(id), (e) => { if (e.detail === 0) useToy(id); }); return [id, b]; });
const pompones = POMS.map((p) => button("pompon", { ariaLabel: "Dar al pompón", onclick: () => { p.v += R0() < 0.5 ? -9 : 9; sound.tap(); } }));
const extra = Object.fromEntries([["cerdo", "Tocar la hucha", () => tapPig()], ["robot", "Embestir con la aspiradora", () => ram()], ["pelota", "Dar al ovillo", () => hitBall()], ["mosca", "Dar un manotazo a la mosca", () => swatFly()], ["rata", "Pillar al ratón", () => catchRat()]].map(([k, ariaLabel, act]) => { const b = button(k, { ariaLabel }); b.addEventListener(k === "cerdo" || k === "robot" ? "click" : "pointerdown", (e) => { wakeAudio(); e.preventDefault(); act(); }); return [k, b]; }));
const cajas = Array.from({ length: 5 }, () => button("caja")), ofertas = Object.keys(UPGRADES).map((id) => [id, button("oferta")]), perchas = PERCH.map(() => button("percha"));
const offered = (id) => g.seen >= cost(g, UPGRADES[id].price) * 0.35 && (id !== "vacuum" || g.up.rug || g.up.alta);
const put0 = (e, x, y, w, h, label) => { const s = `left:${Math.round(x)}px;top:${Math.round(y)}px;width:${Math.round(w)}px;height:${Math.round(h)}px`; if (e.dataset.s !== s) { e.dataset.s = s; e.style.cssText = s; } if (label && e.ariaLabel !== label) e.ariaLabel = label; };
const showIf = (e, on) => { if (e.hidden === !!on) e.hidden = !on; return on; };
function hits() {
  const loaf = ["sleep", "purr"].includes(g.cat.state), v = g.guest, y = footing(g.cat);
  const box = g.cat.state === "boxed", cx = box ? BOX.x + BOX.w / 2 : g.cat.x;
  if (showIf($("gato"), g.cat.state !== "held")) put0($("gato"), cx - 62, y - (loaf ? 84 : 142), 124, loaf ? 86 : box ? 76 : 140, `Acariciar a ${CATS[g.cat.id].name}`);
  caidas.forEach((b, i) => { const o = falling[i]; if (showIf(b, o && !held)) put0(b, o.x - 60, o.y - ITEMS[o.id].h / 2 - 62, 120, 124); });
  juguetes.forEach(([id, b]) => { const k = TOYS[id]; if (showIf(b, !(ready[id] > 0) && !(id === "ovillo" && ball) && held?.id !== id)) put0(b, k.x - 18, CHEST.top - k.h * 0.6, 37, k.h * 0.6 + 6, k.name); });
  pompones.forEach((b, i) => { showIf(b, true); put0(b, POMS[i].x - 14, POMS[i].y + 4, 28, 36); });
  showIf(extra.cerdo, true); put0(extra.cerdo, PIG - 60, -98, 134, 98);
  if (showIf(extra.robot, g.up.vacuum && !robot.turbo)) put0(extra.robot, robot.x - 34, -34, 68, 34);
  if (showIf(extra.pelota, ball)) put0(extra.pelota, ball.x - 46, ball.y - 46, 92, 92);
  if (showIf(extra.mosca, g.fly)) put0(extra.mosca, g.fly.x - 26, g.fly.y - 26, 52, 52);
  if (showIf(extra.rata, rat && !rat.scared)) put0(extra.rata, rat.x - 44, -44, 88, 44);
  if (showIf($("visita"), v && !["in", "out"].includes(v.state))) put0($("visita"), v.x - 48, footing(v) - 136, 96, 134, `Acariciar a ${CATS[v.id].name}, que está de visita`);
  put0($("puntero"), PEN.x - 24, PEN.y - 22, 46, 90); put0($("libreta"), BOOK.x - 26, BOOK.y + 6, 50, 68);
  if (showIf($("regalo"), g.parcel && parcelY === 0)) put0($("regalo"), g.parcel.x - 38, -84, 76, 84);
  if (showIf($("furgo"), canMove(g))) put0($("furgo"), VAN - 66, -102, 132, 102);
  g.shelf.forEach((o, i) => { if (showIf(cosas[i], o)) put0(cosas[i], slotX(i) - 34, baseY(o.depth, levelOf(i)) - tall(o) - 6, 68, tall(o) + 32 + o.depth * 9, `Coger o empujar hacia dentro: ${ITEMS[o.id].name}`); });
  houseOf(g).items.forEach((id, i) => { const b = cajas[i]; showIf(b, true); put0(b, boxX(i) - 25, BOX.top - ITEMS[id].h * 0.52, 50, ITEMS[id].h * 0.52 + 38, `${ITEMS[id].name}, ${cost(g, ITEMS[id].price)} monedas`); const off = String(g.money < cost(g, ITEMS[id].price)); if (b.getAttribute("aria-disabled") !== off) b.setAttribute("aria-disabled", off); });
  for (const [id, b] of ofertas) if (showIf(b, !g.up[id] && offered(id))) { const [x, y] = OFFER[id]; put0(b, x - (id === "alta" ? 150 : 44), y - (id === "alta" ? 26 : 42), id === "alta" ? 300 : 88, id === "alta" ? 44 : 68, `${UPGRADES[id].name}, ${cost(g, UPGRADES[id].price)} monedas`); }
  const cats = idleCats(); perchas.forEach((b, i) => { if (showIf(b, cats[i])) put0(b, PERCH[i][0] - 42, PERCH[i][1] - 56, 84, 60, `Que juegue ${CATS[cats[i]].name}`); });
}

/** Rótulo que explica lo que hay debajo del ratón. */
function tip(b, id, x, y, make) {
  const show = () => { const [title, body] = make() ?? []; if (!title || held) return; hover = id(); const r = $("rotulo"); r.textContent = title; if (body) r.append(Object.assign(document.createElement("span"), { textContent: body })); r.hidden = false; const h = r.offsetHeight, w = r.offsetWidth; r.style.left = `${clamp(x() - w / 2, W0 + 6, W1 - 6 - w)}px`; r.style.top = `${y() - h}px`; };
  b.addEventListener("pointerenter", show); b.addEventListener("focus", show);
  for (const n of ["pointerleave", "blur"]) b.addEventListener(n, () => { hover = null; $("rotulo").hidden = true; });
  return show;
}
const lack = (price) => (g.money < price ? ` Te faltan ${short(price - g.money)}.` : "");
cajas.forEach((b, i) => {
  const id = () => houseOf(g).items[i], price = () => cost(g, ITEMS[id()].price);
  tip(b, id, () => boxX(i), () => BOX.top - ITEMS[id()].h * 0.62 - 14, () => (g.seen >= price() * 0.5 ? [ITEMS[id()].name, ITEMS[id()].rule + lack(price())] : ["Algo más caro", `Cuesta ${short(price())}.`]));
  b.addEventListener("pointerdown", (e) => { e.preventDefault(); wakeAudio(); if (g.money < price()) return; pointer = { ...world(e), inside: true }; hold({ kind: "item", id: id(), buy: true }); press = { t: performance.now(), x: e.clientX, y: e.clientY }; });
  b.addEventListener("click", (e) => { if (e.detail === 0) placeAnywhere(id()); });
});
ofertas.forEach(([id, b]) => {
  tip(b, () => id, () => OFFER[id][0], () => OFFER[id][1] - (id === "alta" ? 32 : 46), () => [UPGRADES[id].name, UPGRADES[id].rule + lack(cost(g, UPGRADES[id].price))]);
  b.addEventListener("click", () => { wakeAudio(); if (upgrade(g, id)) { sound.buy(); $("rotulo").hidden = true; shout(...[OFFER[id][0], OFFER[id][1] - 60], `¡${UPGRADES[id].name}!`); } });
});
perchas.forEach((b, i) => {
  tip(b, () => idleCats()[i], () => PERCH[i][0] + 60, () => PERCH[i][1] - 92, () => { const k = CATS[idleCats()[i]]; return [`${k.name}, ${k.mood}`, k.says]; });
  handle(b, () => { const id = idleCats()[i]; if (id && !["leap", "zoom", "held"].includes(g.cat.state)) { hold({ kind: "cat", id, look: Object.assign(newLook(), { p: [...POSE.dangle] }) }); sound.meow(); } }, () => { const id = idleCats()[i]; if (swap(g, id)) { look = newLook(); hover = null; $("rotulo").hidden = true; sound.mew(); shout(g.cat.x + 40, catY(0) - 150, `¡${CATS[id].name}!`); } });
});
juguetes.forEach(([id, b]) => tip(b, () => id, () => TOYS[id].x + 20, () => CHEST.top - TOYS[id].h * 0.6 - 24, () => [TOYS[id].name, TOYS[id].rule]));
tip(extra.robot, () => null, () => robot.x, () => -48, () => ["Aspiradora", robot.wait > 0 ? "Está recuperando el aliento." : "Púlsala y embiste la pata de la repisa."]);
tip($("visita"), () => null, () => g.guest.x, () => catY(0) - 150, () => g.guest && [`${CATS[g.guest.id].name}, de visita`, `${CATS[g.guest.id].says} Acarícialo tres veces y se queda.`]);
tip($("libreta"), () => null, () => BOOK.x, () => BOOK.y - 8, () => ["Álbum", `${Object.keys(g.album).length} de 18 cosas rotas y ${Object.keys(g.tricks).length} de ${Object.keys(TRICKS).length} trucos.`]);
tip($("furgo"), () => null, () => VAN, () => -120, () => ["Mudanza", `${HOUSES[(g.moves + 1) % 3].name}. Dejas las monedas y las cosas; vienen los gatos y las mejoras.`]);
tip($("puntero"), () => null, () => PEN.x, () => PEN.y - 34, () => ["Láser", "Mantén pulsado y mueve. El gato lo sigue y salta sobre lo que señales."]);

function lights(on) {
  g.laser.on = on && g.laser.power > 0.15;
  if (!g.laser.on) sticky = false;
  $("tapa").hidden = !g.laser.on && !held; $("tapa").classList.toggle("luz", g.laser.on || held?.kind === "toy");
}
const aim = (e) => { const p = world(e); g.laser.x = p.x; g.laser.y = p.y; };
let press = null;
function hold(h) { held = { x: pointer.x, y: pointer.y, spot: null, ...h }; $("rotulo").hidden = true; hover = null; lights(false); aimHeld(); }
/** Dónde iría lo que llevas si lo soltaras ahora. */
function aimHeld() {
  held.x = pointer.x; held.y = pointer.y;
  if (held.kind === "item") held.spot = spotAt(pointer, held.id);
  if (held.kind === "cat") held.spot = catSpot();
}
function catSpot() {
  const x = held.x, feet = held.y + 150;
  if (!held.id && x > BOX.x && x < BOX.x + BOX.w && feet > -230) return { level: "box" };
  const level = g.up.alta && x > BOARDS[1].x0 - 10 && x < BOARDS[1].x1 + 30 && feet < BOARDS[1].y + 70 ? 1 : 0, b = BOARDS[level];
  if (x < b.x0 - 40 || x > b.x1 + 40) return null;
  return { level, x: clamp(x, b.x0 + 26, b.x1 - 26), hits: feet < b.y + 60 && g.shelf.some((o, i) => o && levelOf(i) === level && Math.abs(slotX(i) - x) < 40) };
}
/** Atrapar algo que cae. */
function snatch(o, e) {
  if (!o || held) return; if (e) pointer = { ...world(e), inside: true };
  falling.splice(falling.indexOf(o), 1); const ev = [], item = rescue(g, o.ev, ev); onEvents(ev);
  hold({ kind: "item", id: item.id, o: item, caught: true }); press = { t: 0, x: 0, y: 0 }; sound.place(); for (let i = 0; i < 8; i++) sparkle(o.x + between0(-30, 30), o.y - 30 + between0(-30, 30));
  floats.push({ x: o.x, y: o.y - 90, t: 0, text: "¡Te tengo!", sub: item.bonus > 1 ? `Vale un ${Math.round((item.bonus - 1) * 100)} % más` : "", gold: true }); learn("vuelo", o.x, o.y - 150);
}
function pickToy(id) { if (ready[id] > 0) return; hold({ kind: "toy", id }); sound.tap(); }
/** Con el teclado: usa el juguete donde esté el gato. */
function useToy(id) { if (ready[id] > 0) return; const c = g.cat; pointer = { x: c.x + 90, y: catY(c.level) - 90, inside: true }; hold({ kind: "toy", id }); if (id === "agua") { setTimeout(release, 900); return; } if (id === "ovillo") vel = { x: -300, y: -300 }; if (id === "hierba") pointer = { x: c.x, y: footing(c) - 66, inside: true }; release(); }
/** Soltar lo que lleves. */
function release() {
  if (!held) return; aimHeld(); // Entre medias puede haber caído lo de debajo
  const h = held; held = null; $("tapa").hidden = !g.laser.on; const ev = [];
  if (h.kind === "item") {
    const spot = h.spot; let o = h.o;
    if (h.buy) { if (!spot) return; o = purchase(g, h.id); if (!o) return; }
    if (spot) { if (spot.pile) { const n = pile(g, spot.slot, o); if (n > 2) learn("torre", slotX(spot.slot), BOARDS[levelOf(spot.slot)].y - 200); } else place(g, o, spot.slot, spot.depth); sound.place(); }
    else if (h.buy) { const s = g.shelf.findIndex((q, i) => !q && i < slotsOf(g)); if (s >= 0) place(g, o, s, 1); else g.money += cost(g, ITEMS[h.id].price); }
    else { // A tu mano le paga la mitad
      fall(g, o, -1, "hand", ev); const e = ev.pop(); falling.push({ ev: e, slot: -1, born: g.time, paid: 0, id: o.id, x: clamp(h.x, W0 + 40, W1 - 40), y: Math.min(-4, h.y + ITEMS[o.id].h / 2), vx: clamp(vel.x, -900, 900), vy: clamp(vel.y, -900, 700), r: 0, vr: clamp(vel.x / 160, -7, 7), won: e.won, worth: e.won, chain: e.chain, gold: e.gold, rug: g.up.rug });
    }
  }
  if (h.kind === "cat") {
    const spot = h.spot;
    if (h.id) { if (spot && swap(g, h.id)) { look = h.look; dropCat(g, spot.x, spot.level, spot.hits, ev); learn("aupa", spot.x, BOARDS[spot.level].y - 190); } }
    else if (spot?.level === "box") { dropCat(g, 0, "box", false, ev); learn("caja", BOX.x + 130, -230); sound.meow(); }
    else { const s = spot ?? { level: 0, x: h.x < 630 ? 372 : 888, hits: false }; dropCat(g, s.x, s.level, s.hits, ev); learn(s.hits && ev.length ? "aterriza" : "aupa", s.x, BOARDS[s.level].y - 190); }
    sound.tap();
  }
  if (h.kind === "toy") {
    if (h.id === "ovillo") throwBall(h.x, h.y, clamp(vel.x, -1050, 1050), clamp(vel.y, -900, 900));
    if (h.id === "agua") ready.agua = 0;
    if (h.id === "atun") { const level = g.up.alta && h.x > BOARDS[1].x0 && h.y < BOARDS[1].y + 40 ? 1 : 0, b = BOARDS[level]; if (h.x > b.x0 - 20 && h.x < b.x1 + 20 && h.y < b.y + 80) { feed(g, h.x, level); ready.atun = TOYS.atun.wait; sound.place(); learn("atun", h.x, b.y - 150); } }
    if (h.id === "hierba") { const c = g.cat; if (Math.hypot(h.x - c.x, h.y - footing(c) + 66) < 110 && catnip(g)) { ready.hierba = TOYS.hierba.wait; for (let i = 0; i < 16; i++) sparkle(c.x + between0(-50, 50), footing(c) - between0(20, 130), C.grn); ev.push({ type: "wiggle" }); learn("hierba", c.x, footing(c) - 210); } }
  }
  onEvents(ev);
}
function tapPig() {
  bump = 1; pigTaps++; pigT = 2.2; sound.oink();
  const out = Math.min(g.money, Math.max(1, Math.round(g.money * 0.01)));
  if (g.money > 0) { g.money -= out; bits.push({ kind: "coin", x: PIG - 2, y: -104, vx: between0(180, 330), vy: -620, r: 0, spin: 0, vr: 0, life: 9e9, bounce: 0.5, rad: 12, age: 0, worth: out }); g.floor += out; }
  if (pigTaps >= 5) { pigTaps = 0; learn("hipo", PIG, -190); floats.push({ x: PIG, y: -130, t: 0, text: "¡Hip!", sub: "" }); }
}
function ram() { if (robot.wait > 0 || robot.turbo) { floats.push({ x: robot.x, y: -50, t: 0, text: "Uf...", sub: "", small: true }); return; } robot.turbo = 1; hiss(300, 1, 0.9, 0.3); }
/** Qué parte del gato tocas. */
function zoneOf(e) {
  if (e.detail === 0) return "head";
  const p = world(e), c = g.cat, x = p.x - c.x, y = p.y - footing(c), hx = look.p[AT.h] * look.f, hy = look.p[AT.h + 1];
  if (Math.hypot(x - hx - look.lx * 13, y - hy - 9) < 11) return "nose";
  if (Math.hypot(x - hx, y - hy) < 47) return "head";
  if (x * c.side < -42) return "tail";
  return "belly";
}
$("puntero").addEventListener("pointerdown", (e) => { e.preventDefault(); wakeAudio(); aim(e); lights(true); $("rotulo").hidden = true; press = { t: performance.now(), x: e.clientX, y: e.clientY, pen: true }; });
$("puntero").addEventListener("click", (e) => { if (e.detail === 0) { g.laser.x = 640; g.laser.y = BOARDS[0].y - 30; lights(!g.laser.on); sticky = g.laser.on; } });
function placeAnywhere(id) { const s = g.shelf.findIndex((o, i) => !o && i < slotsOf(g)); if (put(g, id, s, 1)) sound.place(); }
function spotAt(p, id) {
  const level = g.up.alta && p.x > BOARDS[1].x0 - 20 && p.y < BOARDS[1].y + 46 ? 1 : 0, b = BOARDS[level];
  if (p.x < b.x0 - 14 || p.x > b.x1 + 14 || p.y < b.y - 270 || p.y > b.y + 60) return null;
  const at = (i) => Math.abs(slotX(i) - p.x), all = g.shelf.map((_, i) => i).filter((i) => i < slotsOf(g) && levelOf(i) === level).sort((a, b) => at(a) - at(b)), near = all[0];
  if (g.shelf[near] && at(near) < 44 && canPile(g, near, id)) return { slot: near, pile: true, depth: g.shelf[near].depth };
  const slot = all.find((i) => !g.shelf[i]);
  return slot === undefined || at(slot) > 64 ? null : { slot, depth: p.y > b.y - 16 ? 0 : p.y > b.y - 58 ? 1 : 2 };
}
let last = null;
function rub(p, moved) {
  if (!moved) return;
  const i = g.shelf.findIndex((o, k) => o && Math.abs(slotX(k) - p.x) < 32 && p.y < BOARDS[levelOf(k)].y && p.y > BOARDS[levelOf(k)].y - tall(o) - 20);
  if (i < 0) return;
  polish(g, i, moved); rubbed += Math.min(moved, 60); if (rubbed > 1100) learn("brillo", slotX(i), BOARDS[levelOf(i)].y - 160);
  if (Math.floor(rubbed / 45) !== Math.floor((rubbed - Math.min(moved, 60)) / 45)) sparkle(p.x + between0(-14, 14), p.y + between0(-14, 14), "#ffffff");
}
addEventListener("pointermove", (e) => {
  const p = world(e); pointer = { ...p, inside: true };
  if (g.laser.on) aim(e);
  if (last) { const dtm = Math.max(8, e.timeStamp - last.t); vel.x += ((p.x - last.x) / dtm * 1000 - vel.x) * 0.5; vel.y += ((p.y - last.y) / dtm * 1000 - vel.y) * 0.5; }
  const moved = last ? Math.hypot(p.x - last.x, p.y - last.y) : 0; last = { x: p.x, y: p.y, t: e.timeStamp };
  if (press?.start && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) { const start = press.start; press.start = null; press.moved = true; start(); }
  if (held) aimHeld();
  else if (!g.laser.on && !press) {
    rub(p, moved);
    if (p.y > -60) for (const b of bits) if (!b.still && !["coin", "chick", "water", "spark"].includes(b.kind) && Math.hypot(b.x - p.x, b.y - p.y) < 44) { b.vx += clamp(vel.x, -900, 900) * 0.18; b.vy -= Math.min(260, Math.abs(vel.x) * 0.12); b.vr += vel.x * 0.006; }
  }
  if (p.y > -74) for (const b of bits) if (b.kind === "coin" && !b.fly && b.age > 0.35 && Math.hypot(b.x - p.x, b.y - p.y) < 50) grab(b);
});
document.documentElement.addEventListener("pointerleave", () => (pointer.inside = false));
addEventListener("pointerup", (e) => {
  const click = press && performance.now() - press.t < 280 && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 7;
  if (held) {
    if (click && held.buy) { const id = held.id; held = null; $("tapa").hidden = true; placeAnywhere(id); } else release();
  } else if (press?.pen) { if (click) sticky = true; else lights(false); }
  press = null;
});
addEventListener("pointercancel", () => { giveBack(); press = null; lights(false); });
/** Si algo te interrumpe, lo que llevabas vuelve a un sitio seguro. */
function giveBack() {
  const h = held; if (!h) return; const free = g.shelf.findIndex((o, i) => !o && i < slotsOf(g));
  vel = { x: 0, y: 0 };
  if (h.o && free >= 0) { place(g, h.o, free, 1); held = null; } else if (h.o || (h.kind === "cat" && !h.id)) return release(); else held = null;
  $("tapa").hidden = !g.laser.on;
}
$("tapa").addEventListener("pointerdown", (e) => { e.preventDefault(); if (sticky) lights(false); });
addEventListener("keydown", (e) => {
  if (e.key === "Escape") { giveBack(); lights(false); }
  const d = { ArrowLeft: [-22, 0], ArrowRight: [22, 0], ArrowUp: [0, -18], ArrowDown: [0, 18] }[e.key];
  if (d && sticky) { e.preventDefault(); g.laser.x = clamp(g.laser.x + d[0], 250, 1010); g.laser.y = clamp(g.laser.y + d[1], -520, -10); }
});
handle($("gato"), () => { const ev = []; if (grabCat(g, ev)) { hold({ kind: "cat" }); sound.meow(); } onEvents(ev); }, (e) => {
  const ev = [], zone = zoneOf(e), c = g.cat; wakeAudio();
  if (c.state === "boxed") { look.petted = 2; sound.purr(); floats.push({ x: BOX.x + 170, y: -200, t: 0, text: "♥", sub: "", small: true }); return; }
  if (!poke(g, zone, ev)) return;
  const y = footing(c) - 170; if (zone === "head") { look.petted = 2; sound.purr(); learn("mimo", c.x, y); floats.push({ x: c.x + 30, y: footing(c) - 130, t: 0, text: "♥", sub: "", small: true }); }
  if (zone === "nose") { tone(700, 0.08, 0.12, "triangle", 0, 900); learn("nariz", c.x, y); }
  if (zone === "belly") { sound.ouch(); flash = { t: 0.25, x: pointer.x, y: pointer.y }; shout(c.x, y + 20, "¡Ñaca!"); learn("barriga", c.x, y - 40); }
  if (zone === "tail") { sound.hiss(); shout(c.x, y + 20, "¡Fuuu!"); learn("cola", c.x, y - 40); }
  onEvents(ev);
});
$("visita").addEventListener("click", () => {
  wakeAudio(); const ev = [], v = g.guest; if (!petGuest(g, ev)) return;
  guestLook.petted = 1.2; sound.purr(); floats.push({ x: v.x, y: catY(0) - 150, t: 0, text: ev.length ? "¡Se queda!" : "♥".repeat(v.pets), sub: ev.length ? CATS[v.id].name : "", gold: !!ev.length });
  if (ev.length) sound.mew();
});
$("regalo").addEventListener("click", () => {
  wakeAudio(); const p = g.parcel, s = g.shelf.findIndex((o, i) => !o && i < slotsOf(g));
  if (!p) return;
  if (s < 0) { floats.push({ x: p.x, y: -100, t: 0, text: "No cabe", sub: "Haz sitio en la repisa" }); return; }
  put(g, p.id, s, 2, true); g.parcel = null; sound.buy(); shout(slotX(s), BOARDS[levelOf(s)].y - 120, ITEMS[p.id].name);
});

/* ================================================================== Álbum y mudanza */
const picture = (w, h, draw) => { const q = 2, cv = canvasOf(w * q, h * q), c = cv.getContext("2d"); cv.style.cssText = `width:${w}px;height:${h}px`; c.scale(q, q); c.lineCap = c.lineJoin = "round"; draw(c); return cv; };
const node = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
function openAlbum() {
  const d = $("album"); d.replaceChildren(node("h2", { id: "albumT", textContent: "Álbum de añicos" }), node("p", { textContent: `${Object.keys(g.album).length} de 18 cosas rotas. En amarillo, las que cayeron doradas.` }));
  for (const h of HOUSES) d.append(node("h3", { textContent: h.name }), node("div", { className: "fila" }, ...[...h.items, h.rare].map((id) => {
    const a = g.album[id];
    return node("figure", { className: a ? (a.gold ? "oro" : "") : "no" }, picture(76, 74, (c) => { c.translate(38, 68); c.scale(0.66, 0.66); if (a) { drawItem(c, id); drawFace(c, ...FACE[id], a.gold ? "oro" : "calma"); } else drawShade(c, id, "#cdb99a"); }), a ? ITEMS[id].name : "¿?", node("small", { textContent: a ? `${a.n} ${a.n === 1 ? "rota" : "rotas"}` : id === h.rare ? "En paquete" : "" }));
  })));
  const got = Object.keys(g.tricks).length, all = Object.keys(TRICKS);
  d.append(node("h3", { textContent: `Trucos: ${got} de ${all.length}` }), node("ul", { className: "trucos" }, ...all.map((id) => node("li", { className: g.tricks[id] ? "si" : "", textContent: g.tricks[id] ? TRICKS[id][0] : TRICKS[id][1] }))));
  d.append(node("button", { className: "cerrar", type: "button", textContent: "Cerrar", onclick: () => d.close() })); d.showModal(); d.scrollTop = 0;
}
function openMove() {
  const d = $("mudanza"), next = HOUSES[(g.moves + 1) % 3];
  d.replaceChildren(node("h2", { id: "mudanzaT", textContent: `Nos mudamos a ${next.name.toLowerCase()}`.replace("a el ", "al ") }), node("p", { textContent: "Se quedan las monedas y lo que haya en la repisa. Vienen los gatos y las mejoras, y todo paga el doble. Elige de quién heredan la manía los demás." }),
    node("div", { className: "manias" }, ...g.crowd.map((id) => node("button", { type: "button", disabled: g.traits.includes(CATS[id].trait), onclick: () => { d.close(); leaveHome(id); } }, picture(116, 108, (c) => drawStill(c, id, "sit", 62, 100, 0.6, { pup: 0.8, lid: 0 })), node("b", { textContent: CATS[id].name }), g.traits.includes(CATS[id].trait) ? "Ya la tienen todos" : CATS[id].says))),
    node("button", { className: "cerrar", type: "button", textContent: "Todavía no", onclick: () => d.close() }));
  d.showModal();
}
function leaveHome(id) {
  sound.buy();
  sinking = { t: 0, done: false, run() { move(g, id); g.seen = Math.max(20, g.money); bits = []; falling = []; floats = []; queue = []; flying = 0; slide.clear(); look = newLook(); toysAway(); } };
}
$("libreta").addEventListener("click", openAlbum); $("furgo").addEventListener("click", openMove);
for (const id of ["album", "mudanza"]) $(id).addEventListener("click", (e) => { if (e.target === $(id)) $(id).close(); });

function wakeAudio() { audio ??= new AudioContext(); if (audio.state === "suspended") audio.resume(); }
addEventListener("pointerdown", wakeAudio);

/* ================================================================== Mandos */
const pressed = (attr, value) => document.querySelectorAll(`[data-${attr}]`).forEach((b) => b.setAttribute("aria-pressed", b.dataset[attr] === value));
document.querySelectorAll("[data-dark]").forEach((b) => (b.onclick = () => { document.body.classList.toggle("oscuro", !!b.dataset.dark); pressed("dark", b.dataset.dark); }));
document.querySelectorAll("[data-size]").forEach((b) => (b.onclick = () => { shrink = !!b.dataset.size; pressed("size", b.dataset.size); }));
$("rico").onclick = () => { g.money += 2000; };
$("maduro").onclick = () => { for (const o of g.shelf) for (const q of stackOf(o)) q.age = ITEMS[q.id].time; };
$("locura").onclick = () => { if (!g.cat.hop && !LOOSE.includes(g.cat.state)) go(g.cat, "wiggle", 1.9), onEvents([{ type: "wiggle" }]); };
$("llama").onclick = () => { if (!g.guest) g.nextGuest = 0; };
$("bicho").onclick = () => { if (!g.fly) g.nextFly = 0; };
$("lleno").onclick = () => { ready = {}; water = 1; robot.wait = 0; };
$("caja").onclick = () => { if (!g.parcel) g.nextParcel = 0; };
$("muda").onclick = () => { g.here = Math.max(g.here, moveGoal(g)); };
$("sonido").onclick = () => { loud = !loud; $("sonido").setAttribute("aria-pressed", loud); };
$("again").onclick = start;
$("sonido").setAttribute("aria-pressed", loud); pressed("dark", ""); pressed("size", "1");

g = newGame(); start();
document.fonts.load("800 20px Rotulo").finally(() => { stamps.clear(); requestAnimationFrame(frame); });
