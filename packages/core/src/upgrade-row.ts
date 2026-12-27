import type Decimal from "break_infinity.js";
import { setText } from "./dom.ts";
import { formatNumber } from "./format.ts";

export interface UpgradeState {
  name: string;
  effect: string;
  level: string;
  /** `null` cuando ya no se puede comprar más. */
  price: number | null;
  money: Decimal;
}

/** Botón de mejora con su costo y una barra de cuánto falta. */
export function createUpgradeRow(container: HTMLElement, onBuy: () => void): (state: UpgradeState) => void {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "upgrade";
  const part = (className: string) => {
    const span = document.createElement("span");
    span.className = className;
    button.append(span);
    return span;
  };
  const [name, cost, effect, level] = [part("name"), part("cost"), part("effect"), part("level")];
  button.addEventListener("click", onBuy);
  container.append(button);
  return (state) => {
    setText(name, state.name);
    setText(effect, state.effect);
    setText(level, state.level);
    setText(cost, state.price === null ? "Comprado" : formatNumber(state.price));
    button.disabled = state.price === null || state.money.lt(state.price);
    button.classList.toggle("owned", state.price === null);
    const progress = state.price === null ? 0 : Math.min(1, state.money.div(state.price).toNumber());
    button.style.setProperty("--progress", progress.toFixed(2));
  };
}
