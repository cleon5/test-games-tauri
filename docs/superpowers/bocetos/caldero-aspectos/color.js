// Caricatura de color plano: contorno grueso, una sola sombra dura y rasgos exagerados.
// Los mismos dibujos sirven de día y de noche: de noche, lo que mira al caldero coge su luz.
{
  const INK = "#152042";
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => "#" + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, "0")).join("");
  let n = 0;

  const scene = (night) => {
    const k = night ? "k" : "c";
    const dim = (c, t = 0.52) => (night ? mix(c, "#1b2266", t) : c);
    /** Una pieza: color, sombra dura (o luz del caldero, de noche) y contorno. `side`: 1 si el caldero queda a la derecha. */
    const fig = (d, color, { side = 1, x = 9, y = 7, w = 6, deep = 0.3 } = {}) => {
      const id = `${k}${++n}`, base = dim(color);
      const paint = night
        ? `<path d="${d}" style="fill:var(--pale)"/><path d="${d}" fill="${base}" transform="translate(${-side * x * 0.75} ${-y * 0.4})"/>`
        : `<path d="${d}" fill="${mix(color, "#2a2a86", deep)}"/><path d="${d}" fill="${color}" transform="translate(${-x} ${-y})"/>`;
      return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${paint}</g>${w ? `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>` : ""}`;
    };
    const oval = (x, y, a, b = a) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${a * 2} 0a${a} ${b} 0 1 0 ${-a * 2} 0Z`;
    const line = (d, w = 6, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const tube = (d, color, w = 17) => line(d, w + 11) + line(d, w, dim(color));
    const at = (x, y, body, cls = "", more = "") => `<g transform="translate(${x} ${y})" ${more}><g class="${cls}">${body}</g></g>`;
    /** Ojo grande con pupila enorme; `lid` baja el párpado. */
    const eye = (x, y, r, look = [3, 2], lid = 0, skin = "#ffffff") => {
      const id = `${k}${++n}`;
      return `<g class="c-eye"><circle cx="${x}" cy="${y}" r="${r}" fill="${night ? "#fff3cf" : "#fff"}"/><circle cx="${x + look[0]}" cy="${y + look[1]}" r="${r * 0.56}" fill="${INK}"/><circle cx="${x + look[0] - r * 0.2}" cy="${y + look[1] - r * 0.22}" r="${r * 0.2}" fill="#fff"/>${lid ? `<clipPath id="${id}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath><g clip-path="url(#${id})"><rect x="${x - r}" y="${y - r}" width="${r * 2}" height="${r * 2 * lid}" fill="${dim(skin)}"/></g>${line(`M${x - r} ${y - r + r * 2 * lid}H${x + r}`, 5)}` : ""}<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${INK}" stroke-width="5"/></g>`;
    };
    const hand = (x, y, color, turn = 0, side = 1) => `<g transform="translate(${x} ${y}) rotate(${turn})">${fig("M-15 8C-20 -8 -8 -18 -4 -14C-2 -24 10 -24 10 -14C18 -18 24 -8 18 0C22 10 12 20 0 20C-8 20 -13 16 -15 8Z", color, { side, x: 5, y: 4, w: 5 })}</g>`;
    const hat = (color, band, side, s = 1) => `<g transform="scale(${s})">${fig("M-54 4C-54 -28 -44 -58 -34 -82C-28 -104 -8 -112 14 -116C34 -122 46 -142 70 -134C62 -122 68 -108 50 -100C36 -94 34 -84 40 -68C48 -44 52 -22 54 4Z", color, { side, x: 13 })}${line("M-28 -76C-14 -70 -4 -72 6 -80M34 -82C26 -78 20 -78 14 -82", 5)}${fig("M-55 2C-20 14 20 14 55 2L50 -24C20 -12 -20 -12 -49 -24Z", band, { side, x: 8, y: 0 })}${fig("M-104 6C-84 -8 -62 -2 -54 0C-20 12 20 12 54 0C66 -4 90 -10 104 4C100 24 52 32 0 32C-52 32 -104 24 -104 6Z", color, { side, x: 6, y: 9 })}</g>`;
    const shoe = (x, flip, color, side) => `<g transform="translate(${x} 0) scale(${flip} 1)">${fig("M-14 0C-16 -20 8 -22 16 -16C28 -18 40 -26 42 -16C44 -4 34 0 28 0Z", color, { side: side * flip, x: 5, y: 5, w: 5 })}</g>`;

    // ---------- Las tres brujas
    const retama = at(382, 440, `${shoe(-18, -1, "#7a3b8f", 1)}${shoe(16, 1, "#7a3b8f", 1)}
      ${tube("M-36 -48C-66 -44 -74 -26 -60 -12", "#ffc531")}${hand(-58, -10, "#ffc9a0", 150)}
      ${fig("M-50 -8C-60 -50 -40 -78 0 -78C40 -78 60 -50 50 -8C30 2 -30 2 -50 -8Z", "#ffc531")}${fig("M-22 -6C-26 -26 -22 -46 -18 -54H22C28 -40 28 -22 24 -5C8 0 -8 0 -22 -6Z", "#fff1d0", { x: 5 })}
      ${[[-70, -108, 24], [-62, -82, 19], [74, -106, 20]].map(([x, y, r]) => fig(oval(x, y, r), "#dfe6f2", { x: 6 })).join("")}
      ${fig("M-68 -112C-72 -150 -40 -172 4 -172C50 -172 80 -146 74 -108C70 -70 44 -54 4 -54C-36 -54 -64 -72 -68 -112Z", "#ffc9a0", { x: 11 })}
      <ellipse cx="-34" cy="-90" rx="15" ry="11" fill="${dim("#ff8f86", 0.45)}"/>
      ${eye(-4, -128, 20, [6, 3])}${eye(46, -130, 18, [5, 3])}${line("M-22 -80C-4 -62 34 -62 54 -82")}<path d="M2 -70L4 -57L17 -57L18 -68Z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      ${fig("M2 -100C0 -118 22 -124 40 -118C58 -112 58 -90 42 -86C24 -80 6 -84 2 -100Z", "#ff9d86", { x: 6, y: 6 })}
      <g transform="translate(-4 -180) rotate(-8)">${hat("#2fae6b", "#ff5d73", 1, 1.02)}</g>`, "c-hop")
      + `<g class="c-throw">${tube("M418 388C456 386 482 350 480 306", "#ffc531")}${hand(481, 292, "#ffc9a0", 10)}</g>`;
    const puff = (x, y, r) => fig(oval(x, y, r), "#ff7a1f", { side: x < 0 ? 1 : -1, x: 9, y: 9 });
    const centella = at(676, 232, `${puff(-66, -70, 36)}${puff(66, -72, 36)}${puff(-78, -26, 30)}${puff(76, -28, 30)}${puff(-46, -104, 28)}${puff(46, -106, 28)}
      ${fig("M-62 60C-64 4 -30 -10 0 -10C30 -10 64 4 62 60Z", "#e8407c", { side: -1 })}
      ${fig("M-52 -86C-54 -112 -28 -122 0 -122C28 -122 54 -112 52 -84C50 -44 26 -2 0 -2C-26 -2 -50 -46 -52 -86Z", "#b8e35a", { side: 1, x: 3, y: 12 })}
      ${eye(-22, -82, 22, [3, 6])}${eye(24, -84, 17, [0, 6])}
      ${fig("M-6 -66C-10 -54 8 -50 10 -62", "#8fc93a", { w: 5, x: 2, y: 2 })}
      <path d="M-34 -50C-20 -44 22 -44 36 -52C34 -24 16 -8 0 -8C-18 -8 -32 -24 -34 -50Z" fill="#6b1238" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M-30 -48C-18 -44 18 -44 31 -49L28 -38C14 -34 -14 -34 -27 -37Z" fill="#fff"/><path d="M-18 -18C-10 -28 10 -28 16 -18C8 -8 -10 -8 -18 -18Z" fill="#ff6f8a"/>
      <g transform="translate(4 -122) rotate(6)">${hat("#8a4fe0", "#ffd23e", -1, 0.76)}</g>`, "c-hop c-2");
    const bruma = at(1018, 440, `${shoe(-14, -1, "#d8364f", -1)}${shoe(14, 1, "#d8364f", -1)}
      ${fig("M-36 -262C-66 -230 -66 -120 -76 -70C-58 -66 -46 -78 -40 -92C-34 -150 -30 -200 -22 -240Z", "#18b9b4", { side: -1 })}${fig("M36 -262C66 -230 64 -120 78 -70C60 -64 46 -76 40 -92C34 -150 30 -200 22 -240Z", "#18b9b4", { side: -1 })}
      ${tube("M24 -118C62 -110 72 -80 48 -64", "#3f56d6")}${hand(44, -62, "#c9a6f2", 200, -1)}
      ${fig("M-40 -6C-46 -70 -28 -142 0 -142C28 -142 46 -70 40 -6C22 4 -22 4 -40 -6Z", "#3f56d6", { side: -1, x: 12 })}${line("M-14 -40C-10 -36 8 -36 12 -40M-15 -66C-10 -62 8 -62 13 -66", 5, dim("#ffd23e", 0.3))}
      ${fig("M-36 -250C-40 -292 40 -296 40 -250C42 -206 26 -170 6 -144C0 -134 -16 -136 -18 -148C-32 -180 -36 -214 -36 -250Z", "#c9a6f2", { side: -1, x: 10 })}
      ${eye(-13, -236, 19, [-6, 4], 0.36, "#c9a6f2")}${eye(24, -238, 17, [-5, 4], 0.36, "#c9a6f2")}
      ${line("M-16 -168C-6 -158 8 -162 15 -174")}
      ${fig("M4 -216C-22 -226 -64 -214 -90 -180C-96 -170 -86 -166 -78 -170C-64 -178 -28 -176 2 -188C14 -196 14 -210 4 -216Z", "#dcbcff", { side: -1, x: 4, y: 9 })}<circle cx="-44" cy="-203" r="6" fill="${dim("#8f5fc9", 0.3)}" stroke="${INK}" stroke-width="3.6"/>
      <g transform="translate(2 -290) rotate(4)">${hat("#e8395a", "#ffd23e", -1, 0.88)}</g>`, "c-hop c-3")
      + `<g class="c-pour">${tube("M994 322C948 330 922 300 926 268", "#3f56d6")}<g transform="translate(924 228) rotate(-14)"><path d="M-10 -36H10V-14C14 -6 34 4 34 26C34 46 18 54 0 54C-18 54 -34 46 -34 26C-34 4 -14 -6 -10 -14Z" fill="#eaf6ff" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M-30 16C-14 8 14 22 30 16C36 38 18 50 0 50C-18 50 -36 38 -30 16Z" style="fill:var(--color)"/><path d="M-20 20C-20 32 -16 38 -8 42" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none"/><rect x="-13" y="-50" width="26" height="16" rx="5" fill="#c9824a" stroke="${INK}" stroke-width="5"/></g>${hand(926, 262, "#c9a6f2", 180, -1)}</g>`;

    // ---------- El caldero
    const fire = [[-84, 0.95], [-44, 1.25], [2, 1], [46, 1.3], [88, 0.95]].map(([x, s], i) => at(700 + x, 456, `<g transform="scale(${s})"><path d="M-22 0C-36 -22 -16 -32 -14 -54C2 -46 6 -34 8 -26C12 -30 14 -36 14 -42C30 -24 32 -8 20 0Z" fill="#ff5a2b" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M-10 -2C-16 -14 -6 -20 -4 -30C6 -22 14 -12 8 -2Z" fill="#ffd23e"/></g>`, `c-lick c-${(i % 3) + 1}`)).join("");
    const pot = `${fig("M566 396L550 444C548 454 574 456 580 446L606 402Z", "#4a5488", { x: 5 })}${fig("M834 396L850 444C852 454 826 456 820 446L794 402Z", "#4a5488", { x: 5, side: -1 })}<g class="c-pot" style="transform-origin:700px 430px">
      ${fig("M528 292C474 282 462 352 520 350L522 332C498 330 500 306 530 312Z", "#4a5488", { x: 5 })}${fig("M872 292C926 282 938 352 880 350L878 332C902 330 900 306 870 312Z", "#4a5488", { x: 5, side: -1 })}
      ${fig("M532 262C484 336 548 412 640 416H760C852 412 916 336 868 262Z", "#5e6bab", { x: 26, y: 16, side: 0 })}
      ${night ? "" : `<path d="M548 310C544 338 558 362 580 378" fill="none" stroke="#93a0dc" stroke-width="14" stroke-linecap="round"/><path d="M552 290V291" stroke="#93a0dc" stroke-width="14" stroke-linecap="round"/>`}
      <path d="M700 312L712 336L738 340L719 358L724 384L700 371L676 384L681 358L662 340L688 336Z" fill="#ffd23e" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
      ${fig(oval(700, 252, 188, 46), "#7a88c9", { x: 0, y: 9, side: 0 })}<ellipse cx="700" cy="250" rx="162" ry="33" style="fill:var(--color)" stroke="${INK}" stroke-width="6"/>
      <path class="c-swirl" d="M596 252C620 236 700 234 744 246C772 256 704 268 676 260C654 252 692 244 716 250" fill="none" style="stroke:var(--pale)" stroke-width="8" stroke-linecap="round"/></g>${fire}`;
    const stick = `<g class="c-stir"><path d="M790 254L826 60" stroke="${INK}" stroke-width="25" stroke-linecap="round"/><path d="M790 252L826 62" stroke="${dim("#e39a4c", 0.4)}" stroke-width="14" stroke-linecap="round"/>${tube("M724 226C748 214 784 196 804 160", "#e8407c", 16)}${hand(808, 152, "#b8e35a", 70)}</g>${tube("M628 226C612 226 602 222 596 216", "#e8407c", 16)}${hand(592, 216, "#b8e35a", -80)}`;
    const bubbles = [[610, 214, 14], [752, 196, 18], [848, 224, 10], [566, 190, 9]].map(([x, y, r], i) => `<g class="c-bub" style="animation-delay:${-i * 0.7}s"><circle cx="${x}" cy="${y}" r="${r}" style="fill:var(--color)" stroke="${INK}" stroke-width="5"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.24}" fill="#fff"/></g>`).join("");

    // ---------- La comida, con mal genio
    const grump = (y, s = 1) => `${eye(-9 * s, y, 8 * s, [1, 1])}${eye(10 * s, y, 8 * s, [1, 1])}${line(`M${-19 * s} ${y - 11 * s}L${-3 * s} ${y - 5 * s}M${20 * s} ${y - 11 * s}L${4 * s} ${y - 5 * s}`, 4.5)}${line(`M${-7 * s} ${y + 16 * s}C${-3 * s} ${y + 11 * s} ${5 * s} ${y + 11 * s} ${9 * s} ${y + 16 * s}`, 4)}`;
    const food = (x, name, body, cls) => at(x, 384, body, cls, `class="c-food" data-c="${name}"`);
    const bright = (d, color, deep) => { const id = `${k}${++n}`; return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${deep}"/><path d="${d}" fill="${color}" transform="translate(-7 -6)" clip-path="none" style="clip-path:none"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`.replace(`clip-path="none" style="clip-path:none"/>`, "/>").replace(/<path d="([^"]+)" fill="([^"]+)" transform="translate\(-7 -6\)" ?\/>/, `<g clip-path="url(#${id})"><path d="$1" fill="$2" transform="translate(-7 -6)"/></g>`); };
    const foods = food(98, "red", `${bright("M-38 -34C-42 -62 -20 -70 0 -66C22 -70 42 -60 38 -34C36 -8 18 0 0 0C-20 0 -36 -8 -38 -34Z", "#ff4a3a", "#c4203f")}${bright("M-20 -66L-6 -62L0 -82L8 -62L22 -67L12 -54H-10Z", "#3fbf5a", "#249048")}${grump(-36, 1.05)}`, "c-hop c-1")
      + food(178, "yellow", `${bright("M-42 -32C-36 -62 22 -72 34 -42C46 -40 48 -28 36 -24C22 8 -30 4 -42 -32Z", "#ffd62e", "#eaa01a")}${grump(-36, 1)}`, "c-hop c-2")
      + food(252, "blue", `${bright(oval(0, -32, 34, 32), "#3f86ff", "#2653c9")}${bright("M-15 -62L-8 -54L0 -66L8 -54L15 -62L12 -48H-12Z", "#2653c9", "#1c3c99")}${grump(-32, 1)}`, "c-hop c-3");
    const table = `${fig("M92 402L80 448H108L116 402ZM280 402L290 448H318L306 402Z", "#a85a32", { x: 5 })}${fig("M56 384C120 376 276 376 338 384L330 408H64Z", "#d98142", { y: 9, x: 0 })}`;

    // ---------- Clientes
    const king = at(1168, 440, `${shoe(-18, -1, "#2f3c8f", -1)}${shoe(18, 1, "#2f3c8f", -1)}${fig("M-46 -8C-54 -50 -36 -76 0 -76C36 -76 54 -50 46 -8C24 2 -24 2 -46 -8Z", "#e8395a", { side: -1 })}${fig("M-14 -72C-18 -44 -18 -20 -14 -4H14C18 -20 18 -44 14 -72Z", "#fff6e2", { side: -1, x: 4 })}${[-26, -46].map((y) => `<circle cx="0" cy="${y}" r="4.6" fill="${INK}"/>`).join("")}
      ${fig("M-56 -106C-58 -142 -34 -158 0 -158C34 -158 58 -142 56 -106C54 -76 32 -64 0 -64C-32 -64 -54 -76 -56 -106Z", "#ffb98a", { side: -1, x: 10 })}
      ${eye(-20, -126, 18, [-4, -3])}${eye(20, -126, 18, [-4, -3])}
      ${fig("M0 -92C-14 -80 -40 -70 -62 -84C-70 -90 -66 -98 -58 -94C-44 -90 -34 -106 -16 -106C-8 -106 -4 -102 0 -98C4 -102 8 -106 16 -106C34 -106 44 -90 58 -94C66 -98 70 -90 62 -84C40 -70 14 -80 0 -92Z", "#fff6e2", { side: -1, x: 3 })}${fig(oval(0, -106, 14, 12), "#ff8a6a", { side: -1, x: 4, y: 4, w: 5 })}
      <g transform="translate(0 -152) rotate(-6)">${fig("M-52 0L-66 -58L-30 -30L0 -72L30 -30L66 -58L52 0C24 10 -24 10 -52 0Z", "#ffd23e", { side: -1 })}${[[-66, -60, "#ff5d73"], [0, -76, "#39c0ff"], [66, -60, "#5fd06a"]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="9" fill="${c}" stroke="${INK}" stroke-width="5"/>`).join("")}</g>`, "c-hop c-1");
    const ghostShape = "M-54 -4C-62 -78 -54 -146 0 -148C54 -146 62 -78 54 -4C44 -20 34 -20 26 0C16 -18 -8 -18 -16 0C-24 -20 -44 -20 -54 -4Z";
    const ghost = at(1312, 440, `<clipPath id="${k}g"><path d="${ghostShape}"/></clipPath>${fig(ghostShape, "#f2f7ff", { side: -1, x: 11, deep: 0.18, w: 0 })}<g clip-path="url(#${k}g)"><path class="c-fill" d="M-90 -50C-60 -64 -40 -38 -10 -50C20 -62 40 -38 90 -50V20H-90Z" style="fill:var(--color)"/></g><path d="${ghostShape}" fill="none" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
      ${eye(-18, -104, 23, [5, 4])}${eye(26, -100, 16, [-4, 4])}<path d="M-22 -72C-8 -62 14 -62 28 -72C28 -58 20 -50 14 -50C16 -34 -6 -32 -6 -50C-14 -52 -22 -60 -22 -72Z" fill="#6b1238" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M-4 -56C2 -62 12 -60 14 -54C18 -30 -8 -28 -4 -56Z" fill="#ff6f8a" stroke="${INK}" stroke-width="4"/>
      <g transform="translate(10 -142) rotate(12)">${fig("M-26 0C-30 -38 30 -38 26 0Z", "#8a5a3c", { side: -1, x: 6 })}${fig("M-42 0C-20 -8 20 -8 42 0C40 12 -40 12 -42 0Z", "#8a5a3c", { side: -1, x: 3, y: 5 })}</g>`, "c-float");
    const cat = at(520, 458, `<g class="c-tail">${line("M-40 -14C-84 -8 -84 -52 -58 -56", 21)}${line("M-40 -14C-84 -8 -84 -52 -58 -56", 10, dim("#3a3560", 0.3))}</g>${fig("M-48 -6C-60 -46 -30 -66 4 -66C40 -66 60 -42 50 -6C30 4 -30 4 -48 -6Z", "#3a3560", { x: 7 })}${fig("M-36 -46C-42 -66 -40 -84 -36 -100L-12 -84C0 -88 12 -88 22 -84L44 -100C50 -84 52 -66 46 -46C34 -24 -24 -24 -36 -46Z", "#3a3560", { x: 6 })}
      <g class="c-eye"><circle cx="-14" cy="-58" r="15" fill="#c8f23e" stroke="${INK}" stroke-width="4.6"/><circle cx="24" cy="-58" r="15" fill="#c8f23e" stroke="${INK}" stroke-width="4.6"/><ellipse cx="-12" cy="-58" rx="4" ry="11" fill="${INK}"/><ellipse cx="26" cy="-58" rx="4" ry="11" fill="${INK}"/></g><path d="M1 -44H11L6 -38Z" fill="#ff8aa6"/>${line("M6 -38C4 -32 -2 -32 -4 -35M6 -38C8 -32 14 -32 16 -35", 3.6, dim("#8f88c4", 0.1))}`, "c-hop c-2");

    // ---------- El sitio
    const house = `<g class="c-sway" style="transform-origin:96px 400px">${fig("M40 400C34 350 40 300 52 262H146C158 300 164 350 158 400Z", "#ffe3b0", { x: 12 })}${fig("M74 400C70 366 76 340 98 340C120 340 126 366 122 400Z", "#a85a32", { x: 5 })}<circle cx="112" cy="374" r="4.500" fill="#ffd23e" stroke="${INK}" stroke-width="3"/><circle cx="100" cy="302" r="17" fill="#ffd23e" stroke="${INK}" stroke-width="5.500"/>${line("M100 286V318M84 302H116", 4.5)}${fig("M14 272C10 236 44 190 84 172C96 152 116 146 136 152C124 160 124 172 130 184C164 204 188 240 184 272C140 290 58 290 14 272Z", "#e8395a", { x: 12 })}${[[60, 236, 13], [108, 218, 16], [150, 248, 12], [96, 264, 8]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.8}" fill="${dim("#fff6e2", 0.45)}" stroke="${INK}" stroke-width="4.6"/>`).join("")}</g>`;
    const tree = `<g>${fig("M1378 446C1388 390 1380 350 1348 322C1366 322 1380 330 1390 342C1386 310 1396 276 1424 256C1416 286 1412 306 1414 330C1424 316 1436 310 1452 310C1436 326 1424 350 1424 376C1424 404 1428 428 1436 446Z", "#8f5fc9", { side: -1 })}</g>`;
    const hills = `<path d="M60 452C70 382 150 356 250 388C330 340 470 336 560 386C700 356 830 350 920 382C1010 336 1130 332 1210 380C1290 352 1370 376 1384 452Z" fill="${dim("#8fe0c0")}" stroke="${INK}" stroke-width="6"/>`;
    const ground = `${fig("M12 512C4 470 60 440 200 440C300 438 360 440 420 440C640 446 840 440 1020 440C1140 438 1240 436 1300 438C1390 440 1436 470 1428 512Z", "#5ccf6e", { x: 0, y: -14, side: 0 })}
      ${[[210, 478], [640, 484], [964, 474], [1240, 480]].map(([x, y]) => `<g transform="translate(${x} ${y})">${line("M-12 0L-16 -14M0 0V-20M12 0L16 -14", 6)}</g>`).join("")}${[[330, 482, "#ff8fb4"], [880, 484, "#fff"], [1100, 484, "#ffd23e"], [1390, 480, "#ff8fb4"]].map(([x, y, c]) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map((a) => `<circle cx="0" cy="-8" r="6" fill="${dim(c, 0.4)}" stroke="${INK}" stroke-width="3.6" transform="rotate(${a})"/>`).join("")}<circle r="5" fill="#ffb12e" stroke="${INK}" stroke-width="3.6"/></g>`).join("")}`;
    const moon = `<g class="c-moon" style="transform-origin:500px 0">${line("M500 0V40", 5)}${fig("M520 38A50 50 0 1 0 550 116A42 42 0 1 1 520 38Z", "#ffe27a", { x: 7, deep: 0.16 }).replaceAll(dim("#ffe27a"), night ? "#ffe27a" : dim("#ffe27a"))}${line("M476 84C480 78 488 78 491 84M480 106C488 112 498 112 504 107", 5)}</g>`;
    const wish = `<g class="c-float"><g transform="translate(1188 178)"><path d="M-78 6C-94 -16 -72 -40 -50 -34C-40 -60 -4 -62 8 -42C26 -60 58 -50 58 -28C84 -30 92 0 70 12C68 32 36 36 24 26C6 40 -28 38 -36 24C-54 32 -76 26 -78 6Z" fill="#fff" stroke="${INK}" stroke-width="6"/><circle cx="14" cy="50" r="8" fill="#fff" stroke="${INK}" stroke-width="5"/>
      <g transform="translate(-44 0) scale(.52)"><path d="M-10 -36H10V-14C14 -6 34 4 34 26C34 46 18 54 0 54C-18 54 -34 46 -34 26C-34 4 -14 -6 -10 -14Z" fill="#ff8a1f" stroke="${INK}" stroke-width="9"/><rect x="-14" y="-50" width="28" height="18" rx="5" fill="#c9824a" stroke="${INK}" stroke-width="8"/></g><circle cx="4" cy="-2" r="15" fill="#ff4a3a" stroke="${INK}" stroke-width="5"/><path d="M-6 -16L4 -11L13 -17" stroke="#3fbf5a" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M26 -2C31 -17 52 -19 58 -7C64 -5 64 1 58 3C50 14 32 14 26 -2Z" fill="#ffd62e" stroke="${INK}" stroke-width="5"/></g></g>`;
    const sign = at(66, 480, `${tube("M0 0V-34", "#a85a32", 9)}${fig("M-58 -84C-20 -92 30 -90 60 -82C62 -66 60 -52 56 -38C20 -32 -30 -32 -58 -38C-62 -54 -62 -70 -58 -84Z", "#ffd23e", { x: 0, y: 8 })}<text x="0" y="-49" text-anchor="middle" font-family="Rotulo" font-weight="900" font-size="29" fill="${night ? "#fff" : INK}">1,7 K</text>`);

    // De noche, el claro entero: una nube de cielo con el borde a festones y la luz a franjas, sin degradados.
    const blob = "M40 506C-14 470 4 392 58 370C40 300 92 236 166 232C176 160 262 116 336 136C378 66 486 44 556 82C614 24 742 10 812 58C886 20 1004 34 1050 92C1130 70 1218 116 1232 186C1312 184 1376 240 1366 312C1426 334 1452 408 1416 456C1420 480 1410 500 1400 506Z";
    const sky = night ? `<clipPath id="ksky"><path d="${blob}"/></clipPath><path d="${blob}" fill="#141a52" stroke="${INK}" stroke-width="7"/><g clip-path="url(#ksky)"><ellipse class="c-glow" cx="700" cy="250" rx="560" ry="330" fill="#222c84"/><ellipse class="c-glow" cx="700" cy="250" rx="400" ry="246" style="fill:color-mix(in oklch, #2a2f92 70%, var(--luz))"/><ellipse class="c-glow" cx="700" cy="250" rx="262" ry="172" style="fill:color-mix(in oklch, #3a2f96 42%, var(--luz))"/>
      ${Array.from({ length: 24 }, (_, i) => { const x = 150 + ((i * 397) % 1140), y = 100 + ((i * 173) % 210), r = 3 + (i % 3) * 1.6; return `<path class="c-star" style="animation-delay:${-(i * 0.41) % 3}s" d="M${x} ${y - r * 2}L${x + r * 0.6} ${y - r * 0.6}L${x + r * 2} ${y}L${x + r * 0.6} ${y + r * 0.6}L${x} ${y + r * 2}L${x - r * 0.6} ${y + r * 0.6}L${x - r * 2} ${y}L${x - r * 0.6} ${y - r * 0.6}Z" fill="#fff3b8"/>`; }).join("")}</g>` : "";
    const lit = night ? `<ellipse cx="700" cy="466" rx="210" ry="13" style="fill:var(--luz)" opacity=".55"/>` : "";
    return `<svg viewBox="0 0 1440 500" class="c" style="--color:#ff8a1f;--pale:#ffd27a;--luz:#ff8a1f">${sky}${hills}${moon}${house}${tree}${centella}${ground}${lit}${pot}${bubbles}${stick}${table}${foods}${retama}${cat}${bruma}${ghost}${king}${wish}${sign}</svg>`;
  };
  const paint = (root, m) => { root.style.setProperty("--color", m.deep); root.style.setProperty("--luz", m.deep); root.style.setProperty("--pale", m.pale); };
  (window.ASPECTOS ??= []).push(
    { id: "color", name: "Caricatura a todo color", says: "Contorno grueso, color plano y una sola sombra dura. Cabezones, narices enormes y comida con mal genio.", svg: scene(false), paint },
    { id: "noche", name: "La misma caricatura, de noche", says: "El claro a oscuras. La luz sale del caldero, y toda la escena cambia de color con lo que echas. Tapa más pantalla que las otras.", svg: scene(true), paint },
  );
}
