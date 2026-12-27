/** La escena: 1400 × 460, con el origen arriba a la izquierda; el tejado asoma por encima. Y lo que usan todos para moverla. */
import { INGREDIENTS, ING_IDS, type IngId } from "./data.ts";
import { box, dots, el, INK, ln, ot, p, pic, vol } from "./art/pen.ts";
import { BAR, BELLOWS, BOOK, BOWL, BULBS, CAT, CRANK, FRAME, FRAME_AT, JAR, JARS, LAMP, LEAVES, LOGO, MAT, PESTLE, PLANTER, POT, SHELF, SPOUTS, STILL_ART, TEAPOT, TRAY, TRAY_LIP, W } from "./art/store.ts";
import { articlePic, DRAGON, EGG, itemPic } from "./art/things.ts";
import { G } from "./state.ts";

export const SCENE = { w: 1400, h: 460, roof: 52 };
export const SLOTS = [110, 262, 414, 566, 716] as const;
/** Altura de lo que se desliza por la barra. */
export const BAR_Y = 318;
/** Centro del farol: ahí dan vueltas las polillas. */
export const LAMP_AT = { x: 948, y: 116 };
export const POT_AT = { x: 1085, y: 235 };
export const MORTAR_AT = { x: 934, y: 270 };
export const MAT_AT = { x: 1326, y: 250 };
export const STILL_AT = { x: 1056, y: 104 };
export const CRANK_AT = { x: 1032, y: 117 };
/** Todo lo que hierve se mide desde la boca del caldero. */
export const POT_MOUTH = 132;
export const FOAM_RISE = 92;

export const $ = <T extends Element = HTMLElement>(id: string): T => document.getElementById(id) as unknown as T;
export const at = (x: number, y: number, html: string, attrs = ""): string => `<div class="abs" style="left:${x}px;top:${y}px" ${attrs}>${html}</div>`;
export function make(parent: Element, cls: string, html: string, style = "", k = ""): HTMLElement {
  const d = document.createElement("div");
  d.className = cls;
  d.innerHTML = html;
  d.style.cssText = style;
  if (k) d.dataset.k = k;
  parent.append(d);
  return d;
}

const fire = [["M12 34q-10 -14 4 -26q10 14 4 26Z", "#ff5a3c"], ["M34 34q-12 -18 4 -32q12 16 4 32Z", "#ffb12c"], ["M58 34q-12 -16 3 -28q12 14 4 28Z", "#ee5a24"], ["M78 34q-10 -12 3 -22q9 10 3 22Z", "#ffb12c"]];
/** Un cesto para el huevo, hasta que nazca lo que lleva dentro. */
const NEST = pic(64, 74, ln("M32 0V14M32 14L10 50M32 14L54 50", INK, 4) + ot("M4 48H60Q58 70 32 70Q6 70 4 48Z", W.l, 3) + ln("M10 56H54M16 63H48", W.d, 3), false);

/** Un montón: dos detrás y el que se coge delante. */
function heap(id: IngId): string {
  const one = (size: number) => itemPic({ id, form: "entero" }, size);
  return `<div class="abs" style="left:-2px;top:12px;rotate:-24deg">${one(42)}</div><div class="abs" style="left:34px;top:10px;rotate:28deg">${one(42)}</div><div class="abs front" style="left:9px;top:8px">${one(56)}</div>`;
}
export function buildScene(root: HTMLElement): void {
  root.innerHTML = `
  <div id="hole"><div id="land"></div><div id="sun"></div><div id="crowd"></div>
    <div id="blind"><div id="paper">${pic(814, 242, p("M0 0H814V242H0Z", "#fff1d0") + Array.from({ length: 6 }, (_, i) => p(`M0 ${20 + i * 40}H814v20H0Z`, "#ffe6b4")).join("") + p("M360 96a62 62 0 1 0 74 88a52 52 0 1 1 -74 -88Z", "#ffdc9c") + ln("M470 104h22l-22 24h22M506 74h15l-15 17h15", "#ffdc9c", 7) + ot("M-6 222H820V240H-6Z", "#ff5a6e", 4) + ot(el(407, 231, 9), "#ffd34d", 3), false)}</div><div id="shadows"></div><div id="word"></div></div></div>
  <div class="deaf" style="left:${FRAME_AT.x}px;top:${FRAME_AT.y}px;z-index:1">${FRAME}</div>
  <div id="bulbs" class="deaf" style="left:483px;top:-58px;z-index:1" hidden>${BULBS}</div>
  <div id="title" class="deaf" style="left:505px;top:-38px;z-index:1" role="img" aria-label="Lo de siempre">${LOGO}</div>
  <div id="cat" class="abs tool" data-k="cat" title="Vive aquí" style="left:1112px;top:-46px;z-index:2">${CAT}</div>
  <div id="day" style="z-index:1"><b id="where"></b><div id="pips"></div></div>
  <button id="book" type="button" style="z-index:3" title="Cuaderno" aria-label="Abrir el cuaderno">${BOOK}</button>
  <button id="mute" type="button" style="z-index:3"></button>
  <button id="cord" type="button" aria-label="Bajar o subir la persiana"><svg width="110" height="86">${ln("M55 0L30 38M55 0L80 38", INK, 8)}${ln("M55 0L30 38M55 0L80 38", "#fff1d0", 3.4)}${ot(box(4, 40, 102, 40, 11), "#1d8a55", 3.6)}${ot(box(4, 35, 102, 40, 11), "#5ed34f", 3.6)}<path id="cordicon" fill="${INK}"/><text x="64" y="61" text-anchor="middle" font-size="18" fill="${INK}" id="cordword">Esperar</text></svg></button>
  <div style="z-index:1" id="back">
    ${at(918, 50, LAMP)}
    <div id="jars" class="abs" style="left:1000px;top:86px">${JARS}</div>
    <div id="still" class="abs tool" data-k="still" style="left:988px;top:50px" hidden>${STILL_ART}
      <svg class="abs" width="136" height="108" style="left:0;top:0"><path id="flask" fill="none"/><path id="drip" fill="none"/></svg>
      <div id="instill" class="abs" style="left:70px;top:-12px"></div><div id="crank" class="abs" style="left:14px;top:37px">${CRANK}</div></div>
    <div id="moths"></div>
    ${at(1132, 150, SHELF)}
    <div class="shelf" data-k="art:vela" style="left:1144px;top:86px">${articlePic("vela", false, 68)}</div>
    <div class="shelf" data-k="art:amuleto" style="left:1181px;top:94px">${articlePic("amuleto", false, 58)}</div>
    <div class="shelf" data-k="art:ovillo" style="left:1229px;top:107px">${articlePic("ovillo", false, 46)}</div>
    <div class="shelf" data-k="art:escoba" style="left:1276px;top:64px">${articlePic("escoba", false, 90)}</div>
    <div class="shelf" id="planter" data-k="planter" title="Mandrágora" style="left:1318px;top:82px;width:56px;height:70px"><div id="leaves" class="abs" style="transform-origin:50% 100%">${LEAVES}</div><div class="abs" style="top:32px">${PLANTER}</div></div>
    <div id="pet" class="abs tool" data-k="pet" style="left:1196px;top:172px" hidden></div>
  </div>
  <div class="deaf" style="left:-12px;top:284px;z-index:1">${BAR}</div>
  <div style="z-index:2" id="over">
    <svg class="abs deaf" width="1400" height="370">${([[934, 340, 50, 9], [1085, 348, 100, 11], [1226, 349, 54, 7], [1326, 350, 66, 8], [847, 357, 27, 5]] as const).map(([x, y, a, b]) => p(el(x, y, a, b), "#d07c3e")).join("")}</svg><div id="hands"></div>
    ${at(819, 296, `${JAR}<svg id="sad" class="abs" width="38" height="24" style="left:9px;top:42px" hidden>${dots([[10, 6], [28, 6]], 3, INK)}${ln("M12 17q7 -7 14 0", INK, 3)}</svg>`, 'id="jar" data-k="jar"')}
    <div class="abs tool" id="mortar" data-k="mortar" style="left:884px;top:212px;width:100px;height:130px"><div id="pestle" class="abs" style="left:34px;top:4px">${PESTLE}</div><div id="bowl" class="abs" style="left:0;top:56px">${BOWL}</div><div id="inbowl" class="abs" style="left:25px;top:38px"></div></div>
    <div class="abs" id="pot" data-k="pot" style="left:980px;top:120px;width:210px;height:232px">
      <svg class="abs" width="210" height="232" id="stick"></svg><div class="abs" style="left:58px;top:196px;transform-origin:50% 100%" id="blaze"><svg width="94" height="34"><g stroke="${INK}" stroke-width="3" stroke-linejoin="round">${fire.map(([d, c]) => `<path class="flame" d="${d}" fill="${c}"/>`).join("")}</g></svg></div><div class="abs" style="top:104px">${POT}</div>
      <div id="spouts" class="abs" style="top:176px" hidden>${SPOUTS}</div>
      <svg class="abs" width="210" height="232"><ellipse id="liquid" cx="105" cy="${POT_MOUTH}" rx="80" ry="14" stroke="${INK}" stroke-width="3.4"/><path d="M46 131q8 -8 28 -9" stroke="#ffffff" stroke-width="5" stroke-linecap="round" fill="none"/></svg>
      <div id="inpot"></div><svg class="abs deaf" width="210" height="232"><path id="foam" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/><path id="foam2"/><path id="mark" fill="none" stroke="#ffffff" stroke-width="5" stroke-dasharray="2 11" stroke-linecap="round"/></svg>
    </div>
    <div class="abs tool" id="bellows" data-k="bellows" style="left:1166px;top:278px;width:116px;height:76px">${BELLOWS}</div>
    <div class="abs" id="mat" data-k="mat" style="left:1262px;top:190px;width:124px;height:160px"><div class="abs" style="left:-4px;top:122px">${MAT}</div><div id="onmat"></div><svg class="abs" width="110" height="110" style="left:9px;top:14px;overflow:visible" id="sign"></svg></div>
    <div id="things"></div>
  </div>
  <div style="z-index:2" id="low">
    <div class="abs deaf" style="left:870px;top:360px">${TRAY}</div>
    ${ING_IDS.filter((id) => id !== "polilla" && id !== "mandragora").map((id, i) => `<div class="drawer" data-k="ing:${id}" style="left:${886 + i * 82}px" title="${INGREDIENTS[id].name}">${heap(id)}</div>`).join("")}
    <div class="abs deaf" style="left:870px;top:426px">${TRAY_LIP}</div>
    <div id="teapot" class="abs tool" data-k="tea" title="Servir un té" style="left:798px;top:372px" hidden>${TEAPOT}<div class="abs" style="left:-6px;top:58px">${pic(78, 20, vol("M3 4H75V12H3Z", W.d, W.l, 0, -4) + ot("M12 12h8v6h-8ZM58 12h8v6h-8Z", W.d, 2.6), false)}</div></div>
    <div id="ticks"></div></div>
  <div id="coins" class="deaf" style="z-index:3">0</div>
  <div id="dark" class="deaf" style="z-index:4" hidden></div>
  <div style="z-index:5" id="talk"></div>
  <div id="close" hidden></div>
  <div id="held"></div>`;
}
export const petArt = (pet: "egg" | "dragon"): string => (pet === "egg" ? NEST + at(12, 8, EGG) : DRAGON);

// --- El tiempo del juego: con la persiana bajada, se para ---
let timers: { at: number; fn: () => void }[] = [];
export const later = (seconds: number, fn: () => void): void => void timers.push({ at: G.clock + seconds, fn });
export const wait = (seconds: number): Promise<void> => new Promise((ok) => later(seconds, ok));
export function runTimers(): void {
  const due = timers.filter((t) => t.at <= G.clock);
  if (!due.length) return;
  timers = timers.filter((t) => t.at > G.clock);
  for (const { fn } of due) fn();
}

export const rnd = (a: number, b: number): number => a + Math.random() * (b - a);
export const one = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;
export const move = (node: Element, frames: Keyframe[], ms: number, more: KeyframeAnimationOptions = {}): Promise<unknown> =>
  node.animate(frames, { duration: ms, easing: "ease-in-out", fill: "both", ...more }).finished.catch(() => {});
export const wobble = (node: Element, prop: "rotate" | "scale", values: readonly string[], ms: number): Promise<unknown> =>
  move(node, values.map((v) => ({ [prop]: v })), ms, { fill: "none" });
/** Vuelve a empezar una animación de la hoja de estilos. */
export function replay(node: HTMLElement, cls: string): void {
  node.classList.remove(cls);
  void node.offsetWidth;
  node.classList.add(cls);
}
/** Chispas, humo o migas. */
export function burst(x: number, y: number, n: number, colors: readonly string[], far = 46, size = 7): void {
  for (let i = 0; i < n; i++) {
    const [a, r] = [rnd(0, 6.28), rnd(far * 0.4, far)];
    const d = make($("things"), "abs deaf", "", `left:${x}px;top:${y}px;width:${size}px;height:${size}px;border-radius:50%;background:${one(colors)}`);
    void move(d, [{ transform: "translate(-50%,-50%)" }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r - 14}px) scale(.2)`, opacity: 0 }], rnd(380, 720), { easing: "ease-out" }).then(() => d.remove());
  }
}
export const hush = (): void => document.querySelectorAll(".tip").forEach((t) => t.remove());
/** Un aviso junto a lo que has tocado. */
export function tip(x: number, y: number, text: string, seconds = 2.6): void {
  hush();
  const b = make($("talk"), "bub tip", text, `left:${Math.max(140, Math.min(1260, x))}px;bottom:${-Math.max(58, y)}px`);
  window.setTimeout(() => b.remove(), seconds * 1000);
}
export function shake(): void {
  replay($("scene"), "shake");
  window.setTimeout(() => $("scene").classList.remove("shake"), 500);
}
