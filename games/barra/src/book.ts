/** El cuaderno: las historias que has visto y tu partida. */
import { $, setText } from "@testgames/core";
import { CHAT, isArticle, ORDERS, productName, WHO_IDS, type WhoId } from "./data.ts";
import { STAMPS } from "./art/goods.ts";
import { resize } from "./art/pen.ts";
import { articlePic, bottle } from "./art/things.ts";
import { ALL_STORIES, FAME_FOR_MUMMY, storyKey, type Visit } from "./rules.ts";
import { bust } from "./day.ts";
import { SFX } from "./sound.ts";
import { shop } from "./state.ts";

export interface BookOptions {
  exportText: () => string;
  prepareImport: (text: string) => () => Promise<void>;
  closed: () => void;
}
const COMING: Partial<Record<WhoId, string>> = { mom: `Vendrá cuando tengas ${FAME_FOR_MUMMY} de fama.`, sir: "Vendrá si tienes un alambique.", lob: "Vendrá si tienes un alambique." };
const WAYS = [["news", "Acertar"], ["over", "Que se te vaya la mano"], ["other", "Darle otra cosa"]] as const;
type Way = (typeof WAYS)[number][0];
const ways = (visit: Visit): (readonly [Way, string])[] => WAYS.filter(([how]) => ALL_STORIES.includes(storyKey(visit, how)));
const has = (visit: Visit, how: Way): boolean => shop.stories.has(storyKey(visit, how));
const visits = (id: WhoId): Visit[] => [{ id, order: 0 }, { id, order: 1 }];

/** Un cromo por cliente, con un punto por cada historia. */
function sticker(id: WhoId, on: boolean): string {
  const met = shop.guests.includes(id);
  const dots = visits(id).flatMap((v) => ways(v).map(([how]) => `<i class="${has(v, how) ? how : ""}"></i>`)).join("");
  return `<button type="button" class="sticker${on ? " on" : ""}${met ? "" : " unknown"}" data-who="${id}">${bust(id, met ? "ok" : "bored", 70)}<b>${met ? CHAT[id].name : "¿Quién será?"}</b><span>${dots}</span></button>`;
}
function page(id: WhoId): string {
  if (!shop.guests.includes(id)) return `<h3>¿Quién será?</h3><p>${COMING[id] ?? ""}</p>`;
  const part = (v: Visit): string => {
    const { want, news, over, say } = ORDERS[v.id][v.order];
    const text: Record<Way, string> = { news, over: over ?? "", other: "Se fue con otra cosa. Y repite." };
    return `<h4>${isArticle(want) ? articlePic(want, true, 34) : bottle(want, [26, 34])}<span>${productName(want)}<small>${say}</small></span></h4><ul>${ways(v).map(([how, todo]) => (has(v, how) ? `<li>${resize(STAMPS[how], 24, 24)}<span>${text[how]}</span></li>` : `<li class="todo"><i></i><span>${todo}</span></li>`)).join("")}</ul>`;
  };
  return `<h3>${CHAT[id].name}</h3>${visits(id).map(part).join("")}${bust(id, "glad", 150)}`;
}

export function createBook({ exportText, prepareImport, closed }: BookOptions) {
  const dialog = $<HTMLDialogElement>("notebook");
  dialog.addEventListener("close", () => {
    $("stickers").replaceChildren();
    $("story").replaceChildren();
    closed();
  });
  $("notebook-close").addEventListener("click", () => dialog.close());
  function show(id: WhoId | null): void {
    $("stickers").innerHTML = WHO_IDS.map((who) => sticker(who, who === id)).join("");
    $("story").innerHTML = id ? page(id) : "";
    $("story").hidden = !id;
    $("backup").hidden = id !== null;
  }
  $("stickers").addEventListener("click", (e) => {
    const who = (e.target as Element).closest<HTMLElement>("[data-who]")?.dataset.who as WhoId | undefined;
    if (!who) return;
    SFX.pick();
    show(who);
  });
  $("open-backup").addEventListener("click", () => show(null));
  const area = $<HTMLTextAreaElement>("save-text");
  const message = (text: string) => setText($("save-message"), text);
  $("export").addEventListener("click", () => {
    area.value = exportText();
    area.select();
    navigator.clipboard.writeText(area.value).then(() => message("Copiada.")).catch(() => message("Selecciónala y cópiala con Ctrl+C."));
  });
  let pending: { text: string; apply: () => Promise<void> } | null = null;
  $("import").addEventListener("click", () => {
    const { value } = area;
    if (pending?.text === value) {
      pending.apply().catch((error) => {
        console.error(error);
        message("No se pudo guardar. Tu partida sigue como estaba.");
      });
      return;
    }
    try {
      pending = { text: value, apply: prepareImport(value) };
      message("Sustituye a tu partida, que se aparta en la carpeta de datos. Pulsa otra vez para confirmar.");
    } catch {
      pending = null;
      message("Ese texto no es una partida.");
    }
  });
  return {
    dialog,
    open(): void {
      if (dialog.open) return;
      setText($("found"), `${shop.stories.size} de ${ALL_STORIES.length} historias`);
      // Se abre por la última historia que has visto.
      const [last] = [...shop.stories].slice(-1);
      show(WHO_IDS.find((id) => last?.startsWith(id)) ?? "rem");
      area.value = "";
      message("");
      pending = null;
      dialog.showModal();
      // Que no salga marcado «Cerrar» nada más abrir.
      dialog.focus();
    },
  };
}
