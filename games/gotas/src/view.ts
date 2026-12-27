import { chainBonus, DRY, GLASS, TREMBLE } from "./balance.ts";
import type { Points } from "./channel.ts";
import { fingerWidth, writeFinger } from "./letters.ts";
import type { Drop, Game } from "./sim.ts";
import { STEP_SECONDS } from "./sim.ts";
import { createStreet, makeCanvas } from "./street.ts";

const { width: W, height: H } = GLASS;
const PATH_WIDTH = 13;
/** El agua se dibuja algo mayor de lo que mide: su borde se funde. */
const PLUMP = 1.32;
const FADE_MS = 160;
const FADE = 0.045;
const STREET_MS = { open: 90, mini: 250 };
/** Tamaño de los litros en la recogida, que se ve a un tercio. */
const MINI_SIZE = 62;
const LESSON_MS = 1400;
const SPRITE = 96;

/** Lo que se escribe en el vaho. */
export interface Words {
  amount: string;
  /** Frase de la derecha, y cuándo se empezó a escribir. */
  lesson: string;
  since: number;
  /** En la recogida, lo que ganaste mientras no estabas. */
  away: string;
}

const VERTEX = "attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
/**
 * `water` guarda hacia dónde mira la superficie (rojo y verde), cuánto hace de lente (azul) y dónde hay agua (alfa).
 * `mask` guarda dónde está limpio el vaho (alfa) y dónde es dorado (rojo).
 */
const FRAGMENT = `precision highp float;varying vec2 u;uniform vec2 size;uniform sampler2D street,haze,water,mask;
void main(){
  vec2 px=1./size;vec4 w=texture2D(water,u);vec4 m=texture2D(mask,u);float clear=smoothstep(.08,.75,m.a);float gold=m.r*smoothstep(.05,.4,m.a);
  vec3 sharp=texture2D(street,u).rgb;vec3 soft=texture2D(haze,u).rgb;
  float grain=fract(sin(dot(floor(u*size),vec2(12.9,78.2)))*43758.5);
  vec3 fog=mix(soft,vec3(.80,.85,.86),.52+.1*(1.-u.y))+(grain-.5)*.025;
  vec3 c=mix(fog,mix(sharp*.95,vec3(1.,.78,.3),gold*.45),clear);
  float edge=texture2D(mask,u+px*vec2(0.,2.5)).a-texture2D(mask,u-px*vec2(0.,2.5)).a;c+=edge*.14;
  float shade=smoothstep(.42,.62,texture2D(water,u+px*vec2(-1.,5.)).a);c*=1.-.3*shade;
  float a=smoothstep(.44,.54,w.a);
  if(a>0.){vec2 n=w.rg*2.-1.;n.y=-n.y;float d=length(n);
    vec2 q=clamp(vec2(.5)+(u-.5)*.35-n*vec2(.32,.42),0.,1.);
    vec3 inside=mix(texture2D(haze,clamp(u-n*vec2(.05,.3),0.,1.)).rgb*.92,texture2D(street,q).rgb,w.b);
    inside=mix(inside,inside*.35+vec3(.95,.66,.14)*.75,gold);
    inside=inside*1.08+.03;inside*=1.-.55*smoothstep(.45,1.05,d)*(.55+.45*n.y);inside+=.28*smoothstep(.5,1.,d)*max(0.,-n.y);
    inside+=smoothstep(.2,.06,length(n-vec2(-.34,.42)))*.85;c=mix(c,inside,a);}
  gl_FragColor=vec4(c,1.);}`;
const TEXTURES = ["street", "haze", "water", "mask"] as const;
type Texture = (typeof TEXTURES)[number];

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** La superficie de una gota, una vez; después solo se copia a su tamaño. */
function sprite(lens: number): HTMLCanvasElement {
  const ctx = makeCanvas(SPRITE, SPRITE);
  const image = ctx.createImageData(SPRITE, SPRITE);
  for (let i = 0; i < SPRITE * SPRITE; i++) {
    const x = ((i % SPRITE) - (SPRITE - 1) / 2) / (SPRITE / 2);
    const y = (Math.floor(i / SPRITE) - (SPRITE - 1) / 2) / (SPRITE / 2);
    image.data.set([128 + 127 * clamp(x * 1.35, -1, 1), 128 + 127 * clamp(y * 1.35, -1, 1), lens, 255 * clamp((1 - Math.hypot(x, y)) / 0.5, 0, 1)], 4 * i);
  }
  ctx.putImageData(image, 0, 0);
  return ctx.canvas;
}

/** `null` si la tarjeta gráfica no puede. */
function createShader(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
  if (!gl) return null;
  let size: WebGLUniformLocation | null = null;
  let ready = false;
  function setUp(): void {
    if (!gl) return;
    const program = gl.createProgram()!;
    for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    ready = gl.getProgramParameter(program, gl.LINK_STATUS) === true;
    if (!ready) {
      if (!gl.isContextLost()) console.error("El cristal no se pudo preparar", gl.getProgramInfoLog(program));
      return;
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    TEXTURES.forEach((name, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
      for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
      gl.uniform1i(gl.getUniformLocation(program, name), i);
    });
    size = gl.getUniformLocation(program, "size");
  }
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    ready = false;
  });
  canvas.addEventListener("webglcontextrestored", setUp);
  setUp();
  return {
    upload(name: Texture, image: HTMLCanvasElement): void {
      if (!ready) return;
      gl.activeTexture(gl.TEXTURE0 + TEXTURES.indexOf(name));
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    },
    draw(): void {
      if (!ready) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, W, H);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

export function createGlassView(canvas: HTMLCanvasElement, game: Game) {
  const shader = createShader(canvas);
  const flat = shader ? null : canvas.getContext("2d");
  const street = createStreet();
  const [bead, lens] = [sprite(0), sprite(255)];
  /** Aplastamiento propio de cada gota, para que no sean todas iguales. */
  const shapes = new WeakMap<Drop, number>();
  // Cada capa se dibuja en la escala del cristal inicial, con `detail` puntos por unidad.
  const layer = () => makeCanvas(1, 1);
  const [water, wipe, writing, mask] = [layer(), layer(), layer(), layer()];
  let detail = 0;
  let steppedAt = 0;
  let fadedAt = 0;
  let streetAt = -Infinity;
  let written = "";

  function resize(next: number): void {
    if (next === detail) return;
    detail = next;
    for (const { canvas: c } of [water, wipe, writing, mask, { canvas }]) {
      c.width = Math.round(W * detail);
      c.height = Math.round(H * detail);
    }
    for (const ctx of [water, wipe, writing, mask]) {
      ctx.scale(detail, detail);
      ctx.lineCap = ctx.lineJoin = "round";
    }
    written = "";
    streetAt = -Infinity;
  }

  /** Dónde está ahora una gota, sobre el cristal inicial. */
  function seen(drop: Drop, now: number): { x: number; y: number; r: number } {
    const part = drop === game.held ? 1 : clamp((now - steppedAt) / (STEP_SECONDS * 1000), 0, 1);
    const { scale } = game;
    return {
      x: (drop.fromX + (drop.x - drop.fromX) * part) / scale,
      y: (drop.fromY + (drop.y - drop.fromY) * part) / scale,
      r: drop.radius / scale,
    };
  }

  function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawWater(now: number, calm: boolean): void {
    water.clearRect(0, 0, W, H);
    const after = clamp((now - steppedAt) / 1000, 0, STEP_SECONDS);
    for (const drop of game.drops) {
      const { x, y, r } = seen(drop, now);
      let shape = shapes.get(drop);
      if (!shape) shapes.set(drop, (shape = 0.9 + 0.22 * Math.random()));
      const size = r * PLUMP * Math.min(1, 0.35 + (drop.age * STEP_SECONDS + after) * 2.5);
      const jelly = 0.25 * Math.exp(-7 * (drop.sinceMeal * STEP_SECONDS + after));
      const rushing = drop.falling ? 1 : 0;
      const wide = size * (shape - rushing * 0.1 + jelly * 0.5);
      const tall = size * (2 - shape + rushing * 0.16 - jelly * 0.3);
      const shake = drop === game.held && game.strain > TREMBLE && !calm ? Math.sin(now / 24) * 2 : 0;
      // Las pequeñas son cuentas lisas; las grandes enseñan la calle del revés.
      const clarity = clamp((drop.units - 5) / 14, 0, 1);
      const put = (image: HTMLCanvasElement) => water.drawImage(image, x - wide + shake, y - tall, 2 * wide, 2 * tall);
      put(bead);
      if (clarity) {
        water.globalAlpha = clarity;
        put(lens);
        water.globalAlpha = 1;
      }
      if (rushing) water.drawImage(clarity > 0.5 ? lens : bead, x - wide * 0.6, y - tall * 1.55, wide * 1.2, tall * 1.5);
      if (drop.falling || drop === game.held) dot(wipe, x, y, r * 0.8, drop.golden ? "rgb(255 0 0 / .9)" : "rgb(0 0 0 / .9)");
    }
    if (now - fadedAt < FADE_MS) return;
    fadedAt = now;
    wipe.globalCompositeOperation = "destination-out";
    wipe.fillStyle = `rgb(0 0 0 / ${FADE})`;
    wipe.fillRect(0, 0, W, H);
    wipe.globalCompositeOperation = "source-over";
  }

  function stroke(points: Points, alpha: number): void {
    writing.globalAlpha = alpha;
    writing.lineWidth = PATH_WIDTH;
    writing.beginPath();
    writing.moveTo(points[0]!, points[1]!);
    for (let i = 2; i < points.length; i += 2) writing.lineTo(points[i]!, points[i + 1]!);
    writing.stroke();
    writing.globalAlpha = 1;
  }

  /** Caminos y letras: solo se repiten cuando cambian. */
  function write(now: number, pen: Points | null, words: Words, mini: boolean, full: boolean): void {
    const chain = !mini && game.held && game.held.chain > 3 ? `×${chainBonus(game.held.chain).toFixed(1).replace(".", ",")}` : "";
    const done = clamp((now - words.since) / LESSON_MS, 0, 1);
    const state = [mini, words.amount, words.away, chain || `${words.lesson}${Math.ceil(done * words.lesson.length)}`, pen?.length, full, ...game.channels.map((c) => c.points.join())].join("|");
    if (state === written) return;
    written = state;
    writing.clearRect(0, 0, W, H);
    // El más antiguo se empaña mientras dibujas el que va a sustituirlo.
    game.channels.forEach(({ points }, i) => stroke(points, pen && full && i === 0 ? 0.3 : 1));
    if (pen && pen.length >= 4) stroke(pen, 1);
    if (mini) {
      const text = words.away || words.amount;
      const size = Math.min(MINI_SIZE, (MINI_SIZE * (W - 50)) / fingerWidth(text, MINI_SIZE));
      writeFinger(writing, text, (W - fingerWidth(text, size)) / 2, DRY - 12, size, size / 5);
      return;
    }
    const right = chain ? fingerWidth(chain, 38) : fingerWidth(words.lesson, 20);
    // Una cifra larga se escribe más pequeña antes que pisar la lección.
    const size = Math.min(38, (38 * (W - 64 - right)) / fingerWidth(words.amount, 38));
    writeFinger(writing, words.amount, 22, 56, size, (7 * size) / 38);
    const unit = 36 + fingerWidth(words.amount, size);
    if (!words.lesson || unit + fingerWidth("litros", 20) + 20 < W - 24 - right) writeFinger(writing, "litros", unit, 56, 20, 4);
    if (chain) writeFinger(writing, chain, W - 24 - right, 56, 38, 7);
    else if (words.lesson) writeFinger(writing, words.lesson, W - 24 - right, 54, 20, 4.2, done);
  }

  function drawMask(now: number): void {
    mask.clearRect(0, 0, W, H);
    mask.drawImage(wipe.canvas, 0, 0, W, H);
    mask.drawImage(writing.canvas, 0, 0, W, H);
    for (const drop of game.drops) {
      if (!drop.golden) continue;
      const { x, y, r } = seen(drop, now);
      dot(mask, x, y, r * 1.5, "#f00");
    }
  }

  /** Sin tarjeta gráfica: vaho, calle y gotas lisas. */
  function drawFlat(ctx: CanvasRenderingContext2D, now: number): void {
    const [w, h] = [canvas.width, canvas.height];
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(mask.canvas, 0, 0);
    ctx.globalCompositeOperation = "source-in";
    ctx.drawImage(street.sharp, 0, 0, w, h);
    ctx.globalCompositeOperation = "destination-over";
    ctx.fillStyle = "rgb(204 217 219 / .55)";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(street.soft, 0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";
    for (const drop of game.drops) {
      const { x, y, r } = seen(drop, now);
      dot(ctx, x * detail, y * detail, r * detail, drop.golden ? "#e8a92e" : "rgb(58 92 112 / .8)");
      dot(ctx, (x - r * 0.3) * detail, (y - r * 0.35) * detail, r * 0.18 * detail, "#fff");
    }
  }

  return {
    stepped: (now: number): void => void (steppedAt = now),
    draw(now: number, scene: { pen: Points | null; words: Words; mini: boolean; full: boolean; calm: boolean }): void {
      const { mini, calm } = scene;
      resize(mini ? 0.5 : Math.min(2, Math.max(1, devicePixelRatio)));
      if (now - streetAt > (mini ? STREET_MS.mini : STREET_MS.open)) {
        streetAt = now;
        street.paint(now / 1000, game.rainbowLeft > 0);
        shader?.upload("street", street.sharp);
        shader?.upload("haze", street.soft);
      }
      drawWater(now, calm);
      write(now, scene.pen, scene.words, mini, scene.full);
      drawMask(now);
      if (flat) return drawFlat(flat, now);
      shader!.upload("water", water.canvas);
      shader!.upload("mask", mask.canvas);
      shader!.draw();
    },
    /** La mayor de las que hay bajo un punto del cristal inicial. */
    pick(x: number, y: number, margin: number): Drop | null {
      const now = performance.now();
      const near = game.drops.filter((drop) => {
        const at = seen(drop, now);
        return Math.hypot(at.x - x, at.y - y) < at.r + margin;
      });
      return near.reduce<Drop | null>((best, drop) => (best && best.units >= drop.units ? best : drop), null);
    },
  };
}
